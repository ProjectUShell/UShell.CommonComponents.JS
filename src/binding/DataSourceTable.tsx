import React, { useEffect } from 'react'
import { IDataSource } from 'ushell-modulebase'
import DataTable, { DataTableProps } from '../controls/DataTable'
import SearchInput from '../controls/SearchInput'
import Button from '../controls/Button'
import { cx } from '../controls/controlStyles'
import {
  DataSourceTableState,
  UseDataSourceTableOptions,
  useDataSourceTable,
} from './useDataSourceTable'

export interface DataSourceTableProps<T = any>
  extends
    UseDataSourceTableOptions<T>,
    Omit<
      DataTableProps<T>,
      | 'records'
      | 'columns'
      | 'getRowId'
      | 'loading'
      | 'error'
      | 'sorting'
      | 'defaultSorting'
      | 'onSortingChange'
      | 'paging'
      | 'onPagingChange'
      | 'total'
      | 'manualSorting'
      | 'toolbar'
      | 'defaultPageSize'
    > {
  /** the data source (FUSE-fx repository, local store, ...); null shows an empty table */
  dataSource: IDataSource | null | undefined
  /** search field above the table (default true) */
  showSearch?: boolean
  /** placeholder of the search field */
  searchPlaceholder?: string
  /** called with the search text (also when uncontrolled) */
  onSearchChange?: (text: string) => void
  /** chips of the set column filters below the toolbar (default true) */
  showFilterChips?: boolean
  /** own content left of the search field (commands); a function gets the state (e.g. reload) */
  toolbar?: React.ReactNode | ((state: DataSourceTableState<T>) => React.ReactNode)
  /** gets the state once and on every change (e.g. to reload from outside) */
  onStateChange?: (state: DataSourceTableState<T>) => void
}

/**
 * A complete table for an `IDataSource` - a FUSE-fx repository in one line: columns from the entity
 * schema (types, labels, known values, lookups), server paging, sorting and counting, column filters
 * that become FUSE expressions, free text search, fixed filters, remembered user settings.
 * All DataTable props (selection, rowActions, onRowOpen, density, ...) can be passed.
 *
 * @example
 * const dataSource = dataStore.tryGetDataSource('Person')
 * <DataSourceTable aria-label='Persons' dataSource={dataSource} dataSourceManager={dataStore} />
 */
function DataSourceTable<T = any>(props: DataSourceTableProps<T>): React.ReactElement {
  const {
    dataSource,
    schemaRoot,
    dataSourceManager,
    layout,
    include,
    exclude,
    columns,
    filter,
    search,
    searchMode,
    defaultSorting,
    defaultPageSize,
    defaultFilters,
    clientSide,
    filterable,
    reloadKey,
    showSearch = true,
    searchPlaceholder = 'Search',
    onSearchChange,
    showFilterChips = true,
    toolbar,
    onStateChange,
    columnChooser = true,
    'aria-label': ariaLabel,
    ...tableProps
  } = props
  const state = useDataSourceTable<T>(dataSource, {
    schemaRoot,
    dataSourceManager,
    layout,
    include,
    exclude,
    columns,
    filter,
    search,
    searchMode,
    defaultSorting,
    defaultPageSize,
    defaultFilters,
    clientSide,
    filterable,
    reloadKey,
    locale: tableProps.locale,
  })
  useEffect(() => {
    onStateChange?.(state)
  })

  const ownToolbar: React.ReactNode = typeof toolbar == 'function' ? toolbar(state) : toolbar
  const hasToolbar: boolean =
    !!ownToolbar || showSearch || (showFilterChips && state.activeFilters.length > 0)
  const entityLabel: string =
    ariaLabel ?? dataSource?.entitySchema?.namePlural ?? dataSource?.entitySchema?.name ?? 'Records'

  const bar: React.ReactNode = hasToolbar ? (
    <div className='flex flex-col gap-1.5'>
      {(ownToolbar || showSearch) && (
        <div className='flex min-w-0 items-center gap-2'>
          <div className='min-w-0 flex-1'>{ownToolbar}</div>
          {showSearch && (
            <SearchInput
              aria-label={`Search ${entityLabel}`}
              placeholder={searchPlaceholder}
              value={state.search}
              onChange={(text: string) => {
                state.setSearch(text)
                onSearchChange?.(text)
              }}
              className='w-56 shrink-0'
            />
          )}
        </div>
      )}
      {showFilterChips && state.activeFilters.length > 0 && (
        <div
          className='flex flex-wrap items-center gap-1.5'
          aria-label='Active filters'
          role='group'
        >
          {state.activeFilters.map((f) => (
            <span
              key={f.key}
              className={cx(
                'inline-flex max-w-[20rem] items-center gap-1 rounded-full border border-border bg-primary-subtle py-0.5 pl-2.5 pr-1 text-xs text-primary-text',
              )}
            >
              <span className='truncate'>
                <span className='font-semibold'>{f.label}</span> {f.description}
              </span>
              <button
                type='button'
                aria-label={`Remove filter ${f.label}`}
                onClick={() => state.setFilter(f.key, null)}
                className='inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full hover:bg-hover'
              >
                <svg
                  viewBox='0 0 16 16'
                  className='h-3 w-3'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='2'
                  aria-hidden='true'
                >
                  <path d='M4 4l8 8M12 4l-8 8' strokeLinecap='round'></path>
                </svg>
              </button>
            </span>
          ))}
          {state.activeFilters.length > 1 && (
            <Button size='small' variant='subtle' onClick={state.clearFilters}>
              Clear all
            </Button>
          )}
        </div>
      )}
    </div>
  ) : undefined

  const filtered: boolean = state.activeFilters.length > 0 || !!state.search.trim()
  return (
    <DataTable<T>
      aria-label={entityLabel}
      columnChooser={columnChooser}
      emptyTitle={filtered ? 'No records match the filter' : 'No records'}
      {...tableProps}
      {...state.tableProps}
      toolbar={bar}
    />
  )
}

export default DataSourceTable
