import React, { useMemo } from 'react'
import { IDataSource } from 'ushell-modulebase'
import Timeline, { TimelineProps, TimelineRow } from '../calendar/Timeline'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { CalendarBindingProps, useCalendarRecords } from './useCalendarRecords'
import { useDataSourceTable } from './useDataSourceTable'
import { columnOf, recordText } from './useOptimisticUpdates'

export interface DataSourceTimelineProps<T = any>
  extends
    CalendarBindingProps<T>,
    Pick<
      TimelineProps<T>,
      | 'zoom'
      | 'defaultZoom'
      | 'onZoomChange'
      | 'zooms'
      | 'markConflicts'
      | 'rowHeader'
      | 'rowHeaderWidth'
      | 'renderRow'
      | 'canChangeRow'
      | 'emptyText'
    > {
  /** field that decides the row, usually a lookup (e.g. PersonId) */
  rowField: string
  /** the rows; default: the records of the lookup or the known values */
  rows?: TimelineRow[]
  /** field of the referenced entity whose text groups the rows, e.g. DepartmentId */
  rowGroupField?: string
  /** field of the referenced entity for the second line */
  rowDescriptionField?: string
  /** true: only rows with entries in the visible time */
  onlyUsedRows?: boolean
  /** most rows that are loaded (default 200) */
  maxRows?: number
}

/**
 * Timeline of an `IDataSource` (FUSE-fx repository): one row per referenced record, only the visible time is
 * loaded, moving saves at once with "Undo", a click opens the form of the record.
 *
 * @example
 * <DataSourceTimeline dataSource={absences} dataSourceManager={manager} rowField='PersonId'
 *   startField='From' endField='To' categoryField='Kind' />
 */
function DataSourceTimeline<T = any>(props: DataSourceTimelineProps<T>) {
  const { rowField, rowGroupField, rowDescriptionField, onlyUsedRows, dataSourceManager, locale } =
    props
  const { viewProps, messages, form, columns } = useCalendarRecords<T>(props, {
    openEnd: true,
    rowField,
    noun: 'entry',
  })
  const rowColumn = columnOf(columns, rowField)

  // ---------------------------------------------------------------- rows
  const lookup: string | undefined = props.rows ? undefined : rowColumn?.lookupEntityName
  const rowSource: IDataSource | null = useMemo(
    () => (lookup ? (dataSourceManager?.tryGetDataSource(lookup) ?? null) : null),
    [lookup, dataSourceManager],
  )
  const rowSchema = rowSource?.entitySchema
  const label: string | undefined = rowSchema?.fields.find((f) => f.identityLabel)?.name
  const rowTable = useDataSourceTable<any>(rowSource, {
    dataSourceManager,
    schemaRoot: props.schemaRoot,
    search: '',
    searchMode: 'filter',
    defaultSorting: label ? [{ key: label, descending: false }] : [],
    defaultPageSize: props.maxRows ?? 200,
    reloadKey: props.reloadKey,
    locale,
  })
  const rows: TimelineRow[] = useMemo(() => {
    let list: TimelineRow[] =
      props.rows ??
      (rowSchema
        ? rowTable.records.map((r) => ({
            id: EntitySchemaService.getPrimaryKey(rowSchema, r) as any,
            title: String(EntitySchemaService.getLabelByEntitySchema(rowSchema, r) ?? ''),
            group: recordText(rowTable.columns, r, rowGroupField, locale) || undefined,
            description: recordText(rowTable.columns, r, rowDescriptionField, locale) || undefined,
          }))
        : (rowColumn?.choices ?? []).map((c) => ({ id: c.value as any, title: c.label })))
    if (!props.rows) {
      // records of rows that were not loaded, or plain values: nothing gets lost
      const known = new Set(list.map((r) => String(r.id)))
      viewProps.items.forEach((i) => {
        if (i.rowId === null || i.rowId === undefined || known.has(String(i.rowId))) return
        known.add(String(i.rowId))
        list = [
          ...list,
          { id: i.rowId, title: recordText(columns, i.data!, rowField, locale) || String(i.rowId) },
        ]
      })
    }
    if (!onlyUsedRows) return list
    const used = new Set(viewProps.items.map((i) => String(i.rowId)))
    return list.filter((r) => used.has(String(r.id)))
  }, [
    props.rows,
    rowSchema,
    rowTable.records,
    rowTable.columns,
    rowColumn,
    viewProps.items,
    onlyUsedRows,
    rowGroupField,
    rowDescriptionField,
  ])

  return (
    <div className='flex h-full min-h-0 flex-col gap-2'>
      {messages}
      {!!rowTable.error && (
        <p className='m-0 text-sm text-danger'>
          The rows could not be loaded: {String((rowTable.error as any)?.message ?? rowTable.error)}
        </p>
      )}
      {!!rowSchema && rowTable.total > rowTable.records.length && rowTable.records.length > 0 && (
        <p className='m-0 text-xs text-fg-muted'>
          Only the first {rowTable.records.length.toLocaleString()} of{' '}
          {rowTable.total.toLocaleString()} rows, and those with entries.
        </p>
      )}
      <div className='min-h-0 flex-1'>
        <Timeline<T>
          rowHeader={rowSchema?.name}
          {...(props as Omit<typeof props, keyof typeof viewProps>)}
          {...viewProps}
          rows={rows}
          loading={viewProps.loading || rowTable.loading}
        />
      </div>
      {form}
    </div>
  )
}

export default DataSourceTimeline
