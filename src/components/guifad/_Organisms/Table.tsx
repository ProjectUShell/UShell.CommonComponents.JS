import React, { useCallback, useMemo, useRef, useState } from 'react'
import { LogicalExpression, PagingParams, SortingField } from 'fusefx-repositorycontract'
import { EntitySchema, FieldSchema } from 'fusefx-modeldescription'
import DataTable, { DataTableDensity } from '../../../controls/DataTable'
import { DataTableColumn, DataTableRowId, DataTableSort } from '../../../controls/dataTableModel'
import { applyFilter } from '../../../utils/LogicUtils'
import { flatTree } from '../../../binding/flatTree'

/**
 * @deprecated Compatibility shell (path kept: modules import it from `dist/.../guifad/_Organisms/Table`).
 * The table is the `DataTable` of the design system; for data sources use `DataSourceTable`.
 * The props stay as they were; `tableColors` and `classNameHeader` are ignored (the look decides).
 */

export interface TableColumn {
  label: string
  fieldName: string
  fieldType: string
  key: string
  onRenderCell?: (cellValue: any, record: any) => React.JSX.Element | string
  minCellLength?: number
  maxCellLength?: number
  renderFilter?: (
    filter: LogicalExpression,
    onFilterChanged: (filter: LogicalExpression | null) => void,
    column: TableColumn,
    availableRecords: any[],
  ) => React.JSX.Element
  sortable?: boolean
}

/** @deprecated the colors follow the look (theme); kept for compatibility, ignored */
export interface TableColors {
  header?: string
  headerHover?: string
  cell?: string
  cellHover?: string
}

export interface ExpandableProps {
  renderExpandedRow: (record: any) => React.JSX.Element
  rowExpandable: (record: any) => boolean
}

function parseDateValue(v: any): Date | null {
  if (v === undefined || v === null || v === '') return null
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v
  if (typeof v == 'string') {
    // a pure date ('YYYY-MM-DD') is a calendar day: parse it as local date, not as UTC midnight
    const m: RegExpMatchArray | null = v.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  }
  const d: Date = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Type aware display value of a cell (used when a column has no onRenderCell):
 * booleans as Yes/No, dates as localized date, null/undefined as empty text.
 */
export function formatCellValue(v: any, fieldType: string | undefined): any {
  if (v === undefined || v === null) return ''
  const t: string = (fieldType || '').toLocaleLowerCase()
  if (t == 'bool' || t == 'boolean') {
    return v === true || v === 'true' || v === 1 ? 'Yes' : 'No'
  }
  if (t == 'date' || t == 'datetime') {
    const d: Date | null = parseDateValue(v)
    // unparsable values are shown as they are instead of 'Invalid Date'
    return d ? d.toLocaleDateString('de') : String(v)
  }
  if (typeof v == 'object' && !React.isValidElement(v)) {
    return v instanceof Date ? v.toLocaleDateString('de') : JSON.stringify(v)
  }
  return v
}

function getEntitySchemaFromColumns(columns: TableColumn[]): EntitySchema {
  const result: EntitySchema = new EntitySchema()
  result.fields = columns.map((c) => new FieldSchema(c.fieldName, c.fieldType))
  result.name = 'TableEntity'
  return result
}

function alignOf(fieldType: string | undefined): 'start' | 'center' | 'end' | undefined {
  const t: string = (fieldType || '').toLocaleLowerCase()
  if (['int16', 'int32', 'int64', 'integer', 'decimal', 'double', 'float', 'single', 'number'].includes(t))
    return 'end'
  if (t == 'bool' || t == 'boolean') return 'center'
  return undefined
}

export interface LegacyColumnOptions {
  /** server sorting: only columns marked `sortable` can be sorted */
  serverSorting: boolean
  /** column filters (renderFilter) are offered */
  filtering: boolean
  filterByColumn: { [fieldName: string]: LogicalExpression }
  onColumnFilterChange: (filter: LogicalExpression | null, column: TableColumn) => void
  /** the records the filter panel offers values from (a function: read when the panel opens) */
  availableRecords: any[] | (() => any[])
}

/** the columns of the former Table as DataTable columns (also used by the EntityTable shell) */
export function legacyColumnsToDataTable(
  columns: TableColumn[],
  options: LegacyColumnOptions,
): DataTableColumn[] {
  return columns.map((c) => {
    const result: DataTableColumn = {
      key: c.key,
      header: c.label,
      headerText: c.label,
      field: c.fieldName,
      align: alignOf(c.fieldType),
      sortable: options.serverSorting ? c.sortable === true : c.sortable !== false,
      render: (value: any, record: any) =>
        c.onRenderCell ? c.onRenderCell(value, record) : formatCellValue(value, c.fieldType),
    }
    // the former length limits were characters: about 8px each
    if (c.maxCellLength) result.maxWidth = Math.max(64, c.maxCellLength * 8)
    if (c.minCellLength) result.minWidth = Math.max(64, c.minCellLength * 8)
    if (c.renderFilter && options.filtering) {
      const current: LogicalExpression | undefined = options.filterByColumn[c.fieldName]
      result.filter = {
        active: !!current,
        render: (close) =>
          c.renderFilter!(
            current as LogicalExpression,
            (f) => {
              options.onColumnFilterChange(f, c)
              close()
            },
            c,
            typeof options.availableRecords == 'function'
              ? options.availableRecords()
              : options.availableRecords,
          ),
      }
    }
    return result
  })
}

export function toDataTableSorting(sorting: SortingField[] | undefined, columns: TableColumn[]): DataTableSort[] {
  return (sorting ?? [])
    .map((s) => {
      const column: TableColumn | undefined = columns.find(
        (c) => c.fieldName == s.fieldName || c.key == s.fieldName,
      )
      return column ? { key: column.key, descending: !!s.descending } : null
    })
    .filter((s): s is DataTableSort => !!s)
}

export function toSortingFields(sorting: DataTableSort[], columns: TableColumn[]): SortingField[] {
  return sorting.map((s) => ({
    fieldName: columns.find((c) => c.key == s.key)?.fieldName ?? s.key,
    descending: s.descending,
  }))
}

/** the id of a record as the former Table determined it (getId, `id`, `Id`, otherwise the object) */
export function useLegacyRowId(getId?: (e: any) => any): (record: any, index: number) => DataTableRowId {
  const syntheticKeys = useRef(new WeakMap<object, string>())
  const counter = useRef(0)
  return useCallback(
    (r: any, index: number): DataTableRowId => {
      let id: any = undefined
      if (r !== null && r !== undefined) {
        if (getId) id = getId(r)
        else if (typeof r == 'object') id = 'id' in r ? r.id : r.Id
      }
      if (id !== undefined && id !== null) return typeof id == 'object' ? JSON.stringify(id) : id
      if (r !== null && typeof r == 'object') {
        let key: string | undefined = syntheticKeys.current.get(r)
        if (!key) {
          counter.current++
          key = '__row_' + counter.current
          syntheticKeys.current.set(r, key)
        }
        return key
      }
      return '__value_' + String(r ?? index)
    },
    [getId],
  )
}

/** density of the former rowHeight (1 = compact lines) */
export function densityOfRowHeight(rowHeight: number | undefined): DataTableDensity | undefined {
  if (rowHeight === undefined) return undefined
  if (rowHeight <= 1) return 'compact'
  if (rowHeight >= 3) return 'comfortable'
  return 'normal'
}

/** roots and children of a flat list (isParent(child, parent)) */
export function useLegacyTree(
  records: any[],
  isParent: ((c: any, p: any) => boolean) | undefined,
  enabled: boolean,
): { roots: any[]; getChildren?: (r: any) => any[] } {
  return useMemo(() => {
    if (!isParent || !enabled) return { roots: records }
    const tree = flatTree(records, isParent)
    return { roots: tree.roots, getChildren: tree.getChildren }
  }, [records, isParent, enabled])
}

/**
 * @deprecated Use `DataTable` (records and columns) or `DataSourceTable` (an `IDataSource`).
 * Same props as before; rendered by `DataTable`.
 */
const Table: React.FC<{
  columns: TableColumn[]
  records: any[]
  entityName?: string
  getId?: (e: any) => any
  className?: string
  /** @deprecated ignored (the look decides) */
  classNameHeader?: string
  onRecordEnter?: (r: any) => void
  onSelectedRecordsChange?: (selectedRecords: any[]) => void
  selectedRecords?: any
  pagingParams?: PagingParams
  totalCount?: number
  onPagingParamsChange?: (p: PagingParams) => void
  initialSortingParams?: SortingField[]
  onSortingParamsChange?: (sortingParams: SortingField[], changedField: SortingField) => void
  initialFilters?: { [c: string]: LogicalExpression }
  onFilterChanged?: (filterByColumn: { [c: string]: LogicalExpression }) => void
  expandableRowProps?: ExpandableProps
  rowHeight?: number
  /** @deprecated ignored (the look decides) */
  tableColors?: TableColors
  useClientFilter?: boolean
  isParent?: (c: any, p: any) => boolean
  showTree?: boolean
  pageSizes?: number[]
}> = ({
  columns,
  records,
  entityName,
  getId,
  className,
  onRecordEnter,
  onSelectedRecordsChange,
  selectedRecords,
  pagingParams,
  totalCount,
  onPagingParamsChange,
  initialSortingParams,
  onSortingParamsChange,
  initialFilters,
  onFilterChanged,
  expandableRowProps,
  rowHeight,
  useClientFilter = false,
  isParent,
  showTree = true,
  pageSizes = [10, 20, 50],
}) => {
  const allRecords: any[] = records || []
  const getRowId = useLegacyRowId(getId)

  // ---------------------------------------------------------------- column filters
  const [ownFilters, setOwnFilters] = useState<{ [c: string]: LogicalExpression }>(
    initialFilters ?? {},
  )
  // the parent may hand in new filters (e.g. reset when the entity changes)
  const [lastInitialFilters, setLastInitialFilters] = useState(initialFilters)
  if (lastInitialFilters !== initialFilters) {
    setLastInitialFilters(initialFilters)
    setOwnFilters(initialFilters ?? {})
  }
  const onColumnFilterChange = (filter: LogicalExpression | null, column: TableColumn) => {
    const next: { [c: string]: LogicalExpression } = { ...ownFilters }
    if (filter) next[column.fieldName] = filter
    else delete next[column.fieldName]
    setOwnFilters(next)
    onFilterChanged?.(next)
  }

  // ---------------------------------------------------------------- sorting
  const serverSorting: boolean = !!onSortingParamsChange
  const [sorting, setSorting] = useState<DataTableSort[]>(() =>
    toDataTableSorting(initialSortingParams, columns),
  )
  const [lastInitialSorting, setLastInitialSorting] = useState(initialSortingParams)
  if (lastInitialSorting !== initialSortingParams) {
    setLastInitialSorting(initialSortingParams)
    setSorting(toDataTableSorting(initialSortingParams, columns))
  }
  const changeSorting = (next: DataTableSort[]) => {
    setSorting(next)
    if (!onSortingParamsChange) return
    const fields: SortingField[] = toSortingFields(next, columns)
    const previous: DataTableSort[] = sorting
    const changed: DataTableSort | undefined =
      next.find((s) => !previous.some((p) => p.key == s.key && p.descending == s.descending)) ??
      previous.find((p) => !next.some((s) => s.key == p.key))
    const changedField: SortingField = changed
      ? {
          fieldName: columns.find((c) => c.key == changed.key)?.fieldName ?? changed.key,
          descending: next.some((s) => s.key == changed.key) ? changed.descending : false,
        }
      : (fields[0] ?? { fieldName: '', descending: false })
    onSortingParamsChange(fields, changedField)
  }

  // ---------------------------------------------------------------- records
  const shownRecords: any[] = useMemo(() => {
    let result: any[] = allRecords
    if (useClientFilter) {
      const schema: EntitySchema = getEntitySchemaFromColumns(columns)
      Object.keys(ownFilters).forEach((f) => (result = applyFilter(result, ownFilters[f], schema)))
    }
    return result
  }, [allRecords, useClientFilter, ownFilters, columns])
  const tree = useLegacyTree(shownRecords, isParent, showTree)
  const expandedParents: DataTableRowId[] = useMemo(
    () =>
      tree.getChildren
        ? shownRecords
            .map((r, i) => ((tree.getChildren!(r)?.length ?? 0) > 0 ? getRowId(r, i) : null))
            .filter((x): x is DataTableRowId => x !== null)
        : [],
    [tree, shownRecords, getRowId],
  )

  const tableColumns: DataTableColumn[] = useMemo(
    () =>
      legacyColumnsToDataTable(columns, {
        serverSorting,
        filtering: !!onFilterChanged || useClientFilter,
        filterByColumn: ownFilters,
        onColumnFilterChange,
        availableRecords: allRecords,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columns, serverSorting, onFilterChanged, useClientFilter, ownFilters, allRecords],
  )

  // ---------------------------------------------------------------- selection
  const selectedIds: DataTableRowId[] | undefined = Array.isArray(selectedRecords)
    ? selectedRecords.map((r: any, i: number) => getRowId(r, i))
    : undefined
  const [ownSelection, setOwnSelection] = useState<DataTableRowId[]>(selectedIds ?? [])
  const signature: string = JSON.stringify(selectedIds ?? null)
  const [lastSignature, setLastSignature] = useState(signature)
  if (lastSignature !== signature) {
    setLastSignature(signature)
    if (selectedIds) setOwnSelection(selectedIds)
  }

  // ---------------------------------------------------------------- paging
  const serverPaging: boolean = !!pagingParams && !!onPagingParamsChange

  return (
    <DataTable
      // as before: the table fills the height of its parent and scrolls inside
      className={`h-full max-h-full ${className ?? ''}`}
      records={tree.roots}
      columns={tableColumns}
      getRowId={getRowId}
      storageKey={entityName ? 'table_' + entityName : undefined}
      // sorting
      sorting={serverSorting ? sorting : undefined}
      defaultSorting={serverSorting ? undefined : sorting}
      onSortingChange={changeSorting}
      manualSorting={serverSorting}
      // paging: the former table showed the given records (the parent paged)
      pagination={serverPaging}
      paging={serverPaging ? { page: pagingParams!.pageNumber, pageSize: pagingParams!.pageSize } : undefined}
      total={serverPaging ? (totalCount ?? allRecords.length) : undefined}
      onPagingChange={
        serverPaging
          ? (p) => onPagingParamsChange!({ pageNumber: p.page, pageSize: p.pageSize })
          : undefined
      }
      pageSizeOptions={pageSizes}
      // selection and rows
      selectionMode={onSelectedRecordsChange || selectedRecords ? 'multiple' : 'none'}
      selectedIds={ownSelection}
      onSelectionChange={(ids, selected) => {
        setOwnSelection(ids)
        onSelectedRecordsChange?.(selected)
      }}
      onRowOpen={onRecordEnter}
      renderExpanded={expandableRowProps ? (r) => expandableRowProps.renderExpandedRow(r) : undefined}
      isExpandable={expandableRowProps ? (r) => expandableRowProps.rowExpandable(r) : undefined}
      getChildren={tree.getChildren}
      defaultExpandedIds={expandedParents}
      density={densityOfRowHeight(rowHeight)}
      bordered={false}
      stickyHeader
    />
  )
}

export default Table
