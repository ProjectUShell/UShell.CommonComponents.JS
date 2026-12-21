import React, { useEffect, useMemo, useState } from 'react'
import { SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import KanbanBoard, { KanbanBoardProps } from '../boards/KanbanBoard'
import { KanbanColumn, KanbanMove, sameColumn } from '../boards/kanbanModel'
import Alert from '../controls/Alert'
import Button from '../controls/Button'
import { EntityLayout } from '../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { lookupOptionsLoader } from './lookupOptions'
import { columnLabel, SchemaColumn } from './schemaColumns'
import { fieldsFromSchema, propertyKeyOf, SchemaFormField } from './schemaFields'
import { useDataSourceTable } from './useDataSourceTable'
import { columnOf, recordText, safeRoot, useOptimisticUpdates } from './useOptimisticUpdates'

export interface DataSourceKanbanProps<T = any> extends Pick<
  KanbanBoardProps<T>,
  'canMove' | 'onCardClick' | 'limitMode' | 'readOnly' | 'moveMenu' | 'emptyText' | 'className'
> {
  /** the data source (FUSE-fx repository, local store, ...); null shows an empty board */
  dataSource: IDataSource | null | undefined
  /** labels of referenced records (lookups) and the schema root */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** relations and known values; default: from `dataSourceManager` */
  schemaRoot?: SchemaRoot | null
  /** labels and static dropdown entries */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** field that decides the column, e.g. a status with known values or a lookup */
  columnField: string
  /**
   * the columns; default: the known values, yes / no or the records of the lookup (the first 50), otherwise
   * the values that occur. Missing titles come from the schema.
   */
  columns?: KanbanColumn[]
  /** most cards per column, by value: `{ '2': 5 }` */
  limits?: { [columnValue: string]: number }
  /** heading of the cards (default: the identity label of the schema) */
  titleField?: string
  /** further fields on the cards, with labels and formats from the schema */
  cardFields?: string[]
  /** number field with the order inside a column; without it the cards are sorted by the title */
  priorityField?: string
  /** own content of a card; `text(field)` is the formatted value with lookup labels */
  renderCard?: (record: T, text: (fieldName: string) => string) => React.ReactNode
  /** which records are shown */
  filter?: LogicalExpression | null
  /** search text (in the search fields of the schema) */
  search?: string
  /** most records that are loaded (default 500); a note tells when there are more */
  maxRecords?: number
  /** after the move was saved */
  onMoved?: (move: KanbanMove<T>) => void
  /** changing this value loads again */
  reloadKey?: unknown
  locale?: string
  'aria-label'?: string
}

/**
 * Kanban board of an `IDataSource` in one line: columns and labels come from the schema, a move is shown at
 * once and saved; when saving fails, the board shows the stored state again and a message.
 *
 * @example
 * <DataSourceKanban dataSource={tasks} dataSourceManager={dataStore} columnField='Status'
 *   cardFields={['AssigneeId', 'DueDate']} />
 */
function DataSourceKanban<T = any>({
  dataSource,
  dataSourceManager,
  schemaRoot,
  layout,
  columnField,
  columns: ownColumns,
  limits,
  titleField,
  cardFields = NO_FIELDS,
  priorityField,
  renderCard,
  filter,
  search,
  maxRecords = 500,
  onMoved,
  reloadKey,
  readOnly = false,
  locale,
  'aria-label': ariaLabel,
  ...boardProps
}: DataSourceKanbanProps<T>) {
  const schema = dataSource?.entitySchema
  const title: string | undefined =
    titleField ??
    schema?.fields.find((f) => f.identityLabel)?.name ??
    schema?.fields.find((f) => (f.type ?? '').toLocaleLowerCase() == 'string')?.name
  const sortField: string | undefined = priorityField ?? title
  const table = useDataSourceTable<T>(dataSource, {
    dataSourceManager,
    schemaRoot,
    layout,
    filter,
    search: search ?? '',
    searchMode: 'filter',
    defaultSorting: sortField ? [{ key: sortField, descending: false }] : [],
    defaultPageSize: maxRecords,
    reloadKey,
    locale,
  })
  const { records, columns: fields, loading, error, reload, total } = table
  const field: SchemaColumn<T> | undefined = columnOf(fields, columnField)

  // ---------------------------------------------------------------- moves
  const idOf = table.tableProps.getRowId as (r: T) => string | number
  const { records: cards, save } = useOptimisticUpdates<T>(dataSource, {
    records,
    idOf,
    reload,
    failureTitle: 'The card could not be moved',
  })
  const onMove = (move: KanbanMove<T>): void => save(move.changedCards, () => onMoved?.(move))

  // ---------------------------------------------------------------- columns
  const [lookupColumns, setLookupColumns] = useState<KanbanColumn[]>([])
  const lookupEntity: string | undefined = field?.lookupEntityName
  useEffect(() => {
    setLookupColumns([])
    if (!lookupEntity || ownColumns) return
    let active = true
    lookupOptionsLoader(
      dataSourceManager,
      lookupEntity,
    )('')
      .then((o) => active && setLookupColumns(o.map((x) => ({ value: x.value, title: x.label }))))
      .catch((e) => console.warn('Loading the columns failed', e))
    return () => {
      active = false
    }
  }, [lookupEntity, dataSourceManager, !!ownColumns])

  const text = (record: T, name: string): string => recordText(fields, record, name, locale)
  const columns: KanbanColumn[] = useMemo(() => {
    const known: KanbanColumn[] = lookupEntity
      ? lookupColumns
      : (field?.choices ?? []).map((c) => ({ value: c.value, title: c.label }))
    const result: KanbanColumn[] = (ownColumns ?? known).map((c) => ({
      ...c,
      title: c.title ?? known.find((k) => sameColumn(k.value, c.value))?.title,
    }))
    // own columns decide what is shown, otherwise no record gets lost
    if (!ownColumns && field) {
      const found: KanbanColumn[] = []
      cards.forEach((r) => {
        const value: unknown = field.value!(r)
        if ([...result, ...found].some((c) => sameColumn(c.value, value))) return
        const label: string = text(r, field.fieldName)
        const column: KanbanColumn = { value, title: label || '(empty)' }
        if (label) found.push(column)
        else result.unshift({ ...column, value: null })
      })
      // a fixed order, also after a move
      found.sort((a, b) =>
        typeof a.value == 'number' && typeof b.value == 'number'
          ? a.value - b.value
          : String(a.title).localeCompare(String(b.title)),
      )
      result.push(...found)
    }
    return result.map((c) => ({ ...c, limit: c.limit ?? limits?.[String(c.value)] }))
  }, [ownColumns, lookupColumns, field, cards, JSON.stringify(limits)])

  // ---------------------------------------------------------------- what may be changed
  const formFields: SchemaFormField[] = useMemo(
    () =>
      schema
        ? fieldsFromSchema(schema, {
            schemaRoot: safeRoot(schemaRoot, dataSourceManager),
            layout,
            showParentKeys: true,
            showSystemInternal: true,
          })
        : [],
    [schema, schemaRoot, dataSourceManager, layout],
  )
  const formField = (name: string | undefined): SchemaFormField | undefined =>
    formFields.find((f) => f.name.toLocaleLowerCase() == name?.toLocaleLowerCase())
  const target: SchemaFormField | undefined = formField(columnField)
  const locked: boolean =
    readOnly || target?.settableOnUpdate === false || table.capabilities.canUpdate === false
  const ordered: boolean = !!priorityField && formField(priorityField)?.settableOnUpdate !== false

  const sample: T | undefined = cards[0]
  const propertyOf = (name: string): string => propertyKeyOf(sample, name)
  const missing: string | undefined =
    schema && fields.length > 0 && !field ? columnField : undefined

  return (
    <div className='flex h-full min-h-0 flex-col gap-2'>
      {(missing || !!error) && (
        <Alert level='danger' title={missing ? undefined : 'The records could not be loaded'}>
          {missing
            ? `The field "${missing}" does not exist.`
            : String((error as any)?.message ?? error)}
          {!missing && (
            <Button size='small' className='mt-2' onClick={reload}>
              Try again
            </Button>
          )}
        </Alert>
      )}
      <div className='min-h-0 flex-1'>
        <KanbanBoard<T>
          {...boardProps}
          aria-label={ariaLabel ?? (field ? `Board by ${columnLabel(field)}` : 'Board')}
          cards={cards}
          columns={columns}
          columnField={propertyOf(columnField)}
          priorityField={ordered ? propertyOf(priorityField!) : undefined}
          getCardId={idOf}
          cardLabel={(r) => (title && text(r, title)) || String(idOf(r))}
          readOnly={locked}
          canMove={(r, value) =>
            // a required field cannot be emptied
            !(target?.required && sameColumn(value, null)) &&
            (boardProps.canMove?.(r, value) ?? true)
          }
          loading={loading}
          renderCard={(r) =>
            renderCard ? (
              renderCard(r, (name) => text(r, name))
            ) : (
              <div className='flex flex-col gap-1'>
                <span className='break-words font-medium'>
                  {(title && text(r, title)) || String(idOf(r))}
                </span>
                {cardFields.map((name) => {
                  const c: SchemaColumn<T> | undefined = columnOf(fields, name)
                  const value: string = text(r, name)
                  return (
                    c &&
                    value && (
                      <span key={name} className='truncate text-xs text-fg-muted'>
                        {columnLabel(c)}: <span className='text-fg'>{value}</span>
                      </span>
                    )
                  )
                })}
              </div>
            )
          }
          onMove={onMove}
        />
      </div>
      {total > records.length && !error && records.length > 0 && (
        <p className='m-0 text-xs text-fg-muted'>
          Incomplete: only {records.length.toLocaleString()} of {total.toLocaleString()} records are
          shown.
        </p>
      )}
    </div>
  )
}

const NO_FIELDS: string[] = []

export default DataSourceKanban
