import React, { useEffect, useMemo, useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource } from 'ushell-modulebase'
import DataTable, { DataTableProps } from '../controls/DataTable'
import SearchInput from '../controls/SearchInput'
import Button from '../controls/Button'
import Popover from '../controls/Popover'
import FilterBuilder from './FilterBuilder'
import MassEditDialog, { MassEditResult } from './MassEditDialog'
import { showToast } from '../controls/Toast'
import SavedFilters from './SavedFilters'
import { columnFiltersToExpression } from './columnFilters'
import { cx } from '../controls/controlStyles'
import { DataTableRowId } from '../controls/dataTableModel'
import { flatTree } from './flatTree'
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
  /**
   * a "Filter" button that adds filters built with a FilterBuilder (AND / OR groups); each filter is a
   * chip (click: edit, x: remove), all are combined with AND (default false)
   */
  advancedFilter?: boolean
  /** the menu of the filters the user saved for the entity (default false) */
  savedFilters?: boolean
  /**
   * shows the records of a page as tree: `isParent(child, parent)` (e.g. `c.ParentId == p.Id`);
   * records without parent on the page are roots, parents start expanded
   */
  isParent?: (child: T, parent: T) => boolean
  /** with `isParent`: false shows the flat list (default true) */
  showTree?: boolean
  /**
   * "Edit selected": sets the same values in the selected records (fields with the setability flag
   * "batch update"); uses the mass update of the backend when it reports `supportsMassupdate`, otherwise
   * it saves the records one by one. Needs a selection (selectionMode 'multiple'). Default false
   */
  massEdit?: boolean
  /** only these fields can be changed by "Edit selected" */
  massEditFields?: string[]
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
    defaultAdvancedFilters,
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
    isParent,
    showTree = true,
    massEdit = false,
    massEditFields,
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
    defaultAdvancedFilters,
    clientSide,
    filterable,
    reloadKey,
    locale: tableProps.locale,
  })
  useEffect(() => {
    onStateChange?.(state)
  })

  // an advanced filter is edited as a draft and applied with "Apply";
  // editing: index of the edited filter, null: a new one
  // the selected records (for "Edit selected"); the table keeps its own selection state
  const [selectedRecords, setSelectedRecords] = useState<T[]>([])
  const [massEditOpen, setMassEditOpen] = useState(false)
  const onSelectionChange = (ids: DataTableRowId[], records: T[]) => {
    setSelectedRecords(records)
    tableProps.onSelectionChange?.(ids, records)
  }

  const [filterOpen, setFilterOpen] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)
  const [draft, setDraft] = useState<{ expression: LogicalExpression | null; incomplete: number }>({
    expression: null,
    incomplete: 0,
  })
  const openFilter = (open: boolean, index: number | null = null) => {
    if (open) {
      setEditing(index)
      setDraft({
        expression: index == null ? null : (state.advancedFilters[index] ?? null),
        incomplete: 0,
      })
    }
    setFilterOpen(open)
  }
  const applyDraft = () => {
    if (editing == null) {
      if (draft.expression) state.addAdvancedFilter(draft.expression)
    } else state.updateAdvancedFilter(editing, draft.expression)
  }
  const entityName: string = dataSource?.entitySchema?.name ?? ''
  // what "Save" stores: the advanced filters and the column filters (as one expression)
  const columnExpression: LogicalExpression | null = columnFilterExpression(state)
  const savable: LogicalExpression[] = [
    ...state.advancedFilters,
    ...(columnExpression ? [columnExpression] : []),
  ]
  const advancedCount: number = state.advancedFilters.length

  const ownToolbar: React.ReactNode = typeof toolbar == 'function' ? toolbar(state) : toolbar
  const chipCount: number = state.activeFilters.length + advancedCount
  const showTools: boolean = advancedFilter || (savedFilters && !!entityName) || massEdit
  const hasToolbar: boolean =
    !!ownToolbar || showSearch || showTools || (showFilterChips && chipCount > 0)
  const entityLabel: string =
    ariaLabel ?? dataSource?.entitySchema?.namePlural ?? dataSource?.entitySchema?.name ?? 'Records'

  const bar: React.ReactNode = hasToolbar ? (
    <div className='flex flex-col gap-1.5'>
      {(ownToolbar || showSearch || showTools) && (
        <div className='flex min-w-0 flex-wrap items-center gap-2'>
          {/* narrow tables: the own commands keep their width, filter and search wrap below */}
          <div className='min-w-fit flex-1'>{ownToolbar}</div>
          {massEdit && dataSource && (
            <Button
              size='small'
              variant='secondary'
              disabled={selectedRecords.length == 0}
              onClick={() => setMassEditOpen(true)}
            >
              Edit selected{selectedRecords.length > 0 ? ` (${selectedRecords.length})` : ''}
            </Button>
          )}
          {advancedFilter && (
            <Popover
              open={filterOpen}
              onOpenChange={openFilter}
              placement='bottom-end'
              role='dialog'
              content={(close) => (
                <div className='flex max-h-[70vh] w-[44rem] max-w-[calc(100vw-2rem)] flex-col gap-2 overflow-auto p-3'>
                  <div className='text-sm font-semibold'>
                    {editing == null ? 'New filter for' : 'Edit filter of'} {entityLabel}
                  </div>
                  <FilterBuilder
                    key={editing ?? 'new'}
                    aria-label={`Filter ${entityLabel}`}
                    fields={state.filterFields}
                    defaultValue={draft.expression}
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
                    {editing != null && (
                      <Button
                        size='small'
                        variant='subtle'
                        onClick={() => {
                          state.removeAdvancedFilter(editing)
                          close()
                        }}
                      >
                        Remove
                      </Button>
                    )}
                    <Button size='small' variant='secondary' onClick={close}>
                      Cancel
                    </Button>
                    <Button
                      size='small'
                      variant='primary'
                      disabled={editing == null && !draft.expression}
                      onClick={() => {
                        applyDraft()
                        close()
                      }}
                    >
                      {editing == null ? 'Add' : 'Apply'}
                    </Button>
                  </div>
                </div>
              )}
            >
              <Button
                size='small'
                variant={advancedCount > 0 ? 'primary' : 'secondary'}
                icon={<FunnelIcon />}
                aria-haspopup='dialog'
                aria-label={advancedCount > 0 ? `Add filter (${advancedCount} set)` : 'Add filter'}
                onClick={() => setEditing(null)}
              >
                Filter{advancedCount > 0 ? ` (${advancedCount})` : ''}
              </Button>
            </Popover>
          )}
          {savedFilters && entityName && (
            <SavedFilters
              entityName={entityName}
              current={savable}
              onApply={(expressions) => {
                // a saved filter replaces the current ones (it contains the column filters as well)
                state.clearFilters()
                state.setAdvancedFilters(expressions)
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
          {state.advancedFilters.map((_, i) => {
            const description: string = state.advancedFilterDescriptions[i] ?? ''
            const name: string = advancedCount > 1 ? `Filter ${i + 1}` : 'Filter'
            return (
              <span
                key={i}
                className='inline-flex max-w-[32rem] items-center gap-1 rounded-full border border-border bg-primary-subtle py-0.5 pl-2.5 pr-1 text-xs text-primary-text'
              >
                <button
                  type='button'
                  className='truncate text-left'
                  title={description}
                  aria-label={advancedFilter ? `Edit ${name}: ${description}` : undefined}
                  disabled={!advancedFilter}
                  onClick={() => openFilter(true, i)}
                >
                  <span className='font-semibold'>{name}</span> {description}
                </button>
                <button
                  type='button'
                  aria-label={`Remove ${name}`}
                  onClick={() => state.removeAdvancedFilter(i)}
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
            )
          })}
          {chipCount > 1 && (
            <Button size='small' variant='subtle' onClick={state.clearFilters}>
              Clear all
            </Button>
          )}
        </div>
      )}
    </div>
  ) : undefined

  // tree of the page: parents start expanded, collapsed ones are remembered
  const pageRecords: T[] = state.tableProps.records
  const tree = useMemo(
    () => (isParent && showTree ? flatTree<T>(pageRecords, isParent) : null),
    [pageRecords, isParent, showTree],
  )
  const [collapsed, setCollapsed] = useState<DataTableRowId[]>([])
  const parentIds: DataTableRowId[] = tree
    ? tree.parents.map((p) => state.tableProps.getRowId!(p, pageRecords.indexOf(p)))
    : []

  const filtered: boolean = chipCount > 0 || !!state.search.trim()
  return (
    <DataTable<T>
      aria-label={entityLabel}
      columnChooser={columnChooser}
      emptyTitle={filtered ? 'No records match the filter' : 'No records'}
      {...tableProps}
      {...state.tableProps}
      {...(tree
        ? {
            records: tree.roots,
            getChildren: tree.getChildren,
            expandedIds: parentIds.filter((id) => !collapsed.includes(id)),
            onExpandedChange: (ids: DataTableRowId[]) =>
              setCollapsed(parentIds.filter((id) => !ids.includes(id))),
          }
        : {})}
      onSelectionChange={onSelectionChange}
      toolbar={
        <>
          {bar}
          {massEdit && dataSource && (
            <MassEditDialog
              open={massEditOpen}
              onClose={() => setMassEditOpen(false)}
              dataSource={dataSource}
              records={selectedRecords}
              dataSourceManager={dataSourceManager}
              schemaRoot={schemaRoot}
              layout={layout}
              fields={massEditFields}
              capabilities={state.capabilities}
              filter={state.expression ?? null}
              total={state.total}
              entityLabel={entityLabel}
              entityLabelSingular={dataSource.entitySchema?.name}
              onDone={(r: MassEditResult) => {
                showToast({
                  level: r.failed > 0 ? 'warning' : 'success',
                  title: `${r.updated} record${r.updated == 1 ? '' : 's'} changed`,
                  message: r.failed > 0 ? `${r.failed} could not be changed.` : '',
                })
                state.reload()
              }}
            />
          )}
        </>
      }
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
