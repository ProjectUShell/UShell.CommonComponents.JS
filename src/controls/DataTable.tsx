import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cx } from './controlStyles'
import Checkbox from './Checkbox'
import IconButton from './IconButton'
import Button from './Button'
import MenuButton, { MenuItem } from './MenuButton'
import Popover from './Popover'
import Pagination from './Pagination'
import { EmptyState, Skeleton } from './LayoutBits'
import { loadJson, saveJson } from '../_Utilities/SafeStorage'
import {
  DataTableCellContext,
  DataTableColumn,
  DataTablePaging,
  DataTableRow,
  DataTableRowId,
  DataTableSettings,
  DataTableSort,
  arrangeColumns,
  columnText,
  defaultAlign,
  defaultRowId,
  flattenRows,
  formatCellValue,
  getColumnValue,
  moveColumn,
  nextSorting,
  pageRecords,
  sortRecords,
} from './dataTableModel'

export type DataTableSelectionMode = 'none' | 'single' | 'multiple'
export type DataTableDensity = 'compact' | 'normal' | 'comfortable'

export interface DataTableProps<T = any> {
  /** the records (of the current page with server paging, see `total`) */
  records: T[]
  columns: DataTableColumn<T>[]
  /** id of a record (default: `id`, `Id`, `key` or `uid`, otherwise the index) */
  getRowId?: (record: T, index: number) => DataTableRowId
  /** accessible name of the table */
  'aria-label'?: string

  // ---------------------------------------------------------------- state
  /** shows skeleton rows (no records yet) or a progress line (reloading) */
  loading?: boolean
  /** shows an error instead of the rows */
  error?: React.ReactNode
  /** own content when there are no records (replaces the default empty state) */
  empty?: React.ReactNode
  /** title of the default empty state (default 'No records') */
  emptyTitle?: string

  // ---------------------------------------------------------------- sorting
  /** controlled sorting (several entries: sorted by several columns) */
  sorting?: DataTableSort[]
  defaultSorting?: DataTableSort[]
  onSortingChange?: (sorting: DataTableSort[]) => void
  /** the records come sorted already (server sorting): the table only shows the state */
  manualSorting?: boolean
  /** Shift+click adds columns to the sorting (default true) */
  multiSort?: boolean
  /** default true; columns can switch it off with `sortable: false` */
  sortable?: boolean

  // ---------------------------------------------------------------- paging
  /** shows pages (default true); false shows all records */
  pagination?: boolean
  /** controlled page and page size */
  paging?: DataTablePaging
  defaultPageSize?: number
  onPagingChange?: (paging: DataTablePaging) => void
  /** number of all records: switches to server paging (`records` is the current page only) */
  total?: number
  /** page size choice (default [10, 20, 50, 100]) */
  pageSizeOptions?: number[]

  // ---------------------------------------------------------------- selection and rows
  selectionMode?: DataTableSelectionMode
  /** controlled selection */
  selectedIds?: DataTableRowId[]
  defaultSelectedIds?: DataTableRowId[]
  onSelectionChange?: (ids: DataTableRowId[], records: T[]) => void
  /**
   * 'checkbox' (default): a checkbox column for multiple selection. 'row': no checkboxes - a click selects
   * the row, Shift / Ctrl extend the selection like a file explorer, ↑ ↓ select the next row.
   */
  selectionStyle?: 'checkbox' | 'row'
  /** highlights the "current" row (e.g. the record shown in a detail panel) */
  activeId?: DataTableRowId | null
  /** 'subtle' (default) or 'strong': the current row inverted, selected rows (not current) subtle */
  activeStyle?: 'subtle' | 'strong'
  onRowClick?: (record: T, event: React.MouseEvent) => void
  /** double click or Enter */
  onRowOpen?: (record: T) => void
  /** menu at the end of each row */
  rowActions?: (record: T) => MenuItem[]
  rowClassName?: (record: T) => string | undefined

  // ---------------------------------------------------------------- expanding and trees
  /** detail content below a row (expanded with the chevron) */
  renderExpanded?: (record: T) => React.ReactNode
  /** rows without details get no chevron (default: all rows) */
  isExpandable?: (record: T) => boolean
  /** child records: shows a tree (paging applies to the roots) */
  getChildren?: (record: T) => T[] | null | undefined
  expandedIds?: DataTableRowId[]
  defaultExpandedIds?: DataTableRowId[]
  onExpandedChange?: (ids: DataTableRowId[]) => void

  // ---------------------------------------------------------------- look
  /** row height (default 'normal', follows the density of the look) */
  density?: DataTableDensity
  striped?: boolean
  /** lines between the columns */
  gridLines?: boolean
  /** frame around the table (default true) */
  bordered?: boolean
  /** header stays visible while scrolling (default true; needs `maxHeight` or a height) */
  stickyHeader?: boolean
  /** scrolls vertically above this height */
  maxHeight?: number | string
  /** cell texts wrap instead of being cut off */
  wrap?: boolean
  /** button in the header to show, hide and reorder columns */
  columnChooser?: boolean
  /** remembers widths, order, hidden columns, sorting and page size under this key */
  storageKey?: string
  /** content above the table (e.g. a Toolbar) */
  toolbar?: React.ReactNode
  /** locale of numbers and dates (default: the browser) */
  locale?: string
  className?: string
}

const SELECT_WIDTH = 40
const ACTIONS_WIDTH = 44
const DEFAULT_MIN_WIDTH = 64
const PINNED_DEFAULT_WIDTH = 160

function densityClassNames(density: DataTableDensity): {
  cell: string
  height: string
  text: string
} {
  switch (density) {
    case 'compact':
      return {
        cell: 'px-2 py-0.5',
        height: 'h-[calc(var(--us-control-height)-0.5rem)]',
        text: 'text-xs',
      }
    case 'comfortable':
      return {
        cell: 'px-3 py-2.5',
        height: 'h-[calc(var(--us-control-height)+0.75rem)]',
        text: 'text-control',
      }
    default:
      return { cell: 'px-3 py-1.5', height: 'h-control', text: 'text-control' }
  }
}

const sortIcon = (descending: boolean) => (
  <svg
    viewBox='0 0 16 16'
    className='h-3.5 w-3.5 shrink-0'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.75'
    aria-hidden='true'
  >
    {descending ? (
      <path d='M8 3v10M4 9l4 4 4-4' strokeLinecap='round' strokeLinejoin='round'></path>
    ) : (
      <path d='M8 13V3M4 7l4-4 4 4' strokeLinecap='round' strokeLinejoin='round'></path>
    )}
  </svg>
)

const chevronRight = (open: boolean) => (
  <svg
    viewBox='0 0 16 16'
    className={cx('h-3.5 w-3.5 transition-transform', open && 'rotate-90')}
    fill='none'
    stroke='currentColor'
    strokeWidth='1.75'
    aria-hidden='true'
  >
    <path d='M6 4l4 4-4 4' strokeLinecap='round' strokeLinejoin='round'></path>
  </svg>
)

const funnelIcon = (
  <svg
    viewBox='0 0 16 16'
    className='h-3.5 w-3.5'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.5'
    aria-hidden='true'
  >
    <path d='M2.5 3h11l-4.25 5v4.5l-2.5 1V8z' strokeLinejoin='round'></path>
  </svg>
)

const dotsIcon = (
  <svg viewBox='0 0 16 16' className='h-4 w-4' fill='currentColor' aria-hidden='true'>
    <circle cx='3.5' cy='8' r='1.25'></circle>
    <circle cx='8' cy='8' r='1.25'></circle>
    <circle cx='12.5' cy='8' r='1.25'></circle>
  </svg>
)

const columnsIcon = (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.5'
    aria-hidden='true'
  >
    <rect x='2' y='2.5' width='12' height='11' rx='1.5'></rect>
    <path d='M6 2.5v11M10 2.5v11'></path>
  </svg>
)

const checkIcon = (
  <svg
    viewBox='0 0 16 16'
    className='mx-auto h-4 w-4'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    aria-hidden='true'
  >
    <path d='M3.5 8.5l3 3 6-7' strokeLinecap='round' strokeLinejoin='round'></path>
  </svg>
)

/** the default content of a cell: formatted according to the column type */
function DefaultCell(props: { column: DataTableColumn; value: unknown; formatted: string }) {
  const { column, value, formatted } = props
  if (column.type == 'boolean') {
    if (value === true || value === 'true')
      return (
        <>
          {checkIcon}
          <span className='sr-only'>{formatted}</span>
        </>
      )
    return <span className='sr-only'>{formatted}</span>
  }
  if (column.type == 'guid')
    return <span className='font-mono text-xs text-fg-muted'>{formatted}</span>
  return <>{formatted}</>
}

/**
 * Table for records: sorting (also by several columns), paging (client or server), selection,
 * row actions, expandable rows and trees, resizable / reorderable / hideable columns, pinned
 * columns, sticky header and full keyboard access (WAI-ARIA grid). It knows nothing about data
 * sources: bind one with `DataSourceTable` / `useDataSourceTable`.
 *
 * @example
 * <DataTable
 *   aria-label='Contracts'
 *   records={contracts}
 *   columns={[
 *     { key: 'number', header: 'No.', width: 120, pinned: true },
 *     { key: 'customer.name', header: 'Customer' },
 *     { key: 'amount', header: 'Amount', type: 'currency' },
 *     { key: 'signedAt', header: 'Signed', type: 'date' },
 *   ]}
 *   selectionMode='multiple'
 *   onRowOpen={openContract}
 * />
 */
function DataTable<T = any>(props: DataTableProps<T>): React.ReactElement {
  const {
    records,
    columns,
    getRowId = defaultRowId,
    'aria-label': ariaLabel,
    loading = false,
    error,
    empty,
    emptyTitle = 'No records',
    sorting: sortingProp,
    defaultSorting,
    onSortingChange,
    manualSorting = false,
    multiSort = true,
    sortable = true,
    pagination = true,
    paging: pagingProp,
    defaultPageSize = 20,
    onPagingChange,
    total: totalProp,
    pageSizeOptions = [10, 20, 50, 100],
    selectionMode = 'none',
    selectedIds: selectedIdsProp,
    defaultSelectedIds,
    onSelectionChange,
    selectionStyle = 'checkbox',
    activeId,
    activeStyle = 'subtle',
    onRowClick,
    onRowOpen,
    rowActions,
    rowClassName,
    renderExpanded,
    isExpandable,
    getChildren,
    expandedIds: expandedIdsProp,
    defaultExpandedIds,
    onExpandedChange,
    density = 'normal',
    striped = false,
    gridLines = false,
    bordered = true,
    stickyHeader = true,
    maxHeight,
    wrap = false,
    columnChooser = false,
    storageKey,
    toolbar,
    locale,
    className,
  } = props

  // ---------------------------------------------------------------- remembered settings
  const [settings] = useState<DataTableSettings>(() =>
    storageKey ? loadJson<DataTableSettings>(storageKey, {}) : {},
  )
  const [widths, setWidths] = useState<{ [key: string]: number }>(() => settings.widths ?? {})
  const [order, setOrder] = useState<string[] | undefined>(() => settings.order)
  const [hidden, setHidden] = useState<string[]>(
    () => settings.hidden ?? columns.filter((c) => c.defaultHidden).map((c) => c.key),
  )

  // ---------------------------------------------------------------- sorting
  const [sortingState, setSortingState] = useState<DataTableSort[]>(
    () => defaultSorting ?? settings.sorting ?? [],
  )
  const sorting: DataTableSort[] = sortingProp ?? sortingState
  const changeSorting = (next: DataTableSort[]) => {
    if (sortingProp === undefined) setSortingState(next)
    onSortingChange?.(next)
    // a new order starts on the first page
    if (pagination) changePaging({ page: 1, pageSize: paging.pageSize })
  }

  // ---------------------------------------------------------------- paging
  const [pagingState, setPagingState] = useState<DataTablePaging>(() => ({
    page: 1,
    pageSize: settings.pageSize ?? defaultPageSize,
  }))
  const paging: DataTablePaging = pagingProp ?? pagingState
  const changePaging = (next: DataTablePaging) => {
    if (pagingProp === undefined) setPagingState(next)
    if (next.page != paging.page || next.pageSize != paging.pageSize) onPagingChange?.(next)
  }

  // ---------------------------------------------------------------- selection
  const [selectedState, setSelectedState] = useState<DataTableRowId[]>(
    () => defaultSelectedIds ?? [],
  )
  const selectedIds: DataTableRowId[] = selectedIdsProp ?? selectedState
  const selectedSet: Set<DataTableRowId> = useMemo(() => new Set(selectedIds), [selectedIds])
  /** records seen so far by id: the selection can span pages */
  const knownRecords = useRef<Map<DataTableRowId, T>>(new Map())
  const anchorRef = useRef<DataTableRowId | null>(null)
  const changeSelection = (ids: DataTableRowId[]) => {
    if (selectedIdsProp === undefined) setSelectedState(ids)
    onSelectionChange?.(
      ids,
      ids.map((id) => knownRecords.current.get(id)).filter((r) => r !== undefined) as T[],
    )
  }

  // ---------------------------------------------------------------- expanding
  const [expandedState, setExpandedState] = useState<DataTableRowId[]>(
    () => defaultExpandedIds ?? [],
  )
  const expandedIds: DataTableRowId[] = expandedIdsProp ?? expandedState
  const expandedSet: Set<DataTableRowId> = useMemo(() => new Set(expandedIds), [expandedIds])
  const toggleExpanded = (id: DataTableRowId) => {
    const next: DataTableRowId[] = expandedSet.has(id)
      ? expandedIds.filter((x) => x !== id)
      : [...expandedIds, id]
    if (expandedIdsProp === undefined) setExpandedState(next)
    onExpandedChange?.(next)
  }

  // ---------------------------------------------------------------- persist settings
  useEffect(() => {
    if (!storageKey) return
    const value: DataTableSettings = { widths, order, hidden, pageSize: paging.pageSize }
    if (sortingProp === undefined) value.sorting = sortingState
    saveJson(storageKey, value)
  }, [storageKey, widths, order, hidden, paging.pageSize, sortingState, sortingProp])

  // ---------------------------------------------------------------- rows
  const visibleColumns: DataTableColumn<T>[] = useMemo(
    () => arrangeColumns(columns, order, new Set(hidden)),
    [columns, order, hidden],
  )
  const sortFn = useCallback(
    (list: T[]) => (manualSorting ? list : sortRecords(list, sorting, columns, locale)),
    [manualSorting, sorting, columns, locale],
  )
  const sortedRoots: T[] = useMemo(() => sortFn(records), [records, sortFn])
  const serverPaging: boolean = totalProp !== undefined
  const total: number = serverPaging ? totalProp! : sortedRoots.length
  const lastPage: number = Math.max(1, Math.ceil(total / Math.max(1, paging.pageSize)))
  const currentPage: number = serverPaging ? paging.page : Math.min(paging.page, lastPage)
  const pageRoots: T[] = useMemo(
    () =>
      pagination && !serverPaging
        ? pageRecords(sortedRoots, { page: currentPage, pageSize: paging.pageSize })
        : sortedRoots,
    [pagination, serverPaging, sortedRoots, currentPage, paging.pageSize],
  )
  const rows: DataTableRow<T>[] = useMemo(
    () =>
      flattenRows(pageRoots, getRowId, getChildren, expandedSet, getChildren ? sortFn : undefined),
    [pageRoots, getRowId, getChildren, expandedSet, sortFn],
  )
  rows.forEach((r) => knownRecords.current.set(r.id, r.record))

  // ---------------------------------------------------------------- layout of the columns
  const hasSelect: boolean = selectionMode == 'multiple' && selectionStyle != 'row'
  const selectByRow: boolean = selectionStyle == 'row' && selectionMode != 'none'
  const hasActions: boolean = !!rowActions || columnChooser
  const isTree: boolean = !!getChildren
  const hasExpander: boolean = isTree || !!renderExpanded
  const colCount: number = (hasSelect ? 1 : 0) + visibleColumns.length + (hasActions ? 1 : 0)
  const firstDataCol: number = hasSelect ? 1 : 0
  const d = densityClassNames(density)

  const widthOf = (c: DataTableColumn<T>): number | undefined =>
    widths[c.key] ?? c.width ?? (c.pinned ? PINNED_DEFAULT_WIDTH : undefined)
  const minTableWidth: number =
    (hasSelect ? SELECT_WIDTH : 0) +
    (hasActions ? ACTIONS_WIDTH : 0) +
    visibleColumns.reduce((sum, c) => sum + (widthOf(c) ?? c.minWidth ?? 96), 0)
  const pinnedLeft: { [key: string]: number } = {}
  {
    let left: number = hasSelect ? SELECT_WIDTH : 0
    for (const c of visibleColumns) {
      if (!c.pinned) break
      pinnedLeft[c.key] = left
      left += widthOf(c) ?? PINNED_DEFAULT_WIDTH
    }
  }
  const anyPinned: boolean = Object.keys(pinnedLeft).length > 0

  // ---------------------------------------------------------------- keyboard focus (roving)
  const tableRef = useRef<HTMLTableElement>(null)
  const [focus, setFocus] = useState<{ r: number; c: number }>({ r: 0, c: firstDataCol })
  const maxRow: number = rows.length - 1
  const focusR: number = Math.min(focus.r, maxRow)
  const focusC: number = Math.min(focus.c, colCount - 1)
  const focusAt = (r: number, c: number) => {
    const row: number = Math.max(-1, Math.min(maxRow, r))
    const col: number = Math.max(0, Math.min(colCount - 1, c))
    setFocus({ r: row, c: col })
    const el: HTMLElement | null | undefined = tableRef.current?.querySelector(
      `[data-cell="${row}:${col}"]`,
    )
    el?.focus()
  }
  const cellProps = (r: number, c: number) => ({
    'data-cell': `${r}:${c}`,
    tabIndex: r == focusR && c == focusC ? 0 : -1,
    onFocus: (e: React.FocusEvent) => {
      if (e.target == e.currentTarget && (focus.r != r || focus.c != c)) setFocus({ r, c })
    },
  })

  // ---------------------------------------------------------------- selection by row
  const selectRow = (
    row: DataTableRow<T>,
    e: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean },
  ) => {
    if (selectionMode == 'none') return
    if (selectionMode == 'single') {
      changeSelection([row.id])
      return
    }
    if (e.shiftKey && anchorRef.current !== null) {
      const ids: DataTableRowId[] = rows.map((x) => x.id)
      const a: number = ids.indexOf(anchorRef.current)
      const b: number = ids.indexOf(row.id)
      if (a >= 0 && b >= 0) {
        const range: DataTableRowId[] = ids.slice(Math.min(a, b), Math.max(a, b) + 1)
        changeSelection(
          Array.from(new Set([...(e.ctrlKey || e.metaKey ? selectedIds : []), ...range])),
        )
        return
      }
    }
    anchorRef.current = row.id
    if (e.ctrlKey || e.metaKey) toggleSelected(row.id)
    else changeSelection([row.id])
  }
  const toggleSelected = (id: DataTableRowId) => {
    anchorRef.current = id
    if (selectionMode == 'single') {
      changeSelection(selectedSet.has(id) ? [] : [id])
      return
    }
    changeSelection(
      selectedSet.has(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id],
    )
  }
  const pageIds: DataTableRowId[] = rows.map((r) => r.id)
  const selectedOnPage: number = pageIds.filter((id) => selectedSet.has(id)).length
  const toggleAllOnPage = () => {
    if (selectedOnPage == pageIds.length && pageIds.length > 0)
      changeSelection(selectedIds.filter((id) => !pageIds.includes(id)))
    else changeSelection(Array.from(new Set([...selectedIds, ...pageIds])))
  }

  // ---------------------------------------------------------------- columns: resize and move
  const resizeColumn = (key: string, width: number) => {
    const column: DataTableColumn<T> | undefined = columns.find((c) => c.key == key)
    const min: number = column?.minWidth ?? DEFAULT_MIN_WIDTH
    const max: number = column?.maxWidth ?? 2000
    setWidths((w) => ({ ...w, [key]: Math.round(Math.max(min, Math.min(max, width))) }))
  }
  const resetWidth = (key: string) =>
    setWidths((w) => {
      const next = { ...w }
      delete next[key]
      return next
    })
  const currentOrder = (): string[] => arrangeColumns(columns, order, new Set()).map((c) => c.key)
  const moveColumnTo = (key: string, toIndex: number) => {
    const column: DataTableColumn<T> | undefined = columns.find((c) => c.key == key)
    if (!column || column.pinned) return
    setOrder(moveColumn(currentOrder(), key, toIndex))
  }
  const measureWidth = (key: string): number => {
    const headers: HTMLElement[] = Array.from(
      tableRef.current?.querySelectorAll<HTMLElement>('[data-col-key]') ?? [],
    )
    const th: HTMLElement | undefined = headers.find((h) => h.getAttribute('data-col-key') == key)
    return th ? th.getBoundingClientRect().width || 120 : 120
  }
  const startResize = (key: string, e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const startX: number = e.clientX
    const startWidth: number = widths[key] ?? measureWidth(key)
    const move = (ev: PointerEvent) => resizeColumn(key, startWidth + ev.clientX - startX)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      document.body.style.cursor = ''
    }
    document.body.style.cursor = 'col-resize'
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const dragKey = useRef<string | null>(null)
  const [dropKey, setDropKey] = useState<string | null>(null)

  // ---------------------------------------------------------------- keyboard
  const onKeyDown = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement
    const cell: HTMLElement | null = target.closest('[data-cell]')
    if (!cell || cell != target) return // keys inside an editor or a popover of a cell
    const [r, c] = cell.getAttribute('data-cell')!.split(':').map(Number)
    const key: string = e.key
    const ctrl: boolean = e.ctrlKey || e.metaKey
    const dataIndex: number = c - firstDataCol
    const column: DataTableColumn<T> | undefined = visibleColumns[dataIndex]

    // header: sort, resize, move, filter
    if (r == -1 && column) {
      if ((key == 'Enter' || key == ' ') && isSortable(column)) {
        e.preventDefault()
        changeSorting(nextSorting(sorting, column.key, multiSort && e.shiftKey))
        return
      }
      if (e.altKey && (key == 'ArrowLeft' || key == 'ArrowRight')) {
        e.preventDefault()
        const dir: number = key == 'ArrowLeft' ? -1 : 1
        if (e.shiftKey) {
          const index: number = currentOrder().indexOf(column.key)
          moveColumnTo(column.key, index + dir)
          setTimeout(() => focusAt(-1, c + dir), 0)
        } else if (column.resizable !== false) {
          resizeColumn(column.key, (widths[column.key] ?? measureWidth(column.key)) + dir * 16)
        }
        return
      }
      if (e.altKey && key == 'ArrowDown' && column.filter) {
        e.preventDefault()
        cell.querySelector<HTMLButtonElement>('[data-filter-button]')?.click()
        return
      }
    }

    const row: DataTableRow<T> | undefined = r >= 0 ? rows[r] : undefined
    switch (key) {
      case 'ArrowUp':
      case 'ArrowDown': {
        e.preventDefault()
        const next: number = Math.max(0, Math.min(maxRow, r + (key == 'ArrowUp' ? -1 : 1)))
        focusAt(key == 'ArrowUp' ? r - 1 : r + 1, c)
        // row selection: the row under the focus becomes the selection (Shift extends it)
        if (selectByRow && r >= 0 && rows[next]) {
          selectRow(rows[next], { shiftKey: e.shiftKey && selectionMode == 'multiple' })
        }
        return
      }
      case 'ArrowLeft':
        e.preventDefault()
        if (row && c == firstDataCol && hasExpander && row.expanded) toggleExpanded(row.id)
        else focusAt(r, c - 1)
        return
      case 'ArrowRight':
        e.preventDefault()
        if (row && c == firstDataCol && hasExpander && !row.expanded && canExpand(row))
          toggleExpanded(row.id)
        else focusAt(r, c + 1)
        return
      case 'Home':
        e.preventDefault()
        focusAt(ctrl ? 0 : r, 0)
        return
      case 'End':
        e.preventDefault()
        focusAt(ctrl ? maxRow : r, colCount - 1)
        return
      case 'PageUp':
        e.preventDefault()
        focusAt(Math.max(0, r - 10), c)
        return
      case 'PageDown':
        e.preventDefault()
        focusAt(r + 10, c)
        return
    }
    if (!row) return
    if (key == ' ' && selectionMode != 'none') {
      e.preventDefault()
      if (e.shiftKey) selectRow(row, { shiftKey: true, ctrlKey: true })
      else toggleSelected(row.id)
      return
    }
    if (key == 'a' && ctrl && selectionMode == 'multiple') {
      e.preventDefault()
      toggleAllOnPage()
      return
    }
    if (key == 'Enter') {
      const inner: HTMLElement | null = cell.querySelector('button, a, input')
      if (inner && c != firstDataCol) {
        e.preventDefault()
        inner.click()
        return
      }
      if (onRowOpen) {
        e.preventDefault()
        onRowOpen(row.record)
      }
    }
  }

  const isSortable = (c: DataTableColumn<T>): boolean =>
    sortable && c.sortable !== false && (!!c.field || !!c.value || !!c.compare || !c.render)
  const canExpand = (row: DataTableRow<T>): boolean =>
    isTree ? row.hasChildren : !!renderExpanded && (!isExpandable || isExpandable(row.record))

  // ---------------------------------------------------------------- rendering helpers
  const alignClass = (c: DataTableColumn<T>): string => {
    const a = c.align ?? defaultAlign(c.type)
    return a == 'end' ? 'text-right' : a == 'center' ? 'text-center' : 'text-left'
  }
  const stickyStyle = (c: DataTableColumn<T>): React.CSSProperties | undefined =>
    pinnedLeft[c.key] !== undefined ? { left: pinnedLeft[c.key] } : undefined
  const lastPinnedKey: string | undefined = Object.keys(pinnedLeft).pop()

  const isActive = (row: DataTableRow<T>): boolean =>
    activeId !== undefined && activeId !== null && row.id === activeId
  const rowBg = (row: DataTableRow<T>, index: number): string => {
    if (activeStyle == 'strong' && isActive(row)) return 'bg-primary text-primary-fg'
    if (selectedSet.has(row.id) && selectionMode != 'none') return 'bg-selected'
    if (activeId !== undefined && activeId !== null && row.id === activeId)
      return 'bg-primary-subtle'
    if (striped && index % 2 == 1) return 'bg-surface-sunken'
    return 'bg-surface'
  }

  const sortIndex = (key: string): number => sorting.findIndex((s) => s.key == key)
  const primarySortKey: string | undefined = sorting[0]?.key
  const hasFooter: boolean = visibleColumns.some((c) => c.footer !== undefined)
  const pageRecordsForFooter: T[] = rows.filter((r) => r.depth == 0).map((r) => r.record)

  const cellBase: string = cx(d.cell, gridLines && 'border-r border-border last:border-r-0')
  const showSkeleton: boolean = loading && records.length == 0 && !error
  const skeletonRows: number = Math.min(8, Math.max(3, pagination ? paging.pageSize : 5))

  // ---------------------------------------------------------------- column chooser
  const chooser = (
    <Popover
      placement='bottom-end'
      content={(close) => {
        const ordered = arrangeColumns(columns, order, new Set())
        return (
          <div className='flex w-64 flex-col gap-1'>
            <div className='px-1 pb-1 text-xs font-semibold text-fg-muted'>Columns</div>
            <ul className='flex max-h-72 flex-col gap-0.5 overflow-auto'>
              {ordered.map((c, i) => (
                <li key={c.key} className='flex items-center gap-1'>
                  <Checkbox
                    className='min-w-0 flex-1'
                    label={columnText(c)}
                    checked={!hidden.includes(c.key)}
                    disabled={
                      c.hideable === false ||
                      (!hidden.includes(c.key) && visibleColumns.length <= 1)
                    }
                    onChange={(checked) =>
                      setHidden((h) => (checked ? h.filter((k) => k != c.key) : [...h, c.key]))
                    }
                  />
                  <IconButton
                    size='small'
                    variant='subtle'
                    label={`Move ${columnText(c)} up`}
                    disabled={c.pinned || i == 0 || !!ordered[i - 1]?.pinned}
                    onClick={() => moveColumnTo(c.key, i - 1)}
                    icon={<span aria-hidden='true'>↑</span>}
                  />
                  <IconButton
                    size='small'
                    variant='subtle'
                    label={`Move ${columnText(c)} down`}
                    disabled={c.pinned || i == ordered.length - 1}
                    onClick={() => moveColumnTo(c.key, i + 1)}
                    icon={<span aria-hidden='true'>↓</span>}
                  />
                </li>
              ))}
            </ul>
            <div className='flex justify-end border-t border-border pt-2'>
              <Button
                size='small'
                variant='subtle'
                onClick={() => {
                  setWidths({})
                  setOrder(undefined)
                  setHidden(columns.filter((c) => c.defaultHidden).map((c) => c.key))
                  close()
                }}
              >
                Reset columns
              </Button>
            </div>
          </div>
        )
      }}
    >
      <button
        type='button'
        tabIndex={-1}
        aria-label='Choose columns'
        title='Choose columns'
        className='inline-flex h-7 w-7 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg'
      >
        {columnsIcon}
      </button>
    </Popover>
  )

  // ---------------------------------------------------------------- render
  let bodyRowIndex: number = -1
  return (
    <div
      className={cx(
        'flex min-w-0 flex-col',
        bordered && 'overflow-hidden rounded-panel border border-border bg-surface',
        className,
      )}
    >
      {toolbar && <div className='border-b border-border px-2 py-1.5'>{toolbar}</div>}
      <div className='relative min-h-0 flex-1 overflow-auto' style={{ maxHeight }}>
        {loading && records.length > 0 && (
          <div
            className='pointer-events-none absolute inset-x-0 top-0 z-[4] h-0.5 overflow-hidden'
            aria-hidden='true'
          >
            <div className='h-full w-1/3 animate-progress-indeterminate bg-primary'></div>
          </div>
        )}
        <table
          ref={tableRef}
          role={isTree ? 'treegrid' : 'grid'}
          aria-label={ariaLabel}
          aria-busy={loading || undefined}
          aria-rowcount={serverPaging || pagination ? total + 1 : -1}
          aria-colcount={colCount}
          aria-multiselectable={selectionMode == 'multiple' || undefined}
          className={cx('w-full table-fixed border-separate border-spacing-0', d.text)}
          style={{ minWidth: minTableWidth }}
          onKeyDown={onKeyDown}
        >
          <colgroup>
            {hasSelect && <col style={{ width: SELECT_WIDTH }} />}
            {visibleColumns.map((c) => (
              <col key={c.key} style={{ width: widthOf(c), minWidth: c.minWidth }} />
            ))}
            {hasActions && <col style={{ width: ACTIONS_WIDTH }} />}
          </colgroup>
          <thead>
            <tr role='row' aria-rowindex={1}>
              {hasSelect && (
                <th
                  role='columnheader'
                  {...cellProps(-1, 0)}
                  aria-colindex={1}
                  className={cx(
                    'border-b border-border bg-surface-sunken px-2 text-center outline-none focus-visible:ushell-focus',
                    stickyHeader && 'sticky top-0 z-[3]',
                    anyPinned && 'sticky left-0 z-[3]',
                  )}
                >
                  <Checkbox
                    tabIndex={-1}
                    aria-label='Select all rows on this page'
                    checked={pageIds.length > 0 && selectedOnPage == pageIds.length}
                    indeterminate={selectedOnPage > 0 && selectedOnPage < pageIds.length}
                    onChange={toggleAllOnPage}
                  />
                </th>
              )}
              {visibleColumns.map((c, i) => {
                const col: number = firstDataCol + i
                const s: number = sortIndex(c.key)
                const canSort: boolean = isSortable(c)
                const pinned: boolean = pinnedLeft[c.key] !== undefined
                return (
                  <th
                    key={c.key}
                    role='columnheader'
                    data-col-key={c.key}
                    {...cellProps(-1, col)}
                    aria-colindex={col + 1}
                    aria-sort={
                      c.key == primarySortKey
                        ? sorting[0].descending
                          ? 'descending'
                          : 'ascending'
                        : canSort
                          ? 'none'
                          : undefined
                    }
                    title={c.description}
                    draggable={!c.pinned}
                    onDragStart={(e) => {
                      dragKey.current = c.key
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', c.key)
                    }}
                    onDragOver={(e) => {
                      if (!dragKey.current || dragKey.current == c.key || c.pinned) return
                      e.preventDefault()
                      setDropKey(c.key)
                    }}
                    onDragLeave={() => setDropKey((k) => (k == c.key ? null : k))}
                    onDrop={(e) => {
                      e.preventDefault()
                      const from: string | null = dragKey.current
                      dragKey.current = null
                      setDropKey(null)
                      if (from && from != c.key) moveColumnTo(from, currentOrder().indexOf(c.key))
                    }}
                    onDragEnd={() => {
                      dragKey.current = null
                      setDropKey(null)
                    }}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('[data-no-sort]')) return
                      if (canSort)
                        changeSorting(nextSorting(sorting, c.key, multiSort && e.shiftKey))
                    }}
                    style={stickyStyle(c)}
                    className={cx(
                      'group/th relative select-none border-b border-border bg-surface-sunken font-semibold text-fg-muted outline-none focus-visible:ushell-focus',
                      d.cell,
                      d.height,
                      d.text == 'text-xs' ? 'text-[11px]' : 'text-xs',
                      gridLines && 'border-r last:border-r-0',
                      alignClass(c),
                      canSort && 'cursor-pointer hover:text-fg',
                      stickyHeader && 'sticky top-0 z-[2]',
                      pinned && 'sticky z-[3]',
                      c.key == lastPinnedKey && 'shadow-[inset_-1px_0_0_var(--us-border)]',
                      dropKey == c.key && 'shadow-[inset_2px_0_0_var(--us-primary)]',
                    )}
                  >
                    <div
                      className={cx(
                        'flex min-w-0 items-center gap-1',
                        alignClass(c) == 'text-right' && 'flex-row-reverse',
                        alignClass(c) == 'text-center' && 'justify-center',
                      )}
                    >
                      <span className='truncate'>{c.header}</span>
                      {s >= 0 && (
                        <span className='inline-flex items-center text-primary-text'>
                          {sortIcon(sorting[s].descending)}
                          {sorting.length > 1 && (
                            <span className='text-[10px] leading-none'>{s + 1}</span>
                          )}
                          <span className='sr-only'>
                            {sorting[s].descending ? ', sorted descending' : ', sorted ascending'}
                          </span>
                        </span>
                      )}
                      {c.filter && (
                        <span
                          data-no-sort
                          className='inline-flex'
                          // clicks in the (portaled) filter panel bubble through React: no sorting
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <Popover
                            placement='bottom-start'
                            content={(close) => c.filter!.render(close)}
                          >
                            <button
                              type='button'
                              tabIndex={-1}
                              data-filter-button
                              aria-label={c.filter.label ?? `Filter ${columnText(c)}`}
                              aria-pressed={!!c.filter.active}
                              className={cx(
                                'inline-flex h-5 w-5 items-center justify-center rounded-control hover:bg-hover',
                                c.filter.active
                                  ? 'text-primary-text'
                                  : 'text-fg-subtle opacity-70 group-hover/th:opacity-100',
                              )}
                            >
                              {funnelIcon}
                            </button>
                          </Popover>
                        </span>
                      )}
                    </div>
                    {c.resizable !== false && (
                      <div
                        data-no-sort
                        aria-hidden='true'
                        onPointerDown={(e) => startResize(c.key, e)}
                        onDoubleClick={() => resetWidth(c.key)}
                        onClick={(e) => e.stopPropagation()}
                        className='absolute inset-y-0 right-0 z-[1] w-2 cursor-col-resize after:absolute after:inset-y-1.5 after:right-0 after:w-px after:bg-border-strong after:opacity-0 hover:after:opacity-100 group-hover/th:after:opacity-60'
                      ></div>
                    )}
                  </th>
                )
              })}
              {hasActions && (
                <th
                  role='columnheader'
                  {...cellProps(-1, colCount - 1)}
                  aria-colindex={colCount}
                  aria-label={columnChooser ? 'Columns' : 'Actions'}
                  className={cx(
                    'border-b border-border bg-surface-sunken px-1 text-center outline-none focus-visible:ushell-focus',
                    stickyHeader && 'sticky top-0 z-[3]',
                    'sticky right-0',
                  )}
                  onKeyDown={(e) => {
                    if (
                      e.target == e.currentTarget &&
                      (e.key == 'Enter' || e.key == ' ') &&
                      columnChooser
                    ) {
                      e.preventDefault()
                      e.stopPropagation()
                      ;(
                        e.currentTarget.querySelector('button') as HTMLButtonElement | null
                      )?.click()
                    }
                  }}
                >
                  {columnChooser && chooser}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {error ? (
              <tr role='row'>
                <td role='gridcell' colSpan={colCount} className='p-4'>
                  <EmptyState
                    kind='error'
                    size='small'
                    title='Could not load the records'
                    description={error}
                  />
                </td>
              </tr>
            ) : showSkeleton ? (
              Array.from({ length: skeletonRows }).map((_, i) => (
                <tr key={i} role='row' aria-hidden='true'>
                  {Array.from({ length: colCount }).map((__, j) => (
                    <td key={j} className={cx(cellBase, d.height, 'border-b border-border')}>
                      <Skeleton
                        variant='text'
                        width={j == 0 && hasSelect ? 16 : `${50 + ((i * 7 + j * 13) % 40)}%`}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length == 0 ? (
              <tr role='row'>
                <td role='gridcell' colSpan={colCount} className='p-4'>
                  {empty ?? <EmptyState kind='empty' size='small' title={emptyTitle} />}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                bodyRowIndex++
                const r: number = index
                const selected: boolean = selectionMode != 'none' && selectedSet.has(row.id)
                const bg: string = rowBg(row, index)
                const expandable: boolean = canExpand(row)
                const showDetails: boolean =
                  !isTree && !!renderExpanded && expandedSet.has(row.id) && expandable
                const ariaRowIndex: number =
                  (serverPaging || pagination ? (currentPage - 1) * paging.pageSize : 0) +
                  bodyRowIndex +
                  2
                return (
                  <React.Fragment key={String(row.id)}>
                    <tr
                      role='row'
                      aria-rowindex={ariaRowIndex}
                      aria-selected={selectionMode != 'none' ? selected : undefined}
                      aria-current={
                        activeId !== undefined && activeId !== null && row.id === activeId
                          ? 'true'
                          : undefined
                      }
                      aria-level={isTree ? row.depth + 1 : undefined}
                      aria-expanded={
                        hasExpander && expandable ? row.expanded || showDetails : undefined
                      }
                      className={cx(
                        'group/row',
                        bg,
                        activeStyle == 'strong' && isActive(row)
                          ? 'hover:[&>td]:bg-primary-hover'
                          : 'hover:[&>td]:bg-hover',
                        (onRowClick || onRowOpen || selectionMode != 'none') && 'cursor-pointer',
                        rowClassName?.(row.record),
                      )}
                      onClick={(e) => {
                        if (
                          (e.target as HTMLElement).closest('button, a, input, [data-no-row-click]')
                        )
                          return
                        selectRow(row, e)
                        onRowClick?.(row.record, e)
                      }}
                      onDoubleClick={(e) => {
                        if ((e.target as HTMLElement).closest('button, a, input')) return
                        onRowOpen?.(row.record)
                      }}
                    >
                      {hasSelect && (
                        <td
                          role='gridcell'
                          {...cellProps(r, 0)}
                          className={cx(
                            'border-b border-border px-2 text-center outline-none focus-visible:ushell-focus',
                            bg,
                            anyPinned && 'sticky left-0 z-[1]',
                          )}
                        >
                          <Checkbox
                            tabIndex={-1}
                            aria-label='Select row'
                            checked={selected}
                            onChange={() => toggleSelected(row.id)}
                          />
                        </td>
                      )}
                      {visibleColumns.map((c, i) => {
                        const col: number = firstDataCol + i
                        const value: unknown = getColumnValue(c, row.record)
                        const formatted: string = formatCellValue(value, c.type, {
                          locale,
                          formatOptions: c.formatOptions,
                          currency: c.currency,
                        })
                        const context: DataTableCellContext = {
                          rowId: row.id,
                          rowIndex: index,
                          formatted,
                          depth: row.depth,
                        }
                        const content: React.ReactNode = c.render ? (
                          c.render(value, row.record, context)
                        ) : (
                          <DefaultCell column={c} value={value} formatted={formatted} />
                        )
                        const cellWraps: boolean = wrap || !!c.wrap
                        const pinned: boolean = pinnedLeft[c.key] !== undefined
                        return (
                          <td
                            key={c.key}
                            role='gridcell'
                            {...cellProps(r, col)}
                            style={stickyStyle(c)}
                            className={cx(
                              cellBase,
                              d.height,
                              'border-b border-border text-fg outline-none focus-visible:ushell-focus',
                              alignClass(c),
                              pinned && cx('sticky z-[1]', bg),
                              c.key == lastPinnedKey && 'shadow-[inset_-1px_0_0_var(--us-border)]',
                              c.className,
                            )}
                          >
                            <div
                              className={cx(
                                'flex min-w-0 items-center gap-1',
                                alignClass(c) == 'text-right' && 'justify-end',
                                alignClass(c) == 'text-center' && 'justify-center',
                              )}
                            >
                              {i == 0 && hasExpander && (
                                <span
                                  className='inline-flex shrink-0 items-center'
                                  style={{ paddingLeft: isTree ? row.depth * 16 : 0 }}
                                >
                                  {expandable ? (
                                    <button
                                      type='button'
                                      tabIndex={-1}
                                      aria-label={
                                        row.expanded || showDetails ? 'Collapse' : 'Expand'
                                      }
                                      onClick={() => toggleExpanded(row.id)}
                                      className='inline-flex h-5 w-5 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg'
                                    >
                                      {chevronRight(row.expanded || showDetails)}
                                    </button>
                                  ) : (
                                    <span className='inline-block w-5'></span>
                                  )}
                                </span>
                              )}
                              <div
                                className={cx(
                                  'min-w-0',
                                  cellWraps ? 'whitespace-normal break-words' : 'truncate',
                                )}
                                title={
                                  !c.render &&
                                  !cellWraps &&
                                  formatted.length > 0 &&
                                  c.type != 'boolean'
                                    ? formatted
                                    : undefined
                                }
                              >
                                {content}
                              </div>
                            </div>
                          </td>
                        )
                      })}
                      {hasActions && (
                        <td
                          role='gridcell'
                          {...cellProps(r, colCount - 1)}
                          className={cx(
                            'sticky right-0 border-b border-border px-1 text-center outline-none focus-visible:ushell-focus',
                            bg,
                          )}
                        >
                          {rowActions && (
                            <MenuButton
                              label=''
                              icon={dotsIcon}
                              hideChevron
                              variant='subtle'
                              size='small'
                              placement='bottom-end'
                              tabIndex={-1}
                              aria-label='Row actions'
                              title='Actions'
                              items={rowActions(row.record)}
                            />
                          )}
                        </td>
                      )}
                    </tr>
                    {showDetails && (
                      <tr role='row' className='bg-surface-sunken'>
                        <td
                          role='gridcell'
                          colSpan={colCount}
                          className='border-b border-border px-4 py-3'
                        >
                          {renderExpanded!(row.record)}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })
            )}
          </tbody>
          {hasFooter && rows.length > 0 && !error && (
            <tfoot>
              <tr role='row'>
                {hasSelect && (
                  <td
                    className={cx(
                      'border-t border-border bg-surface-sunken',
                      anyPinned && 'sticky left-0',
                    )}
                  ></td>
                )}
                {visibleColumns.map((c) => (
                  <td
                    key={c.key}
                    role='gridcell'
                    style={stickyStyle(c)}
                    className={cx(
                      cellBase,
                      d.height,
                      'border-t border-border bg-surface-sunken font-semibold text-fg',
                      alignClass(c),
                      pinnedLeft[c.key] !== undefined && 'sticky z-[1]',
                    )}
                  >
                    <div className='truncate'>
                      {typeof c.footer == 'function' ? c.footer(pageRecordsForFooter) : c.footer}
                    </div>
                  </td>
                ))}
                {hasActions && (
                  <td className='sticky right-0 border-t border-border bg-surface-sunken'></td>
                )}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {pagination &&
        (total > Math.min(...pageSizeOptions, paging.pageSize) || currentPage > 1) &&
        !error && (
          <div className='border-t border-border px-2 py-1.5'>
            <Pagination
              page={currentPage}
              total={total}
              pageSize={paging.pageSize}
              pageSizeOptions={pageSizeOptions}
              onPageChange={(page) => changePaging({ page, pageSize: paging.pageSize })}
              onPageSizeChange={(pageSize) => changePaging({ page: 1, pageSize })}
              locale={locale}
            />
          </div>
        )}
    </div>
  )
}

export default DataTable
