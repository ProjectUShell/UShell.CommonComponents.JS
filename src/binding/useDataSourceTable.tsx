import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SchemaRoot } from 'fusefx-modeldescription'
import {
  LogicalExpression,
  PaginatedList,
  PagingParams,
  SortingField,
} from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceCapabilities, IDataSourceManagerWidget } from 'ushell-modulebase'
import { DataTableProps } from '../controls/DataTable'
import { DataTablePaging, DataTableRowId, DataTableSort } from '../controls/dataTableModel'
import { EntityLayout } from '../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { buildIsInFilter } from '../utils/LogicUtils'
import { getValue } from '../utils/StringUtils'
import {
  ColumnFilterValue,
  columnFiltersToExpression,
  combineExpressions,
  describeColumnFilter,
} from './columnFilters'
import { SchemaColumn, columnLabel, columnsFromSchema, searchExpressionOf } from './schemaColumns'
import ColumnFilterEditor from './ColumnFilterEditor'
import { FilterField, describeExpression, filterFieldsOf } from './filterModel'
import { LookupOption, lookupOptionsLoader } from './lookupOptions'
import { formatCellValue } from '../controls/dataTableModel'

/** how the search text is applied */
export type DataSourceSearchMode = 'auto' | 'filter' | 'backend'

export interface UseDataSourceTableOptions<T = any> {
  /** relations (lookups) and known value ranges; default: from `dataSourceManager` */
  schemaRoot?: SchemaRoot | null
  /** resolves referenced records (lookup labels and lookup filters) and the schema root */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** labels, order (`tableFields`) and static dropdown entries */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** only these fields, in this order */
  include?: string[]
  /** without these fields */
  exclude?: string[]
  /**
   * own columns: a list replaces / extends the generated ones by key (same key = override of
   * properties, new key = added at the end); a function gets the generated columns and returns the result
   */
  columns?: Partial<SchemaColumn<T>>[] | ((generated: SchemaColumn<T>[]) => SchemaColumn<T>[])
  /** fixed filter (e.g. "only active", the parent record) - combined with AND, not visible as chip */
  filter?: LogicalExpression | null
  /** controlled search text */
  search?: string
  /**
   * 'filter': the text is searched in the search fields of the schema (contains, OR) - combinable
   * with column filters; 'backend': the backend search (`getRecordsBySearchExpression`) - used alone;
   * 'auto' (default): backend search when the data source supports it and no other filter is set
   */
  searchMode?: DataSourceSearchMode
  defaultSorting?: DataTableSort[]
  defaultPageSize?: number
  /** first page to show (1-based), e.g. to come back to where the user was */
  defaultPage?: number
  /** search text at the start (uncontrolled) */
  defaultSearch?: string
  /** initial column filters */
  defaultFilters?: { [columnKey: string]: ColumnFilterValue }
  /** initial advanced filters (FilterBuilder): one chip each, the user can change or remove them */
  defaultAdvancedFilters?: LogicalExpression[]
  /** loads all records once and lets the table sort and page (small data sources) */
  clientSide?: boolean
  /** columns without filter button */
  filterable?: boolean
  /** changing this value reloads */
  reloadKey?: unknown
  locale?: string
}

/** a set column filter (for chips) */
export interface ActiveColumnFilter {
  key: string
  label: string
  description: string
  value: ColumnFilterValue
}

export interface DataSourceTableState<T = any> {
  /** spread into a DataTable: records, total, columns, sorting, paging, loading, error, row ids */
  tableProps: Pick<
    DataTableProps<T>,
    | 'records'
    | 'columns'
    | 'getRowId'
    | 'loading'
    | 'error'
    | 'sorting'
    | 'onSortingChange'
    | 'paging'
    | 'onPagingChange'
    | 'total'
    | 'manualSorting'
    | 'pagination'
  >
  columns: SchemaColumn<T>[]
  records: T[]
  total: number
  loading: boolean
  error: unknown
  reload: () => void
  search: string
  setSearch: (text: string) => void
  filters: { [columnKey: string]: ColumnFilterValue }
  setFilter: (columnKey: string, value: ColumnFilterValue | null) => void
  /** clears the column filters and the advanced filters */
  clearFilters: () => void
  activeFilters: ActiveColumnFilter[]
  /** the filters built with the FilterBuilder - each one a chip, all combined with AND */
  advancedFilters: LogicalExpression[]
  setAdvancedFilters: (expressions: LogicalExpression[]) => void
  addAdvancedFilter: (expression: LogicalExpression) => void
  /** replaces the filter at the index (null removes it) */
  updateAdvancedFilter: (index: number, expression: LogicalExpression | null) => void
  removeAdvancedFilter: (index: number) => void
  /** readable text of each advanced filter */
  advancedFilterDescriptions: string[]
  /** the filterable fields (for a FilterBuilder) */
  filterFields: FilterField[]
  /** options of lookup fields (for a FilterBuilder) */
  loadLookupOptions: (field: FilterField, search: string) => Promise<LookupOption[]>
  /** the expression sent to the data source (fixed filter, column filters, search) */
  expression?: LogicalExpression
  /** the backend search is used for the current search text */
  usesBackendSearch: boolean
  capabilities: IDataSourceCapabilities
}

function toPaging(p: DataTablePaging): PagingParams {
  return { pageNumber: p.page, pageSize: p.pageSize }
}

function errorText(error: unknown): string {
  if (!error) return ''
  if (typeof error == 'string') return error
  const e: any = error
  return e.message || e.Message || e.faultMessage || JSON.stringify(e)
}

function mergeColumns<T>(
  generated: SchemaColumn<T>[],
  own: UseDataSourceTableOptions<T>['columns'],
): SchemaColumn<T>[] {
  if (!own) return generated
  if (typeof own == 'function') return own(generated)
  const result: SchemaColumn<T>[] = generated.map((g) => {
    const o = own.find((c) => c.key == g.key)
    return o ? ({ ...g, ...o } as SchemaColumn<T>) : g
  })
  own
    .filter((o) => o.key && !generated.some((g) => g.key == o.key))
    .forEach((o) => result.push({ fieldName: o.key!, header: o.key!, ...o } as SchemaColumn<T>))
  return result
}

/**
 * Binds an `IDataSource` (FUSE-fx repository, local store, ...) to a `DataTable`: columns from the
 * entity schema, server paging, sorting and counting, column filters as FUSE expressions, free text
 * search, fixed filters and lookup labels. Use `DataSourceTable` for the complete table; use this
 * hook for own layouts around a `DataTable`.
 *
 * @example
 * const t = useDataSourceTable(dataSource, { dataSourceManager })
 * return <DataTable aria-label='Persons' {...t.tableProps} selectionMode='multiple' />
 */
export function useDataSourceTable<T = any>(
  dataSource: IDataSource | null | undefined,
  options: UseDataSourceTableOptions<T> = {},
): DataSourceTableState<T> {
  const {
    dataSourceManager,
    layout,
    include,
    exclude,
    filter,
    searchMode = 'auto',
    defaultSorting,
    defaultPageSize = 20,
    defaultPage = 1,
    defaultSearch = '',
    defaultFilters,
    defaultAdvancedFilters,
    clientSide = false,
    filterable = true,
    reloadKey,
    locale,
  } = options
  const schemaRoot: SchemaRoot | null | undefined =
    options.schemaRoot ?? safeSchemaRoot(dataSourceManager)
  const entitySchema = dataSource?.entitySchema

  // ---------------------------------------------------------------- state
  const [sorting, setSorting] = useState<DataTableSort[]>(defaultSorting ?? [])
  const [paging, setPaging] = useState<DataTablePaging>({
    page: defaultPage,
    pageSize: defaultPageSize,
  })
  const [filters, setFilters] = useState<{ [key: string]: ColumnFilterValue }>(defaultFilters ?? {})
  const [advancedFilters, setAdvancedFiltersState] = useState<LogicalExpression[]>(
    defaultAdvancedFilters ?? [],
  )
  const [searchState, setSearchState] = useState<string>(defaultSearch)
  const search: string = options.search ?? searchState
  const [reloadCounter, setReloadCounter] = useState(0)
  const [result, setResult] = useState<PaginatedList | null>(null)
  const [loading, setLoading] = useState<boolean>(!!dataSource)
  const [error, setError] = useState<unknown>(null)
  const [capabilities, setCapabilities] = useState<IDataSourceCapabilities>({})
  const [lookupLabels, setLookupLabels] = useState<{ [entity: string]: { [key: string]: string } }>(
    {},
  )
  const requestId = useRef(0)

  useEffect(() => {
    let active = true
    setCapabilities({})
    dataSource
      ?.getCapabilities?.()
      .then((c) => active && setCapabilities(c ?? {}))
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [dataSource])

  // a new data source starts again
  const started = useRef(false)
  useEffect(() => {
    if (started.current) setPaging((p) => ({ ...p, page: 1 }))
    started.current = true
    setFilters(defaultFilters ?? {})
    setAdvancedFiltersState(defaultAdvancedFilters ?? [])
    setResult(null)
  }, [dataSource?.dataSourceUid])

  // ---------------------------------------------------------------- columns
  const lookupLabel = useCallback(
    (entityName: string, key: unknown) => lookupLabels[entityName]?.[String(key)],
    [lookupLabels],
  )
  const baseColumns: SchemaColumn<T>[] = useMemo(() => {
    if (!entitySchema) return []
    return mergeColumns(
      columnsFromSchema<T>(entitySchema, { schemaRoot, layout, include, exclude, lookupLabel }),
      options.columns,
    )
  }, [
    entitySchema,
    schemaRoot,
    layout,
    JSON.stringify(include),
    JSON.stringify(exclude),
    lookupLabel,
    options.columns,
  ])

  const setFilter = useCallback((key: string, value: ColumnFilterValue | null) => {
    setFilters((f) => {
      const next = { ...f }
      if (value) next[key] = value
      else delete next[key]
      return next
    })
    setPaging((p) => ({ ...p, page: 1 }))
  }, [])

  const loadLookupOptions = useCallback(
    (entityName: string) => lookupOptionsLoader(dataSourceManager, entityName),
    [dataSourceManager],
  )
  const changeAdvancedFilters = useCallback(
    (change: (current: LogicalExpression[]) => LogicalExpression[]) => {
      setAdvancedFiltersState((current) => change(current).filter((e) => !!e))
      setPaging((p) => ({ ...p, page: 1 }))
    },
    [],
  )
  const setAdvancedFilters = useCallback(
    (expressions: LogicalExpression[]) => changeAdvancedFilters(() => [...(expressions ?? [])]),
    [changeAdvancedFilters],
  )
  const addAdvancedFilter = useCallback(
    (expression: LogicalExpression) => changeAdvancedFilters((c) => [...c, expression]),
    [changeAdvancedFilters],
  )
  const updateAdvancedFilter = useCallback(
    (index: number, expression: LogicalExpression | null) =>
      changeAdvancedFilters((c) =>
        expression
          ? c.map((e, i) => (i == index ? expression : e))
          : c.filter((_, i) => i != index),
      ),
    [changeAdvancedFilters],
  )
  const removeAdvancedFilter = useCallback(
    (index: number) => updateAdvancedFilter(index, null),
    [updateAdvancedFilter],
  )

  const columns: SchemaColumn<T>[] = useMemo(
    () =>
      baseColumns.map((c) => {
        if (!filterable || !c.filterKind || c.filter) return c
        if (c.filterKind == 'lookup' && !dataSourceManager) return c
        const value: ColumnFilterValue | undefined = filters[c.key]
        const label: string = columnLabel(c)
        return {
          ...c,
          filter: {
            active: !!value,
            label: `Filter ${label}`,
            render: (close: () => void) => (
              <ColumnFilterEditor
                kind={c.filterKind!}
                label={label}
                value={value}
                onChange={(v) => setFilter(c.key, v)}
                onClose={close}
                choices={c.choices}
                loadOptions={c.lookupEntityName ? loadLookupOptions(c.lookupEntityName) : undefined}
                nullable={!c.fieldSchema?.required}
                locale={locale}
              />
            ),
          },
        }
      }),
    [baseColumns, filters, filterable, dataSourceManager, setFilter, loadLookupOptions, locale],
  )

  // ---------------------------------------------------------------- query
  const columnExpression: LogicalExpression | undefined = useMemo(
    () => columnFiltersToExpression(filters, baseColumns),
    [filters, baseColumns],
  )
  const trimmedSearch: string = search.trim()
  const otherFilters: boolean = !!columnExpression || !!filter || advancedFilters.length > 0
  const usesBackendSearch: boolean =
    !!trimmedSearch &&
    !!dataSource?.getRecordsBySearchExpression &&
    (searchMode == 'backend' ||
      (searchMode == 'auto' && !!capabilities.supportsSearchExpressions && !otherFilters))
  const expression: LogicalExpression | undefined = useMemo(
    () =>
      combineExpressions([
        filter,
        columnExpression,
        ...advancedFilters,
        !usesBackendSearch && trimmedSearch && entitySchema
          ? searchExpressionOf(entitySchema, trimmedSearch)
          : null,
      ]),
    [filter, columnExpression, advancedFilters, usesBackendSearch, trimmedSearch, entitySchema],
  )

  const sortingFields: SortingField[] = useMemo(
    () =>
      sorting
        .map((s) => {
          const c = baseColumns.find((x) => x.key == s.key)
          // also fields without a column, e.g. the latest orders without their date
          const fieldName: string | undefined =
            c?.fieldName ??
            entitySchema?.fields.find((f) => f.name.toLowerCase() == s.key.toLowerCase())?.name
          return fieldName ? { fieldName, descending: s.descending } : null
        })
        .filter((s): s is SortingField => !!s),
    [sorting, baseColumns, entitySchema],
  )
  const queryKey: string = JSON.stringify({
    uid: dataSource?.dataSourceUid,
    expression,
    sorting: clientSide ? null : sortingFields,
    paging: clientSide ? null : paging,
    search: usesBackendSearch ? trimmedSearch : null,
    reloadCounter,
    reloadKey: reloadKey === undefined ? null : String(reloadKey),
  })

  useEffect(() => {
    if (!dataSource) {
      setResult(null)
      setLoading(false)
      return
    }
    const id: number = ++requestId.current
    setLoading(true)
    setError(null)
    const pagingParams: PagingParams | undefined = clientSide ? undefined : toPaging(paging)
    const request: Promise<PaginatedList> = usesBackendSearch
      ? dataSource.getRecordsBySearchExpression!(
          trimmedSearch,
          pagingParams,
          clientSide ? undefined : sortingFields,
        )
      : dataSource.getRecords(expression, pagingParams, clientSide ? undefined : sortingFields)
    Promise.resolve(request)
      .then((r) => {
        if (id != requestId.current) return
        setResult({ page: r?.page ?? [], total: Number(r?.total ?? r?.page?.length ?? 0) })
        setLoading(false)
      })
      .catch((e) => {
        if (id != requestId.current) return
        console.error('Loading records failed', e)
        setError(e ?? 'Unknown error')
        setLoading(false)
      })
  }, [queryKey])

  const records: T[] = (result?.page ?? []) as T[]
  const total: number = result?.total ?? 0

  // the current page became empty (e.g. after deleting): go to the last page
  useEffect(() => {
    if (clientSide || loading || !result || records.length > 0 || paging.page <= 1 || total <= 0)
      return
    const last: number = Math.max(1, Math.ceil(total / paging.pageSize))
    if (last < paging.page) setPaging((p) => ({ ...p, page: last }))
  }, [result, loading])

  // ---------------------------------------------------------------- lookup labels of the page
  useEffect(() => {
    if (!dataSourceManager) return
    // the keys in the advanced filter need labels too (its chip), also when not on the page
    const filterKeys: { [field: string]: unknown[] } = {}
    const walk = (e: LogicalExpression | null | undefined) => {
      if (!e) return
      ;(e.predicates ?? []).forEach((p) => {
        let v: unknown
        try {
          v = JSON.parse(p.valueSerialized)
        } catch {
          v = p.valueSerialized
        }
        const key: string = (p.fieldName ?? '').toLocaleLowerCase()
        filterKeys[key] = [...(filterKeys[key] ?? []), ...(Array.isArray(v) ? v : [v])]
      })
      ;(e.subTree ?? []).forEach(walk)
    }
    advancedFilters.forEach(walk)
    if (records.length == 0 && Object.keys(filterKeys).length == 0) return
    let cancelled = false
    const lookupColumns = baseColumns.filter((c) => c.lookupEntityName)
    lookupColumns.forEach((c) => {
      const entityName: string = c.lookupEntityName!
      const known = lookupLabels[entityName] ?? {}
      const missing: unknown[] = []
      const add = (k: unknown) => {
        if (k === null || k === undefined || String(k) in known) return
        if (!missing.some((m) => String(m) == String(k))) missing.push(k)
      }
      records.forEach((r) => add(getValue(r as any, c.fieldName)))
      ;(filterKeys[c.fieldName.toLocaleLowerCase()] ?? []).forEach(add)
      if (missing.length == 0) return
      const ds: IDataSource | null = dataSourceManager.tryGetDataSource(entityName)
      if (!ds?.entitySchema) return
      const keyFields: string[] = EntitySchemaService.getPrimaryKeyProps(ds.entitySchema)
      if (keyFields.length != 1) return
      ds.getEntityRefs(buildIsInFilter(keyFields[0], missing as any[]), {
        pageNumber: 1,
        pageSize: missing.length,
      })
        .then((refs) => {
          if (cancelled) return
          setLookupLabels((prev) => {
            const labels = { ...(prev[entityName] ?? {}) }
            ;(refs?.page ?? []).forEach(
              (ref: any) => (labels[String(ref.key)] = String(ref.label ?? ref.key)),
            )
            // unresolvable keys are remembered too (not requested again)
            missing.forEach((k) => {
              if (!(String(k) in labels)) labels[String(k)] = String(k)
            })
            return { ...prev, [entityName]: labels }
          })
        })
        .catch((e) => console.warn('Loading lookup labels failed for', entityName, e))
    })
    return () => {
      cancelled = true
    }
  }, [records, baseColumns, dataSourceManager, advancedFilters])

  // ---------------------------------------------------------------- result
  const activeFilters: ActiveColumnFilter[] = useMemo(
    () =>
      Object.keys(filters)
        .map((key) => {
          const c = baseColumns.find((x) => x.key == key)
          if (!c) return null
          const value: ColumnFilterValue = filters[key]
          const format = (v: unknown): string => {
            if (c.lookupEntityName) return lookupLabel(c.lookupEntityName, v) ?? String(v)
            const choice = c.choices?.find((ch) => ch.value === v || String(ch.value) == String(v))
            if (choice) return choice.label
            return formatCellValue(v, c.type, { locale }) || String(v)
          }
          return {
            key,
            label: columnLabel(c),
            description: describeColumnFilter(value, format),
            value,
          }
        })
        .filter((x): x is ActiveColumnFilter => !!x),
    [filters, baseColumns, lookupLabel, locale],
  )

  const filterFields: FilterField[] = useMemo(() => filterFieldsOf(baseColumns), [baseColumns])
  const loadFieldOptions = useCallback(
    (field: FilterField, text: string): Promise<LookupOption[]> =>
      field.lookupEntityName
        ? loadLookupOptions(field.lookupEntityName)(text)
        : Promise.resolve([]),
    [loadLookupOptions],
  )
  const advancedFilterDescriptions: string[] = useMemo(
    () =>
      advancedFilters.map((e) =>
        describeExpression(e, filterFields, (v, field) => {
          if (field?.lookupEntityName) return lookupLabel(field.lookupEntityName, v) ?? String(v)
          const choice = field?.choices?.find((c) => c.value === v || String(c.value) == String(v))
          if (choice) return choice.label
          if (typeof v == 'string') return `'${v}'`
          return String(v)
        }),
      ),
    [advancedFilters, filterFields, lookupLabel],
  )

  const reload = useCallback(() => setReloadCounter((c) => c + 1), [])
  const getRowId = useCallback(
    (record: T, index: number): DataTableRowId => {
      if (!entitySchema) return index
      try {
        const key: any = EntitySchemaService.getPrimaryKey(entitySchema, record)
        if (key === undefined || key === null) return index
        return typeof key == 'object' ? JSON.stringify(key) : key
      } catch {
        return index
      }
    },
    [entitySchema],
  )

  const setSearch = useCallback((text: string) => {
    setSearchState(text)
    setPaging((p) => ({ ...p, page: 1 }))
  }, [])

  return {
    tableProps: {
      records,
      columns,
      getRowId,
      loading,
      error: error ? errorText(error) : undefined,
      sorting,
      onSortingChange: setSorting,
      paging,
      onPagingChange: setPaging,
      total: clientSide ? undefined : total,
      manualSorting: !clientSide,
    },
    columns,
    records,
    total,
    loading,
    error,
    reload,
    search,
    setSearch,
    filters,
    setFilter,
    clearFilters: () => {
      setFilters({})
      setAdvancedFiltersState([])
      setPaging((p) => ({ ...p, page: 1 }))
    },
    activeFilters,
    advancedFilters,
    setAdvancedFilters,
    addAdvancedFilter,
    updateAdvancedFilter,
    removeAdvancedFilter,
    advancedFilterDescriptions,
    filterFields,
    loadLookupOptions: loadFieldOptions,
    expression,
    usesBackendSearch,
    capabilities,
  }
}

function safeSchemaRoot(manager: IDataSourceManagerWidget | null | undefined): SchemaRoot | null {
  if (!manager) return null
  try {
    return manager.getSchemaRoot()
  } catch {
    return null
  }
}

/** number of records matching a filter: `count` of the data source, otherwise a minimal page */
export function countRecords(dataSource: IDataSource, filter?: LogicalExpression): Promise<number> {
  if (dataSource.count) return dataSource.count(filter)
  return dataSource
    .getRecords(filter, { pageNumber: 1, pageSize: 1 })
    .then((r) => Number(r?.total ?? 0))
}
