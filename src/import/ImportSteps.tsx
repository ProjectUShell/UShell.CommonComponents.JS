/* Internal parts of the import assistant: choose the file, assign columns, correct a row. */
import React, { useEffect, useRef, useState } from 'react'
import { IDataSourceManagerWidget } from 'ushell-modulebase'
import Alert from '../controls/Alert'
import Button from '../controls/Button'
import Checkbox from '../controls/Checkbox'
import Dialog from '../controls/Dialog'
import FormField from '../controls/FormField'
import Select from '../controls/Select'
import SchemaFieldControl from '../binding/SchemaFieldControl'
import { validateFieldValue } from '../binding/schemaFields'
import FileDropZone from '../files/FileDropZone'
import { CompleteImportField, ImportColumn, ImportRow, isResolvedText } from './importModel'
import type { TableCell, TableEncoding, TableFile, TableSeparator } from './tableFile'

export const cellText = (c: TableCell | undefined): string =>
  c === null || c === undefined ? '' : String(c)

const separatorOptions: { value: TableSeparator; label: string }[] = [
  { value: ';', label: 'Semicolon ;' },
  { value: ',', label: 'Comma ,' },
  { value: '\t', label: 'Tab' },
  { value: '|', label: 'Bar |' },
]
const encodingOptions: { value: TableEncoding; label: string }[] = [
  { value: 'utf-8', label: 'UTF-8' },
  { value: 'windows-1252', label: 'Windows (ANSI)' },
  { value: 'utf-16le', label: 'UTF-16' },
  { value: 'utf-16be', label: 'UTF-16 (big endian)' },
]

export const FileStep: React.FC<{
  table: TableFile | null
  name: string
  error: string | null
  loading: boolean
  headerRow: number
  columns: ImportColumn[]
  rowCount: number
  onSource: (source: File | string) => void
  onOptions: (o: Partial<Pick<TableFile, 'separator' | 'encoding' | 'sheet'>>) => void
  onHeaderRow: (row: number) => void
  onTemplate: () => void
  description?: React.ReactNode
  /** rows are stored already: the file cannot be changed any more */
  locked: boolean
}> = (p) => {
  const { table, headerRow, columns } = p
  const root = useRef<HTMLDivElement>(null)
  const onSource = useRef(p.onSource)
  onSource.current = p.onSource
  // cells copied in Excel; before the drop zone: Excel also offers a picture of them
  useEffect(() => {
    if (p.locked) return
    const listener = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest?.('input, textarea, [contenteditable="true"]')) return
      // a dialog above this wizard
      const dialog = target?.closest?.('[role="dialog"]')
      if (dialog && !dialog.contains(root.current)) return
      const text: string = e.clipboardData?.getData('text/plain') ?? ''
      if (!/[\t\n;]/.test(text.trim())) return
      e.preventDefault()
      // neither the drop zone nor another wizard of the page
      e.stopImmediatePropagation()
      onSource.current(text)
    }
    document.addEventListener('paste', listener, true)
    return () => document.removeEventListener('paste', listener, true)
  }, [p.locked])

  const preview: { cells: TableCell[]; row: number }[] = (table?.rows ?? [])
    .map((cells, i) => ({ cells, row: i + 1 }))
    .slice(headerRow + 1)
    .filter((r) => r.cells.some((c) => cellText(c) != ''))
    .slice(0, 5)
  return (
    <div ref={root} className='flex flex-col gap-4'>
      {!p.locked && (
        <FileDropZone
          accept='.csv,.tsv,.txt,.xlsx'
          multiple={false}
          size={table ? 'small' : 'large'}
          title={table ? p.name : undefined}
          buttonLabel={table ? 'Other file' : undefined}
          description={
            table
              ? undefined
              : (p.description ?? 'Excel (.xlsx) or CSV, or paste cells copied in Excel (Ctrl+V)')
          }
          disabled={p.loading}
          invalid={!!p.error}
          onFiles={([file]) => p.onSource(file)}
        />
      )}
      {!table && (
        <div>
          <Button size='small' variant='subtle' onClick={p.onTemplate}>
            Download an empty file with all columns
          </Button>
        </div>
      )}
      {p.error && (
        <Alert level='danger' title='The file could not be read'>
          {p.error}
        </Alert>
      )}
      {table && (
        <>
          <div className='grid gap-4 sm:grid-cols-3'>
            {table.sheets && table.sheets.length > 1 && (
              <FormField label='Sheet'>
                <Select
                  options={table.sheets.map((s) => ({ value: s, label: s }))}
                  value={table.sheet}
                  disabled={p.locked}
                  onChange={(sheet: string | null) => sheet && p.onOptions({ sheet })}
                />
              </FormField>
            )}
            <FormField label='Headings'>
              <Select
                options={[
                  { value: -1, label: 'No headings' },
                  ...table.rows.slice(0, 10).map((r, i) => ({
                    value: i,
                    label: `Row ${i + 1}: ${r.map(cellText).filter(Boolean).join(', ').substring(0, 40)}`,
                  })),
                ]}
                value={headerRow}
                disabled={p.locked}
                onChange={(r: number | null) => p.onHeaderRow(r ?? -1)}
              />
            </FormField>
            {table.kind == 'csv' && (
              <FormField label='Columns separated by'>
                <Select
                  options={separatorOptions}
                  value={table.separator}
                  disabled={p.locked}
                  onChange={(separator: TableSeparator | null) =>
                    separator && p.onOptions({ separator })
                  }
                />
              </FormField>
            )}
            {table.encoding && (
              <FormField label='Character set'>
                <Select
                  options={encodingOptions}
                  value={table.encoding}
                  disabled={p.locked}
                  onChange={(encoding: TableEncoding | null) =>
                    encoding && p.onOptions({ encoding })
                  }
                />
              </FormField>
            )}
          </div>
          <div
            className='overflow-x-auto rounded-panel border border-border focus-visible:ushell-focus'
            role='group'
            aria-label='Preview'
            tabIndex={0}
          >
            <table className='w-full border-collapse text-sm'>
              <thead>
                <tr className='bg-surface-sunken text-left text-xs text-fg-muted'>
                  <th className='w-10 px-3 py-1.5 font-semibold'>Row</th>
                  {columns.map((c) => (
                    <th key={c.index} className='px-3 py-1.5 font-semibold whitespace-nowrap'>
                      {c.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((r) => (
                  <tr key={r.row} className='border-t border-border'>
                    <td className='px-3 py-1 text-fg-muted'>{r.row}</td>
                    {columns.map((c) => (
                      <td key={c.index} className='max-w-60 truncate px-3 py-1 whitespace-nowrap'>
                        {cellText(r.cells[c.index])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <span role='status' className='text-sm text-fg-muted'>
            {p.rowCount.toLocaleString()} {p.rowCount == 1 ? 'row' : 'rows'}, {columns.length}{' '}
            {columns.length == 1 ? 'column' : 'columns'}
          </span>
        </>
      )}
    </div>
  )
}

/** value of the select for "the same value for all" */
const fixed = -2

export const ColumnsStep: React.FC<{
  fields: CompleteImportField[]
  columns: ImportColumn[]
  assigned: { [field: string]: number }
  constants: { [field: string]: unknown }
  /** texts of the first rows of a column */
  examples: (column: number) => string[]
  onAssign: (field: string, column: number | null) => void
  onConstant: (field: string, value: unknown) => void
  errorOf: (field: string) => string | undefined
  dataSourceManager?: IDataSourceManagerWidget | null
  children?: React.ReactNode
}> = (p) => {
  const used: number[] = Object.values(p.assigned)
  const unused: ImportColumn[] = p.columns.filter((c) => !used.includes(c.index))
  // no grid-cols-1: the style sheet of a module may contain it and would win
  const grid = 'gap-x-4 sm:grid-cols-[repeat(3,minmax(0,1fr))]'
  return (
    <div className='flex flex-col gap-4'>
      <div role='table' aria-label='Columns' className='flex flex-col'>
        <div
          role='row'
          className={`hidden border-b border-border pb-1.5 text-xs font-semibold text-fg-muted sm:grid ${grid}`}
        >
          <span role='columnheader'>Field</span>
          <span role='columnheader'>Column of the file</span>
          <span role='columnheader'>Examples</span>
        </div>
        {p.fields.map((f) => {
          const isFixed: boolean = f.name in p.constants
          const column: number | undefined = p.assigned[f.name]
          const error: string | undefined = p.errorOf(f.name)
          return (
            <div
              role='row'
              key={f.name}
              className={`grid items-start gap-y-1 border-b border-border py-2 ${grid}`}
            >
              <span role='cell' className='flex min-h-control flex-col justify-center text-sm'>
                <span className='text-fg'>
                  {f.label}
                  {f.required && (
                    <span className='text-danger' title='Required'>
                      {' *'}
                    </span>
                  )}
                </span>
                {f.description && <span className='text-xs text-fg-muted'>{f.description}</span>}
              </span>
              <span role='cell' className='flex min-w-0 flex-col gap-1'>
                <Select
                  aria-label={`Column for ${f.label}`}
                  placeholder='Not in the file'
                  clearable
                  invalid={!!error}
                  options={[
                    { value: fixed, label: 'The same value for all …' },
                    ...p.columns.map((c) => ({
                      value: c.index,
                      label: c.title,
                      description: p.examples(c.index)[0],
                    })),
                  ]}
                  value={isFixed ? fixed : (column ?? null)}
                  onChange={(v: number | null) =>
                    v === fixed
                      ? p.onConstant(f.name, f.defaultValue ?? null)
                      : p.onAssign(f.name, v)
                  }
                />
                {error && <span className='text-xs text-danger'>{error}</span>}
              </span>
              <span
                role='cell'
                className='flex min-h-control min-w-0 flex-col justify-center text-sm text-fg-muted'
              >
                {isFixed ? (
                  <SchemaFieldControl
                    field={f}
                    aria-label={`Value of ${f.label}`}
                    value={p.constants[f.name]}
                    onChange={(v) => p.onConstant(f.name, v)}
                    dataSourceManager={p.dataSourceManager}
                  />
                ) : (
                  column !== undefined && (
                    <span className='truncate'>{p.examples(column).join(' · ')}</span>
                  )
                )}
              </span>
            </div>
          )
        })}
      </div>
      {unused.length > 0 && (
        <span className='text-sm text-fg-muted'>
          Not used: {unused.map((c) => c.title).join(', ')}
        </span>
      )}
      {p.children}
    </div>
  )
}

export const CorrectionDialog: React.FC<{
  row: ImportRow
  fields: CompleteImportField[]
  rows: ImportRow[]
  hasNext: boolean
  dataSourceManager?: IDataSourceManagerWidget | null
  /** `all`: the fields whose value also goes to the other rows with the same text */
  onApply: (values: { [field: string]: unknown }, all: string[], next: boolean) => void
  onSkip: () => void
  onClose: () => void
}> = ({ row, fields, rows, hasNext, dataSourceManager, onApply, onSkip, onClose }) => {
  const [draft, setDraft] = useState<{ [field: string]: unknown }>({})
  const [all, setAll] = useState<string[]>([])
  const wrong = (f: CompleteImportField): boolean => !!row.errors[f.name]
  const shown: CompleteImportField[] = [
    ...fields.filter(wrong),
    ...fields.filter((f) => !wrong(f) && f.name in row.values),
  ]
  const valueOf = (f: CompleteImportField): unknown =>
    f.name in draft
      ? draft[f.name]
      : isResolvedText(f)
        ? row.texts[f.name]
        : (row.values[f.name] ?? null)
  const others = (f: CompleteImportField): number =>
    !row.texts[f.name] || row.corrected.includes(f.name)
      ? 0
      : rows.filter(
          (r) =>
            r != row &&
            r.status != 'done' &&
            r.texts[f.name] == row.texts[f.name] &&
            !r.corrected.includes(f.name),
        ).length
  const changed: boolean = Object.keys(draft).length > 0
  const apply = (next: boolean) => onApply(draft, all, next)
  return (
    <Dialog
      title={`Correct row ${row.row}`}
      size='large'
      closeOnBackdrop={false}
      onClose={onClose}
      footer={
        <>
          <Button variant='subtle' onClick={onSkip}>
            Skip this row
          </Button>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant={hasNext ? 'secondary' : 'primary'}
            disabled={!changed}
            onClick={() => apply(false)}
          >
            Apply
          </Button>
          {hasNext && (
            <Button variant='primary' onClick={() => apply(true)}>
              {changed ? 'Apply and next error' : 'Next error'}
            </Button>
          )}
        </>
      }
    >
      <div className='flex flex-col gap-4'>
        {row.message && <Alert level='danger'>{row.message}</Alert>}
        <div className='grid gap-4 md:grid-cols-2'>
          {shown.map((f) => {
            const value: unknown = valueOf(f)
            const isChanged: boolean = f.name in draft
            const error: string | null | undefined = isChanged
              ? validateFieldValue(f, value, (n) => (n in draft ? draft[n] : row.values[n]))
              : row.errors[f.name]
            const same: number = isChanged ? others(f) : 0
            const text: string = row.texts[f.name] ?? ''
            return (
              <div key={f.name} className='flex min-w-0 flex-col gap-1'>
                <FormField
                  label={f.label}
                  required={f.required}
                  error={error ?? undefined}
                  description={
                    text && (isChanged || wrong(f) || row.corrected.includes(f.name))
                      ? `In the file: ${text}`
                      : undefined
                  }
                >
                  <SchemaFieldControl
                    field={isResolvedText(f) ? { ...f, kind: 'text' } : f}
                    value={value}
                    onChange={(v) => setDraft((d) => ({ ...d, [f.name]: v }))}
                    dataSourceManager={dataSourceManager}
                    getOtherValue={(n) => (n in draft ? draft[n] : row.values[n])}
                  />
                </FormField>
                {same > 0 && (
                  <Checkbox
                    label={`Also in ${same} other row${same == 1 ? '' : 's'} with "${text}"`}
                    checked={all.includes(f.name)}
                    onChange={(on: boolean) =>
                      setAll((a) => (on ? [...a, f.name] : a.filter((x) => x != f.name)))
                    }
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>
    </Dialog>
  )
}
