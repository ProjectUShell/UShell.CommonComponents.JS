/* Shared by DataSourceCalendar and DataSourceTimeline: loads the visible time, saves changes, edits records. */
import React, { useEffect, useMemo, useState } from 'react'
import { FieldSchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import {
  CalendarCategory,
  CalendarChange,
  CalendarItem,
  CalendarRange,
  CalendarSlot,
  sameCategory,
} from '../calendar/calendarModel'
import { CalendarBaseProps } from '../calendar/Calendar'
import Alert from '../controls/Alert'
import Button from '../controls/Button'
import { confirmDialog } from '../controls/confirmDialog'
import Dialog from '../controls/Dialog'
import { showToast } from '../controls/Toast'
import { FieldOperators } from '../data/FieldOperators'
import { EntityLayout } from '../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { combineExpressions } from './columnFilters'
import DataSourceForm, { DataSourceFormProps } from './DataSourceForm'
import { lookupOptionsLoader } from './lookupOptions'
import { columnLabel, SchemaColumn } from './schemaColumns'
import { createRecordOf, fieldsFromSchema, propertyKeyOf, SchemaFormField } from './schemaFields'
import { useDataSourceForm } from './useDataSourceForm'
import { useDataSourceTable } from './useDataSourceTable'
import { columnOf, recordText, safeRoot, useOptimisticUpdates } from './useOptimisticUpdates'

export interface CalendarBindingProps<T = any> extends Omit<
  CalendarBaseProps<T>,
  'items' | 'onItemClick' | 'onChange' | 'onCreate' | 'canChange' | 'renderItem' | 'loading'
> {
  /** the data source (FUSE-fx repository, local store, ...) */
  dataSource: IDataSource | null | undefined
  /** labels of referenced records (lookups) and the schema root */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** relations and known values; default: from `dataSourceManager` */
  schemaRoot?: SchemaRoot | null
  /** labels, form sections and static dropdown entries */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** field with the start (or the only date, e.g. a due date) */
  startField: string
  /** field with the end; a date without time counts as the last day */
  endField?: string
  /** default: the identity label of the schema */
  titleField?: string
  /** field for the color: known values, yes / no or a lookup (the first 50 records) */
  categoryField?: string
  /** further fields for the tooltip and the agenda, with formats and labels of the schema */
  descriptionFields?: string[]
  /** true: times of the fields are ignored; default: records at 00:00 are all-day entries */
  allDay?: boolean
  /** which records are shown, in addition to the visible time */
  filter?: LogicalExpression | null
  /** most records that are loaded (default 1000); a note tells when there are more */
  maxRecords?: number
  /** values of a new record, e.g. the parent */
  defaultValues?: { [field: string]: unknown }
  /** false: no form for new and existing records (default true) */
  editForm?: boolean
  /** more options for the form, e.g. `fields`, `validate`, `include` */
  formProps?: Partial<DataSourceFormProps<T>>
  /** instead of the form */
  onItemClick?: (record: T) => void
  /** instead of the form */
  onCreate?: (slot: CalendarSlot) => void
  /** false: this record cannot be moved */
  canChange?: (record: T) => boolean
  /** own content; `text(field)` is the formatted value with lookup labels */
  renderItem?: (record: T, text: (fieldName: string) => string) => React.ReactNode
  /** after a record was moved, saved in the form or deleted */
  onSaved?: () => void
  /** changing this value loads again */
  reloadKey?: unknown
}

const none: any[] = []

/** 'date' fields know no time */
const isDateOnly = (type: string | undefined): boolean =>
  ['date', 'dateonly'].includes((type ?? '').toLocaleLowerCase())

/** records with a part in the days; without end field: records that start there */
export function rangeFilter(
  range: CalendarRange,
  start: FieldSchema,
  end: FieldSchema | undefined,
  openEnd: boolean,
): LogicalExpression {
  const predicate = (f: FieldSchema, operator: string, day: string | null) => ({
    fieldName: f.name,
    operator,
    valueSerialized: JSON.stringify(
      day === null ? null : isDateOnly(f.type) ? day : `${day}T00:00:00`,
    ),
  })
  const next: Date = new Date(range.end + 'T00:00:00Z')
  next.setUTCDate(next.getUTCDate() + 1)
  const before = predicate(start, FieldOperators.Less, next.toISOString().substring(0, 10))
  const startsInside = predicate(start, FieldOperators.GreaterOrEqual, range.start)
  const node = (
    matchAll: boolean,
    predicates: any[],
    subTree: LogicalExpression[] = [],
  ): LogicalExpression => ({ matchAll, negate: false, predicates, subTree })
  if (!end) return node(true, openEnd ? [before] : [before, startsInside])
  const endsLater = predicate(end, FieldOperators.GreaterOrEqual, range.start)
  if (end.required) return node(true, [before, endsLater])
  const withoutEnd = predicate(end, FieldOperators.Equal, null)
  return node(
    true,
    [before],
    [node(false, [endsLater], [node(true, openEnd ? [withoutEnd] : [withoutEnd, startsInside])])],
  )
}

/** a text of the calendar as value of the field, written like the former value */
export function toFieldValue(
  text: string | null,
  type: string | undefined,
  former: unknown,
): string | null {
  if (text === null) return null
  if (isDateOnly(type)) return text.substring(0, 10)
  const value: string = text.length > 10 ? text : `${text}T00:00:00`
  return typeof former == 'string' && /(Z|[+-]\d{2}:\d{2})$/.test(former)
    ? new Date(value).toISOString()
    : value
}

export function useCalendarRecords<T = any>(
  props: CalendarBindingProps<T>,
  options: { openEnd: boolean; rowField?: string; noun: string },
) {
  const {
    dataSource,
    dataSourceManager: manager,
    layout,
    startField,
    endField,
    categoryField,
    descriptionFields = none,
    readOnly = false,
    locale,
    defaultValues,
  } = props
  const { openEnd, rowField, noun } = options
  const schema = dataSource?.entitySchema
  const schemaField = (name: string | undefined): FieldSchema | undefined =>
    schema?.fields.find((f) => f.name.toLocaleLowerCase() == name?.toLocaleLowerCase())
  const start: FieldSchema | undefined = schemaField(startField)
  const end: FieldSchema | undefined = schemaField(endField)
  const title: string | undefined =
    props.titleField ??
    schema?.fields.find((f) => f.identityLabel)?.name ??
    schema?.fields.find((f) => (f.type ?? '').toLocaleLowerCase() == 'string')?.name

  // ---------------------------------------------------------------- loading
  const [range, setRange] = useState<CalendarRange | null>(null)
  const filter: LogicalExpression | undefined = useMemo(
    () =>
      range && start
        ? combineExpressions([props.filter, rangeFilter(range, start, end, openEnd)])
        : undefined,
    [range, start, end, openEnd, JSON.stringify(props.filter ?? null)],
  )
  // nothing before the visible days are known
  const table = useDataSourceTable<T>(filter ? dataSource : null, {
    dataSourceManager: manager,
    schemaRoot: props.schemaRoot,
    layout,
    filter,
    search: '',
    searchMode: 'filter',
    defaultSorting: start ? [{ key: start.name, descending: false }] : [],
    defaultPageSize: props.maxRecords ?? 1000,
    reloadKey: props.reloadKey,
    locale,
  })
  const { columns } = table
  const idOf = table.tableProps.getRowId as (r: T) => string | number
  const { records, save } = useOptimisticUpdates<T>(dataSource, {
    records: table.records,
    idOf,
    reload: table.reload,
    failureTitle: `The ${noun} could not be changed`,
  })
  const text = (record: T, name: string | undefined): string =>
    recordText(columns, record, name, locale)
  const read = (record: any, name: string | undefined): any =>
    name && record ? record[propertyKeyOf(record, name)] : undefined

  // ---------------------------------------------------------------- categories
  const categoryColumn: SchemaColumn<T> | undefined = columnOf(columns, categoryField)
  const lookup: string | undefined = categoryColumn?.lookupEntityName
  const [lookupCategories, setLookupCategories] = useState<CalendarCategory[]>(none)
  useEffect(() => {
    setLookupCategories(none)
    if (!lookup || props.categories) return
    let active = true
    lookupOptionsLoader(
      manager,
      lookup,
    )('')
      .then(
        (o) => active && setLookupCategories(o.map((x) => ({ value: x.value, label: x.label }))),
      )
      .catch((e) => console.warn('Loading the categories failed', e))
    return () => {
      active = false
    }
  }, [lookup, manager, !!props.categories])
  const categories: CalendarCategory[] = useMemo(
    () =>
      props.categories ??
      (lookup
        ? lookupCategories
        : (categoryColumn?.choices ?? []).map((c) => ({ value: c.value, label: c.label }))),
    [props.categories, lookup, lookupCategories, categoryColumn],
  )

  const items: CalendarItem<T>[] = useMemo(
    () =>
      records.map((r) => {
        const category: unknown = read(r, categoryField)
        return {
          id: idOf(r),
          title: text(r, title) || String(idOf(r)),
          start: read(r, startField),
          end: read(r, endField),
          allDay: props.allDay || (start && isDateOnly(start.type)) || undefined,
          category,
          rowId: read(r, rowField),
          description: descriptionFields
            .map((name) => {
              const value: string = text(r, name)
              const c = columnOf(columns, name)
              return value && c ? `${columnLabel(c)}: ${value}` : ''
            })
            .concat(
              // a category that is not in the legend
              category && !categories.some((c) => sameCategory(c.value, category))
                ? text(r, categoryField)
                : '',
            )
            .filter(Boolean)
            .join(', '),
          data: r,
        }
      }),
    [
      records,
      columns,
      categories,
      title,
      startField,
      endField,
      rowField,
      props.allDay,
      JSON.stringify(descriptionFields),
    ],
  )

  // ---------------------------------------------------------------- what may be changed
  const formFields: SchemaFormField[] = useMemo(
    () =>
      schema
        ? fieldsFromSchema(schema, {
            schemaRoot: safeRoot(props.schemaRoot, manager),
            layout,
            showParentKeys: true,
            showSystemInternal: true,
          })
        : none,
    [schema, props.schemaRoot, manager, layout],
  )
  const settable = (name: string | undefined): boolean =>
    formFields.find((f) => f.name.toLocaleLowerCase() == name?.toLocaleLowerCase())
      ?.settableOnUpdate !== false
  const { capabilities } = table
  const canUpdate: boolean = !readOnly && capabilities.canUpdate !== false
  const canMove: boolean = canUpdate && settable(startField) && (!endField || settable(endField))
  const canAdd: boolean = !readOnly && capabilities.canAdd !== false

  const onChange = (change: CalendarChange<T>) => {
    const record: any = change.item.data
    if (!record) return
    const names: string[] = [startField]
    const next: any = { ...record }
    next[propertyKeyOf(record, startField)] = toFieldValue(
      change.start,
      start?.type,
      read(record, startField),
    )
    if (endField && change.end !== null) {
      names.push(endField)
      next[propertyKeyOf(record, endField)] = toFieldValue(
        change.end,
        end?.type,
        read(record, endField) ?? read(record, startField),
      )
    }
    if (rowField && change.rowId !== undefined) {
      names.push(rowField)
      next[propertyKeyOf(record, rowField)] = change.rowId
    }
    save([next], () => {
      props.onSaved?.()
      showToast({
        message: `${change.item.title} ${change.kind == 'move' ? 'moved' : 'changed'}`,
        duration: 10000,
        action: {
          label: 'Undo',
          // only the changed fields: another user may have changed others meanwhile
          onClick: () => {
            const back: any = { ...next }
            names.forEach((n) => (back[propertyKeyOf(back, n)] = read(record, n)))
            save([back], props.onSaved)
          },
        },
      })
    })
  }

  // ---------------------------------------------------------------- form
  const [edited, setEdited] = useState<{ record: T; isNew: boolean } | null>(null)
  const withForm: boolean = props.editForm !== false
  const create = (slot: CalendarSlot) => {
    if (props.onCreate) return props.onCreate(slot)
    if (!dataSource) return
    const values: { [field: string]: unknown } = { ...defaultValues }
    values[startField] = toFieldValue(slot.start, start?.type, null)
    // one day without end stays without: it is often meant so
    if (endField && (end?.required || !slot.allDay || slot.end != slot.start))
      values[endField] = toFieldValue(slot.end, end?.type, null)
    if (rowField && slot.rowId !== undefined) values[rowField] = slot.rowId
    setEdited({ record: createRecordOf(dataSource, formFields, values), isNew: true })
  }
  const closeForm = (changed: boolean) => {
    setEdited(null)
    if (!changed) return
    table.reload()
    props.onSaved?.()
  }

  const missing: string | undefined = !schema
    ? undefined
    : [startField, endField, categoryField, rowField].find((n) => n && !schemaField(n))
  const { error } = table
  return {
    table,
    columns,
    text,
    /** for Calendar and Timeline */
    viewProps: {
      items,
      categories: categoryField || props.categories ? categories : undefined,
      loading: table.loading,
      onRangeChange: (r: CalendarRange) => {
        setRange(r)
        props.onRangeChange?.(r)
      },
      onItemClick:
        props.onItemClick || withForm
          ? (item: CalendarItem<T>) =>
              props.onItemClick
                ? props.onItemClick(item.data!)
                : setEdited({ record: item.data!, isNew: false })
          : undefined,
      onChange: canMove ? onChange : undefined,
      canChange: (item: CalendarItem<T>) => props.canChange?.(item.data!) ?? true,
      onCreate: canAdd && (props.onCreate || withForm) ? create : undefined,
      renderItem: props.renderItem
        ? (item: CalendarItem<T>) => props.renderItem!(item.data!, (name) => text(item.data!, name))
        : undefined,
    },
    messages: (
      <>
        {(missing || !!error) && (
          <Alert
            level='danger'
            title={missing ? undefined : 'The records could not be loaded'}
            action={
              missing ? undefined : (
                <Button size='small' onClick={table.reload}>
                  Try again
                </Button>
              )
            }
          >
            {missing
              ? `The field "${missing}" does not exist.`
              : String((error as any)?.message ?? error)}
          </Alert>
        )}
        {table.total > table.records.length && !error && table.records.length > 0 && (
          <p className='m-0 text-xs text-fg-muted'>
            Incomplete: only {table.records.length.toLocaleString()} of{' '}
            {table.total.toLocaleString()} records are shown.
          </p>
        )}
      </>
    ),
    form: edited && dataSource && (
      <RecordDialog<T>
        key={String(edited.isNew ? 'new' : idOf(edited.record))}
        {...props.formProps}
        dataSource={dataSource}
        dataSourceManager={manager}
        schemaRoot={props.schemaRoot}
        layout={layout}
        record={edited.record}
        isNew={edited.isNew}
        readOnly={!edited.isNew && !canUpdate}
        heading={edited.isNew ? undefined : text(edited.record, title)}
        canDelete={!edited.isNew && !readOnly && capabilities.canDelete !== false}
        onClose={closeForm}
      />
    ),
  }
}

/** form for one record in a dialog, with "Delete" */
function RecordDialog<T>({
  heading,
  canDelete,
  onClose,
  ...options
}: DataSourceFormProps<T> & {
  heading?: string
  canDelete: boolean
  onClose: (changed: boolean) => void
}) {
  const dataSource = options.dataSource!
  const [busy, setBusy] = useState(false)
  const form = useDataSourceForm<T>(dataSource, {
    ...options,
    onSaved: (record, wasNew) => {
      options.onSaved?.(record, wasNew)
      onClose(true)
    },
  })
  const close = async () => {
    if (await form.confirmDiscard()) onClose(false)
  }
  const remove = async () => {
    const ok: boolean = await confirmDialog({
      title: `Delete "${heading}"?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    try {
      if (((await dataSource.entityDeleteMethod([options.record])) as unknown) === false)
        throw new Error('The data source did not accept the change.')
      onClose(true)
    } catch (e: any) {
      form.setFormError(String(e?.message ?? e))
      setBusy(false)
    }
  }
  return (
    <Dialog
      title={heading || `New ${dataSource.entitySchema?.name ?? 'record'}`}
      size='large'
      closeOnBackdrop={false}
      onClose={() => void close()}
      footer={
        <>
          {canDelete && (
            <Button variant='danger' disabled={busy} onClick={() => void remove()}>
              Delete
            </Button>
          )}
          <Button onClick={() => void close()}>{form.readOnly ? 'Close' : 'Cancel'}</Button>
          {!form.readOnly && (
            <Button
              variant='primary'
              disabled={busy || form.saving || (!form.isNew && !form.dirty)}
              onClick={() => void form.save()}
            >
              Save
            </Button>
          )}
        </>
      }
    >
      <DataSourceForm<T> {...options} form={form} toolbar='none' sectionsAs='plain' />
    </Dialog>
  )
}
