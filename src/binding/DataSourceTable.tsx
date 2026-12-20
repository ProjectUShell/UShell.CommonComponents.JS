import React, { useEffect, useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource } from 'ushell-modulebase'
import DataTable, { DataTableProps } from '../controls/DataTable'
import SearchInput from '../controls/SearchInput'
import Button from '../controls/Button'
import Popover from '../controls/Popover'
import FilterBuilder from './FilterBuilder'
import SavedFilters from './SavedFilters'
import { columnFiltersToExpression, combineExpressions } from './columnFilters'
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
  /** a "Filter" button that opens a FilterBuilder (AND / OR groups) - combined with AND (default false) */
  advancedFilter?: boolean
  /** the menu of the filters the user saved for the entity (default false) */
  savedFilters?: boolean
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
    defaultAdvancedFilter,
    clientSide,
    filterable,
    reloadKey,
    advancedFilter = false,
    savedFilters = false,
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
    defaultAdvancedFilter,
    clientSide,
    filterable,
    reloadKey,
    locale: tableProps.locale,
  })
  useEffect(() => {
    onStateChange?.(state)
  })

  // the advanced filter is edited as a draft and applied with "Apply"
  const [filterOpen, setFilterOpen] = useState(false)
  const [draft, setDraft] = useState<{ expression: LogicalExpression | null; incomplete: number }>({
    expression: null,
    incomplete: 0,
  })
  const openFilter = (open: boolean) => {
    if (open) setDraft({ expression: state.advancedFilter, incomplete: 0 })
    setFilterOpen(open)
  }
  const entityName: string = dataSource?.entitySchema?.name ?? ''
  // what "Save" stores: the advanced filter and the column filters (as expression)
  const savable: LogicalExpression | null =
    combineExpressions([state.advancedFilter, columnFilterExpression(state)]) ?? null

  const ownToolbar: React.ReactNode = typeof toolbar == 'function' ? toolbar(state) : toolbar
  const chipCount: number = state.activeFilters.length + (state.advancedFilter ? 1 : 0)
  const showTools: boolean = advancedFilter || (savedFilters && !!entityName)
  const hasToolbar: boolean =
    !!ownToolbar || showSearch || showTools || (showFilterChips && chipCount > 0)
  const entityLabel: string =
    ariaLabel ?? dataSource?.entitySchema?.namePlural ?? dataSource?.entitySchema?.name ?? 'Records'

  const bar: React.ReactNode = hasToolbar ? (
    <div className='flex flex-col gap-1.5'>
      {(ownToolbar || showSearch || showTools) && (
        <div className='flex min-w-0 items-center gap-2'>
          <div className='min-w-0 flex-1'>{ownToolbar}</div>
          {advancedFilter && (
            <Popover
              open={filterOpen}
              onOpenChange={openFilter}
              placement='bottom-end'
              role='dialog'
              content={(close) => (
                <div className='flex max-h-[70vh] w-[44rem] max-w-[calc(100vw-2rem)] flex-col gap-2 overflow-auto p-3'>
                  <div className='text-sm font-semibold'>Filter {entityLabel}</div>
                  <FilterBuilder
                    aria-label={`Filter ${entityLabel}`}
                    fields={state.filterFields}
                    defaultValue={state.advancedFilter}
                    loadLookupOptions={state.loadLookupOptions}
                    onChange={(expression, info) =>
                      setDraft({ expression, incomplete: info.incomplete })
                    }
                    locale={tableProps.locale}
                  />
                  <div className='flex items-center justify-end gap-2 border-t border-border pt-2'>
                    {draft.incomplete > 0 && (
                      <span className='mr-auto text-xs text-fg-muted'>
                        {draft.incomplete} incomplete condition{draft.incomplete == 1 ? '' : 's'}{' '}
                        will be ignored
                      </span>
                    )}
                    <Button
                      size='small'
                      variant='subtle'
                      onClick={() => {
                        state.setAdvancedFilter(null)
                        close()
                      }}
                    >
                      Clear
                    </Button>
                    <Button size='small' variant='secondary' onClick={close}>
                      Cancel
                    </Button>
                    <Button
                      size='small'
                      variant='primary'
                      onClick={() => {
                        state.setAdvancedFilter(draft.expression)
                        close()
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                </div>
              )}
            >
              <Button
                size='small'
                variant={state.advancedFilter ? 'primary' : 'secondary'}
                icon={<FunnelIcon />}
                aria-haspopup='dialog'
              >
                Filter{state.advancedFilter ? ' (on)' : ''}
              </Button>
            </Popover>
          )}
          {savedFilters && entityName && (
            <SavedFilters
              entityName={entityName}
              current={savable}
              onApply={(expression) => {
                // a saved filter replaces the current one (it contains the column filters as well)
                state.clearFilters()
                state.setAdvancedFilter(expression)
              }}
            />
          )}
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
      {showFilterChips && chipCount > 0 && (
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
          {state.advancedFilter && (
            <span className='inline-flex max-w-[32rem] items-center gap-1 rounded-full border border-border bg-primary-subtle py-0.5 pl-2.5 pr-1 text-xs text-primary-text'>
              <button
                type='button'
                className='truncate text-left'
                title={state.advancedFilterDescription}
                onClick={() => advancedFilter && openFilter(true)}
              >
                <span className='font-semibold'>Filter</span> {state.advancedFilterDescription}
              </button>
              <button
                type='button'
                aria-label='Remove filter'
                onClick={() => state.setAdvancedFilter(null)}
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
          )}
          {chipCount > 1 && (
            <Button size='small' variant='subtle' onClick={state.clearFilters}>
              Clear all
            </Button>
          )}
        </div>
      )}
    </div>
  ) : undefined

  const filtered: boolean = chipCount > 0 || !!state.search.trim()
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

const FunnelIcon = () => (
  <svg
    viewBox='0 0 16 16'
    className='h-3.5 w-3.5'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.5'
    aria-hidden='true'
  >
    <path d='M2.5 3h11l-4.25 5v4.5l-2.5 1V8z' strokeLinejoin='round' />
  </svg>
)

/** the column filters of the state as one expression (without fixed filter, advanced filter and search) */
function columnFilterExpression(state: DataSourceTableState<any>): LogicalExpression | null {
  return columnFiltersToExpression(state.filters, state.columns) ?? null
}

export default DataSourceTable
