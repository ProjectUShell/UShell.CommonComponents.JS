import React, { useEffect, useMemo, useRef, useState } from 'react'
import { IDataSourceManagerWidget } from 'ushell-modulebase'
import { fieldErrorsOf } from '../binding/useDataSourceForm'
import Alert from '../controls/Alert'
import Button from '../controls/Button'
import { cx } from '../controls/controlStyles'
import DataTable from '../controls/DataTable'
import { DataTableColumn } from '../controls/dataTableModel'
import FormField from '../controls/FormField'
import { EmptyState } from '../controls/LayoutBits'
import ProgressBar from '../controls/ProgressBar'
import RadioGroup from '../controls/RadioGroup'
import Select from '../controls/Select'
import { isAbortError } from '../files/fileStore'
import Icon from '../icons/Icon'
import { saveFile } from '../utils/IoUtils'
import { LookupLabel } from '../wizard/DataSourceWizard'
import { useWizard, WizardStep } from '../wizard/useWizard'
import Wizard from '../wizard/Wizard'
import { ColumnsStep, CorrectionDialog, FileStep, cellText } from './ImportSteps'
import {
  AnalyzeOptions,
  CompleteImportField,
  ImportColumn,
  ImportField,
  ImportRow,
  ImportRowStatus,
  ImportSettings,
  analyzeRows,
  columnsOf,
  completeField,
  detectFormats,
  displayValue,
  errorFileOf,
  errorTextOf,
  guessColumns,
  guessHeaderRow,
  newImportCache,
  templateOf,
} from './importModel'
import { TableFile, TableFileOptions, readTable } from './tableFile'

export interface ImportResult {
  created: number
  updated: number
  /** existing, repeated or skipped by the user */
  skipped: number
  /** wrong or not stored */
  failed: number
}

/** a row that could not be stored */
export interface ImportFailure {
  row: number
  message?: string
  /** field name -> text */
  errors?: { [field: string]: string }
}

export interface ImportSaveOptions {
  signal: AbortSignal
  onProgress: (done: number) => void
}

export interface ImportWizardProps extends Pick<
  AnalyzeOptions,
  'findExisting' | 'validate' | 'readValue'
> {
  /** the fields that can be filled; keep the list (`useMemo`) */
  fields: ImportField[]
  /**
   * stores one row: `row.values`, for an update also `row.existing`. Throw an error when it failed; the
   * other rows go on
   */
  saveRow?: (row: ImportRow, signal: AbortSignal) => unknown | Promise<unknown>
  /**
   * instead of `saveRow`: stores all rows at once, e.g. "all or nothing" on the server. Returns the rows
   * that failed; an error means that nothing was stored
   */
  saveRows?: (
    rows: ImportRow[],
    options: ImportSaveOptions,
  ) => Promise<ImportFailure[] | null | undefined | void>
  /** fields that identify a record (names); the user can change them */
  keyFields?: string[]
  /** fields that always identify a record when the file contains them (primary key) */
  primaryKey?: string[]
  /** offers to change existing records (default false: they are skipped) */
  allowUpdate?: boolean
  /** default 'skip' */
  defaultExisting?: 'skip' | 'update'
  /** a file to start with, e.g. of an own button */
  file?: File | null
  /** above this number a hint is shown (default 10000) */
  warnRows?: number
  /** instead of the hint about the possible files */
  fileDescription?: React.ReactNode
  /** resolves the lookup fields for corrections */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** after every run that stored something, e.g. to load a table again */
  onImported?: (result: ImportResult) => void
  /** shows "Cancel" */
  onCancel?: () => void
  /** shows "Close" at the end */
  onClose?: () => void
  /** level of the step title (default 3) */
  headingLevel?: 2 | 3 | 4
  locale?: string
  'aria-label'?: string
  className?: string
}

interface Values extends Omit<ImportSettings, 'columns'> {
  /** 0: there is none */
  file: number
  headerRow: number
  assigned: { [field: string]: number }
  corrections: { [row: number]: { [field: string]: unknown } }
  skipped: number[]
}
type Failures = NonNullable<AnalyzeOptions['failures']>
type Stored = { [row: number]: 'new' | 'update' }
type Filter = 'all' | ImportRowStatus

/** then the server is probably gone */
const maxFailuresInRow = 20

const statusTexts: { [s in ImportRowStatus]: string } = {
  error: 'Error',
  new: 'New',
  update: 'Change',
  skip: 'Skip',
  done: 'Imported',
}
const statusStyles: { [s in ImportRowStatus]: string } = {
  error: 'text-danger',
  new: 'text-success',
  update: 'text-primary-text',
  skip: 'text-fg-muted',
  done: 'text-success',
}
const statusIcons: { [s in ImportRowStatus]: string } = {
  error: 'circle-alert',
  new: 'plus',
  update: 'pencil',
  skip: 'minus',
  done: 'check',
}
const filterTexts: [Filter, string][] = [
  ['all', 'All'],
  ['error', 'Errors'],
  ['new', 'New'],
  ['update', 'Changes'],
  ['skip', 'Skipped'],
  ['done', 'Imported'],
]

const rowsText = (n: number): string => `${n.toLocaleString()} row${n == 1 ? '' : 's'}`
const messageOf = (e: any): string => String(e?.message ?? e ?? 'Unknown error')
const saveCsv = (content: string, name: string) =>
  void saveFile(new File([content], name, { type: 'text/csv;charset=utf-8' }))

/**
 * Import assistant for CSV, Excel (.xlsx) and copied cells: choose the file, assign the columns, check and
 * correct the rows, import. For a data source (FUSE-fx) use `DataSourceImport`.
 *
 * @example
 * <ImportWizard
 *   fields={[{ name: 'name', label: 'Name', required: true }, { name: 'age', label: 'Age', kind: 'integer' }]}
 *   saveRow={(row) => api.addPerson(row.values)}
 * />
 */
const ImportWizard: React.FC<ImportWizardProps> = (props) => {
  const { allowUpdate = false, warnRows = 10000, primaryKey, locale, dataSourceManager } = props
  const fields: CompleteImportField[] = useMemo(
    () => props.fields.map(completeField),
    [props.fields],
  )
  const [initial] = useState<Values>(() => ({
    file: 0,
    headerRow: -1,
    assigned: {},
    constants: {},
    decimalSign: null,
    dateOrder: null,
    keyFields: props.keyFields ?? [],
    existing: allowUpdate ? (props.defaultExisting ?? 'skip') : 'skip',
    corrections: {},
    skipped: [],
  }))
  const [values, setValues] = useState<Values>(initial)

  // ---------------------------------------------------------------- file
  const source = useRef<File | string | null>(null)
  const [table, setTable] = useState<TableFile | null>(null)
  const [reading, setReading] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)
  const readId = useRef(0)
  const [rows, setRows] = useState<ImportRow[]>([])
  /** what is stored already */
  const [done, setDone] = useState<Stored>({})
  const [failures, setFailures] = useState<Failures>({})
  const [filter, setFilter] = useState<Filter>('all')
  const [stopped, setStopped] = useState<string | null>(null)
  const cache = useRef(newImportCache())

  const startWith = (t: TableFile, headerRow: number, file: number) =>
    setValues((v) => ({
      ...v,
      file,
      headerRow,
      decimalSign: null,
      dateOrder: null,
      corrections: {},
      skipped: [],
      assigned: guessColumns(
        columnsOf(t.rows, headerRow),
        // fixed values stay for the next sheet or file
        fields.filter((f) => !(f.name in v.constants)),
      ),
    }))
  const read = async (next: File | string, options: TableFileOptions = {}) => {
    const id = ++readId.current
    setReading(true)
    setReadError(null)
    try {
      const result: TableFile = await readTable(next, options)
      if (id != readId.current) return
      if (!result.rows.some((r) => r.some((c) => cellText(c) != '')))
        throw new Error('The file is empty.')
      source.current = next
      setTable(result)
      setRows([])
      setDone({})
      setFailures({})
      setStopped(null)
      startWith(result, guessHeaderRow(result.rows), id)
    } catch (e) {
      if (id == readId.current) setReadError(messageOf(e))
    } finally {
      if (id == readId.current) setReading(false)
    }
  }
  useEffect(() => {
    if (props.file) void read(props.file)
  }, [props.file])

  const columns: ImportColumn[] = useMemo(
    () => (table ? columnsOf(table.rows, values.headerRow) : []),
    [table, values.headerRow],
  )
  const dataRows = useMemo(
    () =>
      (table?.rows ?? [])
        .slice(values.headerRow + 1)
        .filter((r) => r.some((c) => cellText(c).trim() != '')),
    [table, values.headerRow],
  )

  // ---------------------------------------------------------------- settings
  const detected = useMemo(
    () => detectFormats(dataRows, fields, values.assigned),
    [dataRows, fields, values.assigned],
  )
  const decimalSign =
    values.decimalSign ?? (detected.decimalSign == 'unclear' ? null : detected.decimalSign)
  const dateOrder =
    values.dateOrder ?? (detected.dateOrder == 'unclear' ? null : detected.dateOrder)
  const isAssigned = (name: string): boolean => name in values.assigned
  const isFilled = (name: string): boolean => isAssigned(name) || name in values.constants
  // the primary key decides on the server which record is written
  const keyFixed: boolean = !!primaryKey?.length && primaryKey.every(isAssigned)
  const keyFields: string[] = keyFixed ? primaryKey! : values.keyFields.filter(isFilled)

  // ---------------------------------------------------------------- checking the rows
  const [checking, setChecking] = useState(false)
  const [checkError, setCheckError] = useState<string | null>(null)
  const checkRun = useRef<AbortController | null>(null)
  const importRun = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      checkRun.current?.abort()
      importRun.current?.abort()
    }
  }, [])
  /** null: another check took over */
  const analyze = async (
    v: Values,
    stored: Stored,
    failed: Failures,
  ): Promise<ImportRow[] | null> => {
    checkRun.current?.abort()
    const controller = new AbortController()
    checkRun.current = controller
    setChecking(true)
    setCheckError(null)
    try {
      const result: ImportRow[] = await analyzeRows({
        rows: table!.rows,
        headerRow: v.headerRow,
        fields,
        settings: {
          columns: v.assigned,
          constants: v.constants,
          decimalSign,
          dateOrder,
          keyFields,
          existing: v.existing,
        },
        corrections: v.corrections,
        skipped: v.skipped,
        done: Object.keys(stored).map(Number),
        failures: failed,
        findExisting: props.findExisting,
        readValue: props.readValue,
        validate: props.validate,
        cache: cache.current,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return null
      setRows(result)
      return result
    } finally {
      if (checkRun.current == controller && mounted.current) setChecking(false)
    }
  }
  /** after a correction */
  const recheck = (changes: Partial<Values>, nextFailures: Failures = failures) => {
    const next: Values = { ...values, ...changes }
    setValues(next)
    setFailures(nextFailures)
    return analyze(next, done, nextFailures).catch((e) => {
      if (!isAbortError(e)) setCheckError(messageOf(e))
      return null
    })
  }

  const counts: { [f in Filter]: number } = useMemo(() => {
    const result = { all: rows.length, error: 0, new: 0, update: 0, skip: 0, done: 0 }
    rows.forEach((r) => result[r.status]++)
    return result
  }, [rows])
  const open: ImportRow[] = rows.filter((r) => r.status == 'new' || r.status == 'update')
  const doneCount: number = Object.keys(done).length
  /** without key fields nobody knows whether two equal rows are meant (two bookings) or a mistake */
  const repeated: number[] = useMemo(() => {
    const seen = new Set<string>()
    return rows
      .filter((r) => r.status == 'new')
      .filter((r) => {
        const text: string = JSON.stringify(r.values)
        return seen.has(text) || !seen.add(text)
      })
      .map((r) => r.row)
  }, [rows])

  // ---------------------------------------------------------------- import
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const resultOf = (list: ImportRow[], stored: Stored): ImportResult => ({
    created: Object.values(stored).filter((s) => s == 'new').length,
    updated: Object.values(stored).filter((s) => s == 'update').length,
    skipped: list.filter((r) => r.status == 'skip').length,
    failed: list.filter((r) => r.status == 'error').length,
  })
  /** false: there is still something to do */
  const run = async (): Promise<boolean> => {
    if (open.length == 0) return true
    const controller = new AbortController()
    importRun.current = controller
    const { signal } = controller
    const stored: Stored = { ...done }
    const failed: Failures = { ...failures }
    let reason: string | null = null
    setStopped(null)
    const update = (n: number) => mounted.current && setProgress({ done: n, total: open.length })
    update(0)
    if (props.saveRows) {
      try {
        const wrong: ImportFailure[] =
          (await props.saveRows(open, { signal, onProgress: update })) || []
        open.forEach((r) => {
          const f = wrong.find((x) => x.row == r.row)
          if (f) failed[r.row] = { errors: f.errors ?? {}, message: f.message }
          else stored[r.row] = r.status as 'new' | 'update'
        })
      } catch (e) {
        reason = signal.aborted ? 'Cancelled.' : messageOf(e)
      }
    } else {
      let failedInRow = 0
      for (let i = 0; i < open.length && !reason; i++) {
        // never in the middle of a row: nobody would know whether it is stored
        if (signal.aborted) {
          reason = 'Cancelled.'
          break
        }
        const row: ImportRow = open[i]
        try {
          if ((await props.saveRow?.(row, signal)) === false)
            throw new Error('The row was not stored')
          stored[row.row] = row.status as 'new' | 'update'
          failedInRow = 0
        } catch (e) {
          const { fieldErrors, message } = fieldErrorsOf(e, fields)
          const byField: boolean = Object.keys(fieldErrors).length > 0
          failed[row.row] = {
            errors: fieldErrors,
            message: message ?? (byField ? undefined : 'The row was not stored'),
          }
          if (++failedInRow == maxFailuresInRow && i < open.length - 1)
            reason = `Stopped after ${maxFailuresInRow} failures in a row.`
        }
        update(i + 1)
      }
    }
    importRun.current = null
    if (!mounted.current) return false
    setDone(stored)
    setFailures(failed)
    setStopped(reason)
    const next: ImportRow[] = (await analyze(values, stored, failed).catch(() => null)) ?? []
    if (!mounted.current) return false
    setProgress(null)
    if (Object.keys(stored).length > doneCount) props.onImported?.(resultOf(next, stored))
    return !reason && !next.some((r) => r.status == 'error' && failed[r.row])
  }

  // ---------------------------------------------------------------- rows with errors as file
  const fileName: string = source.current instanceof File ? source.current.name : 'Copied cells'
  const errorButton = counts.error > 0 && (
    <Button
      size='small'
      icon={<Icon name='download' />}
      onClick={() =>
        saveCsv(
          errorFileOf(
            columns,
            rows
              .filter((r) => r.status == 'error')
              .map((row) => ({ row, reason: errorTextOf(row, fields) })),
            decimalSign,
          ),
          `${fileName.replace(/\.[^.]*$/, '')} - errors.csv`,
        )
      }
    >
      Save {rowsText(counts.error)} with errors
    </Button>
  )

  // ---------------------------------------------------------------- correcting
  const [correcting, setCorrecting] = useState<number | null>(null)
  const correctingRow: ImportRow | undefined = rows.find((r) => r.row == correcting)
  const nextError = (list: ImportRow[], after: number): ImportRow | undefined =>
    list.find((r) => r.status == 'error' && r.row > after) ??
    list.find((r) => r.status == 'error' && r.row != after)
  /** a changed row may be stored again */
  const failuresWithout = (list: number[]): Failures => {
    const result: Failures = { ...failures }
    list.forEach((r) => delete result[r])
    return result
  }
  const applyCorrection = async (
    row: ImportRow,
    changes: { [field: string]: unknown },
    all: string[],
    next: boolean,
  ) => {
    const corrections = { ...values.corrections }
    const changedRows: number[] = []
    const set = (r: ImportRow, name: string) => {
      corrections[r.row] = { ...corrections[r.row], [name]: changes[name] }
      changedRows.push(r.row)
    }
    Object.keys(changes).forEach((name) => {
      set(row, name)
      if (!all.includes(name)) return
      rows.forEach((r) => {
        const same: boolean = r.texts[name] == row.texts[name] && !r.corrected.includes(name)
        if (r != row && r.status != 'done' && same) set(r, name)
      })
    })
    const result: ImportRow[] | null =
      changedRows.length > 0 ? await recheck({ corrections }, failuresWithout(changedRows)) : rows
    if (result) setCorrecting(next ? (nextError(result, row.row)?.row ?? null) : null)
  }
  const skip = (row: ImportRow, on: boolean) => {
    const rest: number[] = values.skipped.filter((r) => r != row.row)
    return recheck({ skipped: on ? [...rest, row.row] : rest })
  }

  // ---------------------------------------------------------------- steps
  const columnErrors = (): { [field: string]: string } => {
    const errors: { [field: string]: string } = {}
    fields.forEach((f) => {
      if (!f.required || isAssigned(f.name)) return
      if (f.name in values.constants) {
        if ((values.constants[f.name] ?? '') === '') errors[f.name] = 'Enter a value'
      }
      // records that are only changed keep what they have; new ones get the error in their row
      else if (values.existing != 'update') errors[f.name] = 'Required'
    })
    return errors
  }
  const steps: WizardStep<Values>[] = [
    {
      id: 'file',
      title: 'File',
      validate: () => {
        if (reading) return 'The file is being read.'
        if (!table) return 'Choose a file.'
        return dataRows.length == 0 ? 'There is no row below the headings.' : null
      },
      render: () => (
        <>
          <FileStep
            table={table}
            name={fileName}
            error={readError}
            loading={reading}
            headerRow={values.headerRow}
            columns={columns}
            rowCount={dataRows.length}
            // what is stored belongs to this file
            locked={doneCount > 0}
            description={props.fileDescription}
            onSource={(s) => void read(s)}
            onOptions={(o) =>
              void read(source.current!, {
                separator: table?.separator,
                encoding: table?.encoding,
                sheet: table?.sheet,
                ...o,
              })
            }
            onHeaderRow={(r) => startWith(table!, r, values.file)}
            onTemplate={() => saveCsv(templateOf(fields), 'Import.csv')}
          />
          {dataRows.length > warnRows && (
            <Alert level='warning' className='mt-4'>
              {rowsText(dataRows.length)} take a long time in the browser. Split the file or ask for
              an import on the server.
            </Alert>
          )}
        </>
      ),
    },
    {
      id: 'columns',
      title: 'Columns',
      description: 'Which column belongs to which field?',
      fields: fields.map((f) => f.name),
      validate: () => {
        const errors = columnErrors()
        if (Object.keys(errors).length > 0) return errors
        if (Object.keys(values.assigned).length == 0) return 'Assign at least one column.'
        if (detected.decimalSign == 'unclear' && !values.decimalSign)
          return 'Choose how the numbers are written.'
        if (detected.dateOrder == 'unclear' && !values.dateOrder)
          return 'Choose how the dates are written.'
        return null
      },
      check: async () => {
        const result = await analyze(values, done, failures)
        if (!result) return 'The check was interrupted.'
        setFilter(result.some((r) => r.status == 'error') ? 'error' : 'all')
        return null
      },
      render: (w) => (
        <ColumnsStep
          fields={fields}
          columns={columns}
          assigned={values.assigned}
          constants={values.constants}
          examples={(c) =>
            dataRows
              .slice(0, 50)
              .map((r) => cellText(r[c]))
              .filter(Boolean)
              .slice(0, 3)
          }
          errorOf={w.errorOf}
          dataSourceManager={dataSourceManager}
          onAssign={(name, column) => {
            const assigned = { ...values.assigned }
            const constants = { ...values.constants }
            delete assigned[name]
            delete constants[name]
            if (column !== null) assigned[name] = column
            w.setValues({ assigned, constants })
          }}
          onConstant={(name, value) => {
            const assigned = { ...values.assigned }
            delete assigned[name]
            w.setValues({ assigned, constants: { ...values.constants, [name]: value } })
          }}
        >
          <div className='grid gap-4 md:grid-cols-2'>
            {detected.decimalSign && (
              <FormField
                label='Numbers'
                required
                description={
                  detected.decimalSign == 'unclear'
                    ? 'The file does not show which one is meant.'
                    : undefined
                }
              >
                <Select
                  options={[
                    { value: ',', label: '1.234,56 (German)' },
                    { value: '.', label: '1,234.56 (English)' },
                  ]}
                  value={decimalSign}
                  onChange={(v: any) => w.setValues({ decimalSign: v })}
                />
              </FormField>
            )}
            {detected.dateOrder && (
              <FormField
                label='Dates'
                required
                description={
                  detected.dateOrder == 'unclear'
                    ? 'The file does not show which one is meant.'
                    : undefined
                }
              >
                <Select
                  options={[
                    { value: 'dmy', label: 'Day first: 31/12/2026' },
                    { value: 'mdy', label: 'Month first: 12/31/2026' },
                  ]}
                  value={dateOrder}
                  onChange={(v: any) => w.setValues({ dateOrder: v })}
                />
              </FormField>
            )}
            {props.findExisting && (
              <FormField
                label='Recognize existing records by'
                description={
                  keyFixed
                    ? 'The file contains the key of the records.'
                    : keyFields.length == 0
                      ? 'Without a field every row becomes a new record.'
                      : 'Rows with the same content in these fields are the same record.'
                }
              >
                <Select
                  multiple
                  options={fields
                    .filter((f) => isFilled(f.name))
                    .map((f) => ({ value: f.name, label: f.label }))}
                  value={keyFields}
                  disabled={keyFixed}
                  onChange={(k: string[]) => w.setValues({ keyFields: k })}
                />
              </FormField>
            )}
            {allowUpdate && props.findExisting && keyFields.length > 0 && (
              <FormField label='Existing records'>
                <RadioGroup
                  options={[
                    { value: 'skip', label: 'Skip' },
                    {
                      value: 'update',
                      label: 'Change',
                      description: 'Only the assigned fields; empty cells change nothing.',
                    },
                  ]}
                  value={values.existing}
                  onChange={(existing: any) => w.setValues({ existing })}
                />
              </FormField>
            )}
          </div>
        </ColumnsStep>
      ),
    },
    {
      id: 'check',
      title: 'Check',
      validate: () => {
        if (checking && !progress) return 'The rows are being checked.'
        return open.length == 0 && doneCount == 0 ? 'There is no row that can be imported.' : null
      },
      render: () => checkStep(),
    },
    {
      id: 'import',
      title: 'Import',
      nextLabel: open.length > 0 ? `Import ${rowsText(open.length)}` : 'Finish',
      render: () => importStep(),
    },
  ]
  const wizard = useWizard<Values>({
    steps,
    initialValues: initial,
    values,
    onChange: (changes) => setValues((v) => ({ ...v, ...changes })),
    onFinish: run,
    onCancel: props.onCancel,
  })
  const restart = () => {
    readId.current++
    source.current = null
    cache.current = newImportCache()
    setTable(null)
    setReadError(null)
    setRows([])
    setDone({})
    setFailures({})
    setStopped(null)
    wizard.reset()
  }

  // ---------------------------------------------------------------- content of "Check"
  const shownFields: CompleteImportField[] = fields.filter((f) => isFilled(f.name))
  const labelOf = (name: string): string => fields.find((f) => f.name == name)?.label ?? name
  const statusOf = (r: ImportRow): string => {
    // errors of fields without a column
    const others: string[] = Object.keys(r.errors)
      .filter((name) => !shownFields.some((f) => f.name == name))
      .map((name) => `${labelOf(name)}: ${r.errors[name]}`)
    return [r.message, ...others].filter(Boolean).join('; ') || statusTexts[r.status]
  }
  const contentOf = (f: CompleteImportField, r: ImportRow): React.ReactNode => {
    const value: unknown = r.values[f.name]
    if (isAssigned(f.name) && !r.corrected.includes(f.name) && f.resolve) return r.texts[f.name]
    if (f.lookupEntityName && value !== null && value !== undefined)
      return (
        <LookupLabel manager={dataSourceManager} entityName={f.lookupEntityName} value={value} />
      )
    return displayValue(f, value, locale)
  }
  const tableColumns: DataTableColumn<ImportRow>[] = [
    { key: 'row', header: 'Row', type: 'integer', width: 72, value: (r) => r.row },
    {
      key: 'status',
      header: 'Status',
      width: 190,
      value: statusOf,
      render: (text, r) => (
        <span className={cx('flex items-center gap-1.5', statusStyles[r.status])} title={text}>
          <Icon name={statusIcons[r.status]} size='small' className='shrink-0' />
          <span className='truncate'>{text}</span>
        </span>
      ),
    },
    ...shownFields.map((f): DataTableColumn<ImportRow> => ({
      key: 'field:' + f.name,
      header: f.label,
      width: 160,
      align: f.kind == 'number' || f.kind == 'integer' ? 'end' : undefined,
      value: (r) => r.values[f.name] ?? r.texts[f.name],
      render: (_, r) => {
        const error: string | undefined = r.errors[f.name]
        if (error)
          return (
            <span className='flex min-w-0 flex-col leading-tight text-danger' title={error}>
              {r.texts[f.name] && <span className='truncate'>{r.texts[f.name]}</span>}
              <span className='truncate text-xs'>{error}</span>
            </span>
          )
        return r.corrected.includes(f.name) ? (
          <span className='text-primary-text' title={`In the file: ${r.texts[f.name] || '-'}`}>
            {contentOf(f, r)}
          </span>
        ) : (
          contentOf(f, r)
        )
      },
    })),
  ]
  const filters = filterTexts.filter(([f]) => f == 'all' || counts[f] > 0)
  // e.g. the last error was corrected
  const shownFilter: Filter = filters.some(([f]) => f == filter) ? filter : 'all'
  const checkStep = () => (
    <div className='flex flex-col gap-3'>
      {checkError && (
        <Alert
          level='danger'
          title='The check failed'
          action={
            <Button size='small' onClick={() => void recheck({})}>
              Try again
            </Button>
          }
        >
          {checkError}
        </Alert>
      )}
      {repeated.length > 0 && !checking && (
        <Alert
          level='warning'
          action={
            <Button
              size='small'
              onClick={() => void recheck({ skipped: [...values.skipped, ...repeated] })}
            >
              {repeated.length == 1 ? 'Skip it' : 'Skip them'}
            </Button>
          }
        >
          {repeated.length == 1
            ? `Row ${repeated[0]} has the same content as another one.`
            : `${rowsText(repeated.length)} have the same content as another one.`}
        </Alert>
      )}
      <div className='flex flex-wrap items-center gap-2'>
        <div role='group' aria-label='Show' className='flex flex-wrap gap-1'>
          {filters.map(([f, text]) => (
            <Button
              key={f}
              size='small'
              variant={shownFilter == f ? 'primary' : 'secondary'}
              aria-pressed={shownFilter == f}
              onClick={() => setFilter(f)}
            >
              {text} ({counts[f].toLocaleString()})
            </Button>
          ))}
        </div>
        <div className='ml-auto flex flex-wrap gap-2'>
          {errorButton}
          {counts.error > 0 && (
            <Button
              size='small'
              icon={<Icon name='pencil' />}
              onClick={() => setCorrecting(nextError(rows, 0)!.row)}
            >
              Correct errors
            </Button>
          )}
        </div>
      </div>
      <DataTable<ImportRow>
        aria-label='Rows'
        records={shownFilter == 'all' ? rows : rows.filter((r) => r.status == shownFilter)}
        columns={tableColumns}
        getRowId={(r) => r.row}
        loading={checking}
        bordered
        pagination
        defaultPageSize={25}
        maxHeight={480}
        locale={locale}
        onRowOpen={(r) => r.status != 'done' && setCorrecting(r.row)}
        rowActions={(r) => [
          {
            label: 'Correct',
            icon: <Icon name='pencil' />,
            disabled: r.status == 'done',
            onClick: () => setCorrecting(r.row),
          },
          values.skipped.includes(r.row)
            ? { label: 'Do not skip', onClick: () => void skip(r, false) }
            : {
                label: 'Skip',
                disabled: r.status == 'done' || r.status == 'skip',
                onClick: () => void skip(r, true),
              },
          ...(failures[r.row]
            ? [
                {
                  label: 'Try again',
                  icon: <Icon name='refresh-cw' />,
                  onClick: () => void recheck({}, failuresWithout([r.row])),
                },
              ]
            : []),
        ]}
      />
      {counts.error > 0 && (
        <span className='text-sm text-fg-muted'>
          Rows with errors are not imported. Correct them, or save them and import them later.
        </span>
      )}
    </div>
  )

  // ---------------------------------------------------------------- content of "Import"
  const summary = (result: ImportResult) => {
    const list: [string, number][] = [
      ['New records', result.created],
      ['Changed records', result.updated],
      ['Skipped rows', result.skipped],
      ['Rows with errors', result.failed],
    ]
    return (
      <dl className='m-0 grid w-full max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-sm'>
        {list
          .filter(([, n], i) => i == 0 || n > 0)
          .map(([text, n]) => (
            <React.Fragment key={text}>
              <dt className='text-fg-muted'>{text}</dt>
              <dd className='m-0 text-right text-fg tabular-nums'>{n.toLocaleString()}</dd>
            </React.Fragment>
          ))}
      </dl>
    )
  }
  const result: ImportResult = resultOf(rows, done)
  const importStep = () => {
    if (progress)
      return (
        <div className='flex max-w-xl flex-col gap-3'>
          <ProgressBar
            label='Import'
            value={progress.done}
            max={Math.max(1, progress.total)}
            description={`${progress.done.toLocaleString()} of ${rowsText(progress.total)}`}
          />
          <div>
            <Button onClick={() => importRun.current?.abort()}>Cancel the import</Button>
          </div>
        </div>
      )
    const failed: ImportRow[] = rows.filter((r) => r.status == 'error' && failures[r.row])
    return (
      <div className='flex flex-col gap-4'>
        {stopped && (
          <Alert level='warning' title='The import is not complete'>
            {stopped}
            {!props.saveRows &&
              ` ${rowsText(doneCount)} stored, ${rowsText(open.length)} still to do.`}
          </Alert>
        )}
        {failed.length > 0 && (
          <Alert
            level='danger'
            title={`${rowsText(failed.length)} could not be stored`}
            action={
              <Button
                size='small'
                onClick={() => {
                  setFilter('error')
                  wizard.back()
                }}
              >
                Show
              </Button>
            }
          >
            Row {failed[0].row}: {errorTextOf(failed[0], fields)}
          </Alert>
        )}
        {summary(
          doneCount > 0 ? result : { ...result, created: counts.new, updated: counts.update },
        )}
        {errorButton && <div>{errorButton}</div>}
      </div>
    )
  }

  return (
    <>
      <Wizard<Values>
        wizard={wizard}
        onCancel={props.onCancel}
        headingLevel={props.headingLevel}
        aria-label={props['aria-label'] ?? 'Import'}
        className={props.className}
        finishedContent={
          <div className='flex flex-col items-center gap-4'>
            <EmptyState
              kind='done'
              title={`${rowsText(result.created + result.updated)} imported`}
              description={
                result.failed > 0 ? 'The rows with errors were not imported.' : undefined
              }
              actions={
                <>
                  {errorButton}
                  <Button size='small' onClick={restart}>
                    Import another file
                  </Button>
                  {props.onClose && (
                    <Button size='small' variant='primary' onClick={props.onClose}>
                      Close
                    </Button>
                  )}
                </>
              }
            />
            {summary(result)}
          </div>
        }
      />
      {correctingRow && (
        <CorrectionDialog
          key={correctingRow.row}
          row={correctingRow}
          rows={rows}
          fields={fields}
          hasNext={!!nextError(rows, correctingRow.row)}
          dataSourceManager={dataSourceManager}
          onApply={(v, all, next) => void applyCorrection(correctingRow, v, all, next)}
          onSkip={() => {
            const next: number | null = nextError(rows, correctingRow.row)?.row ?? null
            void skip(correctingRow, true)
            setCorrecting(next)
          }}
          onClose={() => setCorrecting(null)}
        />
      )}
    </>
  )
}

export default ImportWizard
