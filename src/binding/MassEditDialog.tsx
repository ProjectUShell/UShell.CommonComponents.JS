import React, { useMemo, useState } from 'react'
import { SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceCapabilities, IDataSourceManagerWidget } from 'ushell-modulebase'
import Dialog from '../controls/Dialog'
import Button from '../controls/Button'
import Checkbox from '../controls/Checkbox'
import RadioGroup from '../controls/RadioGroup'
import Alert from '../controls/Alert'
import ProgressBar from '../controls/ProgressBar'
import { EntityLayout } from '../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntitySchemaService } from '../data/EntitySchemaService'
import SchemaFieldControl from './SchemaFieldControl'
import { SchemaFormField, fieldsFromSchema, propertyKeyOf, validateFieldValue } from './schemaFields'

export interface MassEditResult {
  /** number of changed records */
  updated: number
  /** number of records that could not be changed (single updates only) */
  failed: number
}

/**
 * Sets the same values in several records at once. Uses the mass update of the backend (FUSE-fx
 * `MassupdateByKeys` / `Massupdate`) when the data source reports `supportsMassupdate`, otherwise it saves
 * the records one by one. Only fields with the setability flag "batch update" (4) can be chosen.
 */
export async function massUpdateRecords(
  dataSource: IDataSource,
  records: any[],
  values: { [fieldName: string]: unknown },
  options: {
    capabilities?: IDataSourceCapabilities
    /** update all records of this filter instead of `records` (needs the mass update of the backend) */
    filter?: LogicalExpression | null
    onProgress?: (done: number, total: number) => void
  } = {},
): Promise<MassEditResult> {
  const { capabilities, filter, onProgress } = options
  const fields: { [name: string]: unknown } = { ...values }
  const bulk: boolean = !!capabilities?.supportsMassupdate
  if (filter !== undefined && filter !== null) {
    if (!bulk || !dataSource.massupdate) throw new Error('The data source cannot update by filter.')
    const keys: any[] = await dataSource.massupdate(filter, fields)
    return { updated: keys?.length ?? 0, failed: 0 }
  }
  if (bulk && dataSource.massupdateByKeys && dataSource.entitySchema) {
    const keys: any[] = records.map((r) =>
      EntitySchemaService.getPrimaryKey(dataSource.entitySchema!, r),
    )
    const changed: any[] = await dataSource.massupdateByKeys(keys, fields)
    return { updated: changed?.length ?? 0, failed: 0 }
  }
  // one by one: the complete record with the new values
  let updated: number = 0
  let failed: number = 0
  for (let i = 0; i < records.length; i++) {
    const record: any = { ...records[i] }
    Object.keys(fields).forEach((k) => (record[propertyKeyOf(record, k)] = fields[k]))
    try {
      const ok: any = await dataSource.entityUpdateMethod(record as any)
      if (ok === false) failed++
      else updated++
    } catch {
      failed++
    }
    onProgress?.(i + 1, records.length)
  }
  return { updated, failed }
}

export interface MassEditDialogProps {
  open: boolean
  onClose: () => void
  dataSource: IDataSource
  /** the selected records */
  records: any[]
  dataSourceManager?: IDataSourceManagerWidget | null
  schemaRoot?: SchemaRoot | null
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** only these fields can be chosen (default: all with the batch update flag) */
  fields?: string[]
  capabilities?: IDataSourceCapabilities
  /** the current filter of the table and the number of its records: offers "all records of the filter" */
  filter?: LogicalExpression | null
  total?: number
  /** after the update (e.g. reload) */
  onDone?: (result: MassEditResult) => void
  /** name of the records in texts ('Persons') */
  entityLabel?: string
  /** name of one record ('Person'; default: entityLabel) */
  entityLabelSingular?: string
}

/**
 * The dialog "Edit selected": choose fields, enter values, apply them to the selected records (or all
 * records of the filter when the backend supports mass updates).
 */
const MassEditDialog: React.FC<MassEditDialogProps> = ({
  open,
  onClose,
  dataSource,
  records,
  dataSourceManager,
  schemaRoot,
  layout,
  fields: onlyFields,
  capabilities,
  filter,
  total,
  onDone,
  entityLabel = 'records',
  entityLabelSingular,
}) => {
  const fields: SchemaFormField[] = useMemo(() => {
    if (!dataSource.entitySchema) return []
    let root: SchemaRoot | null | undefined = schemaRoot
    if (!root) {
      try {
        root = dataSourceManager?.getSchemaRoot?.()
      } catch {
        root = undefined
      }
    }
    return fieldsFromSchema(dataSource.entitySchema, {
      schemaRoot: root,
      layout,
      include: onlyFields,
      combineFields: false,
    }).filter((f) => f.settableOnBatchUpdate && !f.isKey && !f.hidden && !f.dbGenerated)
  }, [dataSource, schemaRoot, dataSourceManager, layout, onlyFields])

  const [chosen, setChosen] = useState<{ [name: string]: boolean }>({})
  const [values, setValues] = useState<{ [name: string]: unknown }>({})
  const [scope, setScope] = useState<'selected' | 'filter'>('selected')
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const canFilter: boolean = !!capabilities?.supportsMassupdate && !!dataSource.massupdate
  const count: number = scope == 'filter' ? (total ?? 0) : records.length
  const label: string = count == 1 && entityLabelSingular ? entityLabelSingular : entityLabel
  const chosenFields: SchemaFormField[] = fields.filter((f) => chosen[f.name])
  const errors: { [name: string]: string } = {}
  chosenFields.forEach((f) => {
    const e: string | null = validateFieldValue(f, values[f.name] ?? null)
    if (e) errors[f.name] = e
  })

  const reset = () => {
    setChosen({})
    setValues({})
    setScope('selected')
    setError(null)
    setSubmitted(false)
    setProgress(null)
  }
  const close = () => {
    if (running) return
    reset()
    onClose()
  }

  const apply = async () => {
    setSubmitted(true)
    if (chosenFields.length == 0 || Object.keys(errors).length > 0) return
    setRunning(true)
    setError(null)
    const fieldValues: { [name: string]: unknown } = {}
    chosenFields.forEach((f) => (fieldValues[f.name] = values[f.name] ?? null))
    try {
      const result: MassEditResult = await massUpdateRecords(dataSource, records, fieldValues, {
        capabilities,
        filter:
          scope == 'filter'
            ? (filter ?? { matchAll: true, negate: false, predicates: [], subTree: [] })
            : undefined,
        onProgress: (done, all) => setProgress(Math.round((done / all) * 100)),
      })
      setRunning(false)
      if (result.failed > 0 && result.updated == 0) {
        setError(`None of the ${result.failed} records could be changed.`)
        return
      }
      onDone?.(result)
      reset()
      onClose()
    } catch (e: any) {
      setRunning(false)
      setError(String(e?.message ?? e?.Message ?? e))
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      dismissible={!running}
      size='large'
      title={`Edit ${count} ${label}`}
      description='Choose the fields to change; the values are set in all records. Other fields stay as they are.'
      footer={
        <div className='flex w-full items-center gap-2'>
          {progress !== null && running && (
            <ProgressBar value={progress} className='mr-auto w-40' />
          )}
          <span className='mr-auto text-sm text-fg-muted' role='status' aria-live='polite'>
            {chosenFields.length == 0
              ? submitted
                ? 'Choose at least one field.'
                : ''
              : `${chosenFields.length} field${chosenFields.length == 1 ? '' : 's'} will be changed`}
          </span>
          <Button variant='subtle' onClick={close} disabled={running}>
            Cancel
          </Button>
          <Button
            variant='primary'
            onClick={apply}
            loading={running}
            disabled={running || count == 0}
          >
            Apply to {count} {label}
          </Button>
        </div>
      }
    >
      <div className='flex flex-col gap-4'>
        {canFilter && (
          <RadioGroup
            label='Records'
            orientation='horizontal'
            value={scope}
            onChange={(v) => setScope(v as 'selected' | 'filter')}
            options={[
              { value: 'selected', label: `The ${records.length} selected` },
              {
                value: 'filter',
                label: `All ${total ?? ''} records of the current filter`,
                disabled: total === undefined,
              },
            ]}
          />
        )}
        {!capabilities?.supportsMassupdate && (
          <p className='m-0 text-xs text-fg-muted'>
            The records are saved one by one (the data source has no mass update).
          </p>
        )}
        {error && (
          <Alert level='danger' title='Not changed' onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}
        {fields.length == 0 ? (
          <Alert level='info'>No field of these records can be changed for several records.</Alert>
        ) : (
          <div className='flex flex-col divide-y divide-border' role='group' aria-label='Fields'>
            {fields.map((f) => {
              const on: boolean = !!chosen[f.name]
              const fieldError: string | undefined =
                on && (submitted || values[f.name] !== undefined) ? errors[f.name] : undefined
              return (
                <div key={f.name} className='grid grid-cols-[14rem_1fr] items-start gap-3 py-2'>
                  <div className='min-h-control flex items-center'>
                    <Checkbox
                      label={f.label}
                      checked={on}
                      onChange={(c) => setChosen((x) => ({ ...x, [f.name]: c }))}
                    />
                  </div>
                  <div className='flex flex-col gap-1'>
                    <SchemaFieldControl
                      field={f}
                      value={values[f.name] ?? null}
                      onChange={(v) => {
                        setValues((x) => ({ ...x, [f.name]: v }))
                        setChosen((x) => ({ ...x, [f.name]: true }))
                      }}
                      dataSourceManager={dataSourceManager}
                      disabled={running}
                      aria-label={f.label}
                    />
                    {fieldError && <span className='text-xs text-danger'>{fieldError}</span>}
                    {on && !fieldError && (values[f.name] ?? null) === null && (
                      <span className='text-xs text-fg-muted'>The field will be emptied.</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Dialog>
  )
}

export default MassEditDialog
