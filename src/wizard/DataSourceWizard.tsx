import React, { useEffect, useMemo, useRef, useState } from 'react'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import Alert from '../controls/Alert'
import { Skeleton } from '../controls/LayoutBits'
import DataSourceForm, { DataSourceFormProps } from '../binding/DataSourceForm'
import { SchemaColumn, columnsFromSchema } from '../binding/schemaColumns'
import { SchemaFormField, propertyKeyOf } from '../binding/schemaFields'
import {
  DataSourceFormState,
  UseDataSourceFormOptions,
  useDataSourceForm,
} from '../binding/useDataSourceForm'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { buildIsInFilter } from '../utils/LogicUtils'
import { formatCellValue } from '../controls/dataTableModel'
import Wizard, { WizardViewProps } from './Wizard'
import {
  UseWizardOptions,
  WizardErrors,
  WizardPosition,
  WizardStep,
  WizardSummaryItem,
  startPosition,
  storedProgress,
  useWizard,
} from './useWizard'

export interface DataSourceWizardProps<T = any>
  extends
    Omit<UseDataSourceFormOptions<T>, 'readOnly' | 'reloadKey' | 'fieldApplies'>,
    Pick<
      UseWizardOptions<T>,
      'onCancel' | 'navigation' | 'initialProgress' | 'onProgressChange' | 'storageKey'
    >,
    Pick<
      DataSourceFormProps<T>,
      'columns' | 'labelPosition' | 'renderControl' | 'onCreateLookupRecord'
    >,
    WizardViewProps<T> {
  dataSource: IDataSource | null | undefined
  /**
   * a step with `fields` (names from the schema) shows and checks these fields; `render` replaces
   * the content. Fields of steps that do not apply are not saved.
   */
  steps: WizardStep<T>[]
}

const lower = (s: string) => s.toLocaleLowerCase()
const contains = (names: string[] | undefined, name: string): boolean =>
  !!names?.some((n) => lower(n) == lower(name))

/** the label of a referenced record */
export const LookupLabel: React.FC<{
  manager?: IDataSourceManagerWidget | null
  entityName: string
  value: unknown
}> = ({ manager, entityName, value }) => {
  const [label, setLabel] = useState<string | null>(null)
  useEffect(() => {
    let current = true
    setLabel(null)
    const ds = manager?.tryGetDataSource(entityName)
    const key: string | undefined =
      ds?.entitySchema && EntitySchemaService.getPrimaryKeyProps(ds.entitySchema)[0]
    if (!ds || !key) return
    Promise.resolve()
      .then(() =>
        ds.getEntityRefs(buildIsInFilter(key, [value as any]), { pageNumber: 1, pageSize: 1 }),
      )
      .then((r) => {
        const ref: any = r?.page?.[0]
        if (current && ref) setLabel(String(ref.label ?? ref.key))
      })
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [manager, entityName, value])
  return <>{label ?? String(value)}</>
}

/**
 * Creates or edits one record of an `IDataSource` (FUSE-fx repository, ...) step by step. Every step
 * names its fields; inputs, lookups and checks come from the schema and the layout as in
 * `DataSourceForm`. The record is saved once at the end; server errors lead to the step of the field.
 *
 * @example
 * <DataSourceWizard dataSource={persons} dataSourceManager={manager} onSaved={close}
 *   steps={[
 *     { id: 'person', title: 'Person', fields: ['FirstName', 'LastName'] },
 *     { id: 'contract', title: 'Contract', fields: ['Salary', 'ValidFrom'] },
 *     { id: 'check', title: 'Check', summary: true },
 *   ]} />
 */
function DataSourceWizard<T = any>(props: DataSourceWizardProps<T>) {
  const { dataSource, dataSourceManager, steps, layout, recordKey } = props
  // several records: every one has its own progress
  const storageKey: string | undefined =
    props.storageKey &&
    props.storageKey + (recordKey === undefined ? '' : ':' + JSON.stringify(recordKey))
  const [restored] = useState(() => storedProgress<T>({ ...props, storageKey }))
  const positionState = useState<WizardPosition>(() => startPosition(steps, restored))
  const [position, setPosition] = positionState

  // ---------------------------------------------------------------- the record
  const fieldsRef = useRef<SchemaFormField[]>([])
  /** the fields of a step including the ones combined with them (end of a period, currency) */
  const namesOf = (step: WizardStep<T>): string[] =>
    (step.fields ?? []).flatMap((name) => {
      const f = fieldsRef.current.find((x) => lower(x.name) == lower(name))
      const partners = [f?.periodEnd?.name, f?.currencies && f.currencyField]
      return [name, ...partners.filter((n): n is string => !!n)]
    })
  const form: DataSourceFormState<T> = useDataSourceForm<T>(dataSource, {
    ...props,
    // fields of steps that are skipped or do not exist for these values
    fieldApplies: (name, record) => {
      const own = steps.filter((s) => contains(namesOf(s), name))
      return (
        own.length == 0 ||
        own.some(
          (s) =>
            (!s.when || s.when(record)) &&
            (s.id == position.stepId || !position.skipped.includes(s.id)),
        )
      )
    },
  })
  fieldsRef.current = form.fields
  const formRef = useRef(form)
  formRef.current = form

  const loaded: boolean =
    !form.loading && !form.loadError && Object.keys((form.record as any) ?? {}).length > 0
  // a stored progress: its values on top of the (new or loaded) record
  const [ready, setReady] = useState(!restored)
  useEffect(() => {
    if (ready || !loaded) return
    form.setValues(restored!.values as any)
    setReady(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loaded])

  // ---------------------------------------------------------------- summary
  const columns: SchemaColumn<T>[] = useMemo(
    () =>
      dataSource?.entitySchema
        ? columnsFromSchema<T>(dataSource.entitySchema, {
            schemaRoot: props.schemaRoot ?? dataSourceManager?.getSchemaRoot?.(),
            layout,
            include: steps.flatMap((s) => s.fields ?? []),
          })
        : [],
    [dataSource?.entitySchema, dataSourceManager, props.schemaRoot, layout, steps],
  )
  const displayValue = (name: string): React.ReactNode => {
    const column = columns.find((c) => lower(c.fieldName) == lower(name))
    const value: unknown = form.getValue(name)
    if (value === null || value === undefined || value === '') return ''
    if (!column) return String(value)
    if (column.lookupEntityName)
      return (
        <LookupLabel
          manager={dataSourceManager}
          entityName={column.lookupEntityName}
          value={value}
        />
      )
    const formatted: string = formatCellValue(value, column.type, {
      formatOptions: column.formatOptions,
      currency: column.currency,
    })
    return (
      column.render?.(value, form.record, { rowId: 0, rowIndex: 0, formatted, depth: 0 }) ??
      formatted
    )
  }
  const summaryItems = (step: WizardStep<T>): WizardSummaryItem[] =>
    (step.fields ?? []).flatMap((name) => {
      const f = form.fields.find((x) => lower(x.name) == lower(name))
      if (!f || f.hidden) return []
      const value = displayValue(f.name)
      if (!f.periodEnd) return [{ label: f.label, value }]
      return [
        {
          label: f.label,
          value: (
            <>
              {value || '...'} – {displayValue(f.periodEnd.name) || '...'}
            </>
          ),
        },
      ]
    })

  // ---------------------------------------------------------------- the steps
  const isShown = (stepId: string) => position.attempted.includes(stepId)
  const boundSteps: WizardStep<T>[] = steps.map((step) => {
    if (!step.fields || step.fields.length == 0) return step
    return {
      ...step,
      validate: (values): WizardErrors => {
        const own: WizardErrors = step.validate?.(values)
        if (typeof own == 'string') return own
        const names = namesOf(step)
        const errors: { [name: string]: string | null | undefined } = { ...(own ?? {}) }
        Object.keys(form.errors).forEach((k) => {
          if (contains(names, k)) errors[k] = form.errors[k]
        })
        return errors
      },
      summaryItems: step.summaryItems ?? (() => summaryItems(step)),
      render:
        step.render ??
        ((w) => (
          <DataSourceForm<T>
            dataSourceManager={dataSourceManager}
            form={{
              ...form,
              sections: [{ id: step.id, fields: step.fields! }],
              formError: null,
              setValue: (name, value) =>
                w.setValues({ [propertyKeyOf(form.record, name)]: value } as any),
              setValues: (values) => w.setValues(values as any),
              errorOf: (name) =>
                form.errorOf(name) ??
                (isShown(step.id) ? form.errors[name] : undefined) ??
                w.errorOf(name),
            }}
            columns={props.columns}
            labelPosition={props.labelPosition}
            renderControl={props.renderControl}
            onCreateLookupRecord={props.onCreateLookupRecord}
            toolbar='none'
            warnOnUnload={false}
            aria-label={step.title}
          />
        )),
    }
  })

  const [failed, setFailed] = useState(0)
  const wizard = useWizard<T>(
    {
      steps: boundSteps,
      values: form.record,
      onChange: (changes) => form.setValues(changes as any),
      navigation: props.navigation,
      onCancel: props.onCancel,
      onProgressChange: props.onProgressChange,
      storageKey,
      onFinish: async () => {
        const ok: boolean = await formRef.current.save()
        if (!ok) setFailed((n) => n + 1)
        return ok
      },
    },
    {
      position: positionState,
      restored,
      dirty: form.dirty,
      ready: ready && loaded,
      // only what was changed: other values of the record may be newer when the entry is continued
      progressValues: () => {
        const result: any = {}
        form.dirtyFields.forEach((k) => (result[k] = (form.record as any)[k]))
        return result
      },
      initialValues: form.original as Partial<T>,
      onReset: () => {
        setPosition(startPosition(steps))
        setFailed(0)
        // after a new record was created: the next one
        if (recordKey === undefined && !props.record) form.newRecord()
        else form.reset()
      },
    },
  )

  // the errors of the server are known after the save: go to the first step with one
  useEffect(() => {
    if (failed > 0) wizard.showErrors()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed])

  if (form.loadError)
    return (
      <Alert level='danger' title='The record could not be loaded'>
        {String((form.loadError as any)?.message ?? form.loadError)}
      </Alert>
    )
  if (!loaded || !ready) return <Skeleton variant='text' lines={6} />

  // errors of fields that no step shows: name them instead of failing silently
  const elsewhere: string[] =
    failed > 0
      ? Object.keys(form.errors)
          .filter((k) => !steps.some((s) => contains(namesOf(s), k)))
          .map((k) => `${form.fields.find((f) => f.name == k)?.label ?? k}: ${form.errors[k]}`)
      : []
  const finishError: string | null =
    [form.formError, ...elsewhere].filter(Boolean).join(' ') || wizard.finishError

  return (
    <Wizard<T>
      wizard={{ ...wizard, finishError }}
      onCancel={props.onCancel}
      orientation={props.orientation}
      labels={props.labels}
      finishedContent={props.finishedContent}
      warnOnUnload={(props.warnOnUnload ?? true) && !storageKey && !props.onProgressChange}
      headingLevel={props.headingLevel}
      aria-label={props['aria-label']}
      className={props.className}
    />
  )
}

export default DataSourceWizard
