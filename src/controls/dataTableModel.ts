/*
 * Types and pure helpers of the DataTable: values, formatting, sorting, paging, tree rows and the
 * persisted user settings. Everything here is free of React and of any data source contract, so it
 * can be used (and tested) on its own.
 */
import React from 'react'

/** how a column formats, aligns and sorts its values */
export type DataTableColumnType =
  | 'text'
  | 'number'
  | 'integer'
  | 'decimal'
  | 'currency'
  | 'percent'
  | 'date'
  | 'datetime'
  | 'time'
  | 'boolean'
  | 'guid'

export type DataTableRowId = string | number

/** what a cell renderer gets besides value and record */
export interface DataTableCellContext {
  /** id of the row */
  rowId: DataTableRowId
  /** index of the row on the current page */
  rowIndex: number
  /** the value formatted according to the column type (what the default cell shows) */
  formatted: string
  /** depth in a tree (0 = root) */
  depth: number
}

/** a filter button in the column header; the content is shown in a popover */
export interface DataTableColumnFilter {
  /** the panel content (a function gets `close`) */
  render: (close: () => void) => React.ReactNode
  /** marks the column as filtered (highlighted funnel) */
  active?: boolean
  /** accessible name of the button (default "Filter {header}") */
  label?: string
}

export interface DataTableColumn<T = any> {
  /** unique id of the column (also the key of sorting, widths and order) */
  key: string
  /** column header */
  header: React.ReactNode
  /** plain text of the header, used in menus and for screen readers when `header` is no string */
  headerText?: string
  /** tooltip of the header */
  description?: string
  /** property of the record; dots are paths (`address.city`). Default: `key` */
  field?: string
  /** computes the value instead of `field` */
  value?: (record: T) => unknown
  /** formatting, alignment and sort order of the values (default 'text') */
  type?: DataTableColumnType
  /** overrides the Intl options of the type (number, decimal, currency, percent, date, datetime, time) */
  formatOptions?: Intl.NumberFormatOptions & Intl.DateTimeFormatOptions
  /** ISO currency of type 'currency' (default 'EUR') */
  currency?: string
  /** own cell content */
  render?: (value: any, record: T, context: DataTableCellContext) => React.ReactNode
  /** default: 'end' for numbers, 'center' for booleans, otherwise 'start' */
  align?: 'start' | 'center' | 'end'
  /** initial width in px (default: the column shares the free space) */
  width?: number
  /** default 64 */
  minWidth?: number
  maxWidth?: number
  /** default true (when the table is sortable) */
  sortable?: boolean
  /** own sort order (ascending) */
  compare?: (a: T, b: T) => number
  /** default true */
  resizable?: boolean
  /** can be hidden in the column chooser (default true) */
  hideable?: boolean
  /** hidden until the user shows it in the column chooser */
  defaultHidden?: boolean
  /** stays visible on horizontal scrolling (only consecutive columns at the start; needs a width) */
  pinned?: boolean
  /** cell text wraps instead of being cut off */
  wrap?: boolean
  /** filter button in the header */
  filter?: DataTableColumnFilter
  /** content of the footer row (e.g. a sum); a function gets the records of the current page */
  footer?: React.ReactNode | ((records: T[]) => React.ReactNode)
  /** class names of the cells of this column */
  className?: string
}

export interface DataTableSort {
  key: string
  descending: boolean
}

export interface DataTablePaging {
  /** 1-based */
  page: number
  pageSize: number
}

/** the user settings a table remembers (with `storageKey`) */
export interface DataTableSettings {
  widths?: { [key: string]: number }
  order?: string[]
  hidden?: string[]
  sorting?: DataTableSort[]
  pageSize?: number
}

/** a visible row: the record and its position in a tree */
export interface DataTableRow<T = any> {
  record: T
  id: DataTableRowId
  depth: number
  hasChildren: boolean
  expanded: boolean
  parentId?: DataTableRowId
}

// ------------------------------------------------------------------ values

/** reads a property path like `address.city` (null-safe) */
export function getPathValue(record: any, path: string): unknown {
  if (record === null || record === undefined) return undefined
  if (path in Object(record)) return record[path]
  let current: any = record
  for (const part of path.split('.')) {
    if (current === null || current === undefined) return undefined
    current = current[part]
  }
  return current
}

export function getColumnValue<T>(column: DataTableColumn<T>, record: T): unknown {
  if (column.value) return column.value(record)
  return getPathValue(record, column.field ?? column.key)
}

/** default row id: `id`, `Id`, `key` or `uid` of the record, otherwise the index */
export function defaultRowId(record: any, index: number): DataTableRowId {
  if (record && typeof record == 'object') {
    for (const name of ['id', 'Id', 'key', 'uid']) {
      const v: any = record[name]
      if (typeof v == 'string' || typeof v == 'number') return v
    }
  }
  return index
}

export function isNumericType(type?: DataTableColumnType): boolean {
  return (
    type == 'number' ||
    type == 'integer' ||
    type == 'decimal' ||
    type == 'currency' ||
    type == 'percent'
  )
}

export function isDateType(type?: DataTableColumnType): boolean {
  return type == 'date' || type == 'datetime' || type == 'time'
}

export function defaultAlign(type?: DataTableColumnType): 'start' | 'center' | 'end' {
  if (isNumericType(type)) return 'end'
  if (type == 'boolean') return 'center'
  return 'start'
}

/** Date from a Date, an ISO string or a timestamp; null if it is no valid date */
export function toDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null
  const d: Date =
    value instanceof Date ? value : new Date(typeof value == 'number' ? value : String(value))
  return isNaN(d.getTime()) ? null : d
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n: number = typeof value == 'number' ? value : Number(value)
  return isNaN(n) ? null : n
}

/** the text a cell shows for a value (empty for null/undefined) */
export function formatCellValue(
  value: unknown,
  type: DataTableColumnType = 'text',
  options?: {
    locale?: string
    formatOptions?: Intl.NumberFormatOptions & Intl.DateTimeFormatOptions
    currency?: string
  },
): string {
  if (value === null || value === undefined) return ''
  const locale: string | undefined = options?.locale
  const own = options?.formatOptions
  try {
    switch (type) {
      case 'number':
      case 'integer':
      case 'decimal':
      case 'currency':
      case 'percent': {
        const n: number | null = toNumber(value)
        if (n === null) return String(value)
        const base: Intl.NumberFormatOptions =
          type == 'integer'
            ? { maximumFractionDigits: 0 }
            : type == 'decimal'
              ? { minimumFractionDigits: 2, maximumFractionDigits: 2 }
              : type == 'currency'
                ? { style: 'currency', currency: options?.currency || 'EUR' }
                : type == 'percent'
                  ? { style: 'percent', maximumFractionDigits: 1 }
                  : {}
        return new Intl.NumberFormat(locale, { ...base, ...own }).format(n)
      }
      case 'date':
      case 'datetime':
      case 'time': {
        const d: Date | null = toDate(value)
        if (!d) return String(value)
        // datetime: a time of exactly 00:00 is no information (typical for dates stored as DateTime)
        const midnight: boolean =
          d.getHours() == 0 &&
          d.getMinutes() == 0 &&
          d.getSeconds() == 0 &&
          d.getMilliseconds() == 0
        const base: Intl.DateTimeFormatOptions =
          type == 'date' || (type == 'datetime' && midnight)
            ? { dateStyle: 'medium' }
            : type == 'time'
              ? { timeStyle: 'short' }
              : { dateStyle: 'medium', timeStyle: 'short' }
        return new Intl.DateTimeFormat(locale, own ? own : base).format(d)
      }
      case 'boolean':
        return value === true || value === 'true'
          ? 'Yes'
          : value === false || value === 'false'
            ? 'No'
            : String(value)
      default:
        if (value instanceof Date)
          return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(value)
        if (typeof value == 'object') {
          const o: any = value
          if (typeof o.label == 'string') return o.label
          return JSON.stringify(value)
        }
        return String(value)
    }
  } catch {
    return String(value)
  }
}

// ------------------------------------------------------------------ sorting

/** compares two values of a column type ascending; empty values come last */
export function compareValues(
  a: unknown,
  b: unknown,
  type: DataTableColumnType = 'text',
  locale?: string,
): number {
  const aEmpty: boolean = a === null || a === undefined || a === ''
  const bEmpty: boolean = b === null || b === undefined || b === ''
  if (aEmpty || bEmpty) return aEmpty && bEmpty ? 0 : aEmpty ? 1 : -1
  if (isNumericType(type) || (typeof a == 'number' && typeof b == 'number')) {
    const na: number | null = toNumber(a)
    const nb: number | null = toNumber(b)
    if (na !== null && nb !== null) return na - nb
  }
  if (isDateType(type) || (a instanceof Date && b instanceof Date)) {
    const da: Date | null = toDate(a)
    const db: Date | null = toDate(b)
    if (da && db) return da.getTime() - db.getTime()
  }
  if (typeof a == 'boolean' && typeof b == 'boolean') return a === b ? 0 : a ? -1 : 1
  return String(a).localeCompare(String(b), locale, { numeric: true, sensitivity: 'base' })
}

/** sorts a copy of the records by several columns (empty values always last) */
export function sortRecords<T>(
  records: T[],
  sorting: DataTableSort[],
  columns: DataTableColumn<T>[],
  locale?: string,
): T[] {
  const active = sorting
    .map((s) => ({ s, column: columns.find((c) => c.key == s.key) }))
    .filter((x) => !!x.column) as { s: DataTableSort; column: DataTableColumn<T> }[]
  if (active.length == 0) return records
  return records
    .map((record, index) => ({ record, index }))
    .sort((x, y) => {
      for (const { s, column } of active) {
        let result: number
        if (column.compare) {
          result = column.compare(x.record, y.record)
          if (s.descending) result = -result
        } else {
          const a: unknown = getColumnValue(column, x.record)
          const b: unknown = getColumnValue(column, y.record)
          const aEmpty: boolean = a === null || a === undefined || a === ''
          const bEmpty: boolean = b === null || b === undefined || b === ''
          result = compareValues(a, b, column.type, locale)
          // empty values stay at the end in both directions
          if (s.descending && !aEmpty && !bEmpty) result = -result
        }
        if (result != 0) return result
      }
      return x.index - y.index
    })
    .map((x) => x.record)
}

/**
 * Next sorting after a click on a column header: ascending, descending, off. With `additive`
 * (Shift+click) the column is added to / changed within the existing sorting.
 */
export function nextSorting(
  sorting: DataTableSort[],
  key: string,
  additive: boolean,
): DataTableSort[] {
  const current: DataTableSort | undefined = sorting.find((s) => s.key == key)
  const next: DataTableSort | null = !current
    ? { key, descending: false }
    : !current.descending
      ? { key, descending: true }
      : null
  if (!additive) return next ? [next] : []
  const others: DataTableSort[] = sorting.filter((s) => s.key != key)
  if (!next) return others
  return current ? sorting.map((s) => (s.key == key ? next : s)) : [...sorting, next]
}

// ------------------------------------------------------------------ paging

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
}

export function pageRecords<T>(records: T[], paging: DataTablePaging): T[] {
  const start: number = (Math.max(1, paging.page) - 1) * paging.pageSize
  return records.slice(start, start + paging.pageSize)
}

// ------------------------------------------------------------------ tree

/** the visible rows of a tree (children of expanded rows follow their parent) */
export function flattenRows<T>(
  records: T[],
  getRowId: (record: T, index: number) => DataTableRowId,
  getChildren: ((record: T) => T[] | null | undefined) | undefined,
  expanded: Set<DataTableRowId>,
  sort?: (records: T[]) => T[],
): DataTableRow<T>[] {
  const result: DataTableRow<T>[] = []
  const visit = (list: T[], depth: number, parentId?: DataTableRowId) => {
    list.forEach((record, index) => {
      const id: DataTableRowId = getRowId(record, index)
      const children: T[] | null | undefined = getChildren ? getChildren(record) : undefined
      const hasChildren: boolean = !!children && children.length > 0
      const isExpanded: boolean = hasChildren && expanded.has(id)
      result.push({ record, id, depth, hasChildren, expanded: isExpanded, parentId })
      if (isExpanded) visit(sort ? sort(children!) : children!, depth + 1, id)
    })
  }
  visit(records, 0)
  return result
}

/**
 * Builds the children function of a tree from a flat list, e.g. for `parentId` columns:
 * `getChildren={childrenFromFlatList(records, (r) => r.id, (r) => r.parentId)}` - and pass only the
 * roots as `records` (see `rootsOfFlatList`).
 */
export function childrenFromFlatList<T>(
  records: T[],
  getId: (record: T) => unknown,
  getParentId: (record: T) => unknown,
): (record: T) => T[] {
  const byParent: Map<unknown, T[]> = new Map()
  for (const r of records) {
    const p: unknown = getParentId(r)
    if (p === null || p === undefined) continue
    const list: T[] = byParent.get(p) ?? []
    list.push(r)
    byParent.set(p, list)
  }
  return (record: T) => byParent.get(getId(record)) ?? []
}

/** the records of a flat list whose parent is not in the list */
export function rootsOfFlatList<T>(
  records: T[],
  getId: (record: T) => unknown,
  getParentId: (record: T) => unknown,
): T[] {
  const ids: Set<unknown> = new Set(records.map(getId))
  return records.filter((r) => {
    const p: unknown = getParentId(r)
    return p === null || p === undefined || !ids.has(p)
  })
}

// ------------------------------------------------------------------ columns

/** applies the remembered order and visibility to the columns */
export function arrangeColumns<T>(
  columns: DataTableColumn<T>[],
  order: string[] | undefined,
  hidden: Set<string>,
): DataTableColumn<T>[] {
  let result: DataTableColumn<T>[] = columns
  if (order && order.length > 0) {
    const position = (key: string): number => {
      const i: number = order.indexOf(key)
      return i < 0 ? order.length + columns.findIndex((c) => c.key == key) : i
    }
    result = [...columns].sort((a, b) => position(a.key) - position(b.key))
  }
  // pinned columns always first (in their order)
  result = [...result.filter((c) => c.pinned), ...result.filter((c) => !c.pinned)]
  return result.filter((c) => !hidden.has(c.key))
}

/** moves a column within the order (e.g. by drag and drop or the column chooser) */
export function moveColumn(order: string[], key: string, toIndex: number): string[] {
  const without: string[] = order.filter((k) => k != key)
  const index: number = Math.max(0, Math.min(without.length, toIndex))
  return [...without.slice(0, index), key, ...without.slice(index)]
}

export function columnText<T>(column: DataTableColumn<T>): string {
  if (column.headerText) return column.headerText
  if (typeof column.header == 'string' || typeof column.header == 'number')
    return String(column.header)
  return column.key
}
