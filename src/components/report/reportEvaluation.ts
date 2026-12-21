/*
 * Evaluates report definitions over records in the browser: group, stack, aggregate, sort. The result
 * has the format of the FUSE-fx report service: one row per group with the group by fields and one
 * property per value ("sum(Amount)"), with stacks one per value and stack ("sum(Amount)(Paid)").
 */
import { LogicalExpression } from 'fusefx-repositorycontract'
import { FieldOperators } from '../../data/FieldOperators'
import { getValue } from '../../utils/StringUtils'

type FieldPredicate = LogicalExpression['predicates'][number]
export type AggregateFunction = 'count' | 'sum' | 'avg' | 'min' | 'max'
export type DatePart = 'year' | 'quarter' | 'month' | 'day'
export type ReportRow = { [key: string]: any }

export const DATE_PARTS: DatePart[] = ['year', 'quarter', 'month', 'day']

/** "sum(Amount)" -> { fn: 'sum', field: 'Amount' }; "count(1)" has no field; null: something else */
export function parseReportValue(value: string): { fn: AggregateFunction; field?: string } | null {
  const m = /^\s*(count|sum|avg|min|max)\s*\(\s*([^()]*?)\s*\)\s*$/i.exec(value ?? '')
  if (!m) return null
  const fn = m[1].toLowerCase() as AggregateFunction
  if (m[2] == '' || m[2] == '1' || m[2] == '*') return fn == 'count' ? { fn } : null
  return { fn, field: m[2] }
}

/** "month(OrderDate)" -> { field: 'OrderDate', part: 'month' }; "City" -> { field: 'City' } */
export function parseReportField(name: string): { field: string; part?: DatePart } {
  const m = /^\s*(year|quarter|month|day)\s*\(\s*([^()]+?)\s*\)\s*$/i.exec(name ?? '')
  return m ? { field: m[2], part: m[1].toLowerCase() as DatePart } : { field: name }
}

const two = (n: number): string => String(n).padStart(2, '0')

/** "2026", "2026-Q1", "2026-03" or "2026-03-31"; sorts as text */
export function datePartOf(value: unknown, part: DatePart): string | null {
  if (value === null || value === undefined || value === '') return null
  let y: number, m: number, d: number
  // a date without time zone is taken as it is written
  const text = /^(\d{4})-(\d{2})-(\d{2})(?!.*(Z|[+-]\d{2}:?\d{2})$)/.exec(String(value))
  if (text) {
    ;[y, m, d] = [Number(text[1]), Number(text[2]), Number(text[3])]
  } else {
    const date = new Date(value as any)
    if (Number.isNaN(date.getTime())) return null
    ;[y, m, d] = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  }
  const year: string = String(y).padStart(4, '0')
  if (part == 'year') return year
  if (part == 'quarter') return `${year}-Q${Math.ceil(m / 3)}`
  if (part == 'month') return `${year}-${two(m)}`
  return `${year}-${two(m)}-${two(d)}`
}

/** first day of a period ("2026-Q2" -> "2026-04-01"), or of the one after it */
export function periodStart(period: string, part: DatePart, next: number = 0): string {
  const y: number = Number(period.slice(0, 4))
  let m = 0
  let d = 1
  if (part == 'quarter') m = (Number(period.slice(6)) - 1) * 3
  if (part == 'month' || part == 'day') m = Number(period.slice(5, 7)) - 1
  if (part == 'day') d = Number(period.slice(8, 10))
  const date = new Date(
    Date.UTC(
      y + (part == 'year' ? next : 0),
      m + (part == 'month' ? next : part == 'quarter' ? next * 3 : 0),
      d + (part == 'day' ? next : 0),
    ),
  )
  return date.toISOString().slice(0, 10)
}

/** a period in the language of the user: "2026-03" -> "Mar 2026" */
export function formatPeriod(period: unknown, part: DatePart, locale?: string): string {
  if (period === null || period === undefined || period === '') return ''
  const text: string = String(period)
  if (part == 'year') return text
  if (part == 'quarter') return `${text.slice(5)} ${text.slice(0, 4)}`
  const date = new Date(periodStart(text, part))
  if (Number.isNaN(date.getTime())) return text
  return new Intl.DateTimeFormat(
    locale,
    part == 'month'
      ? { month: 'short', year: 'numeric', timeZone: 'UTC' }
      : { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' },
  ).format(date)
}

// ------------------------------------------------------------------ evaluation

export interface ReportQuery {
  groupBy?: string[]
  /** each value of these fields becomes a column per report value */
  stackBy?: string[]
  /** default: count(1) */
  reportValues?: string[]
}

export interface ReportEvaluationOptions {
  /** the fields that exist (errors for others); default: no check */
  fields?: string[]
  /** text of a group value (known values, lookups) */
  labelOf?: (fieldName: string, value: unknown) => string | undefined
  /** grouped by one period: adds the periods without records (default true) */
  fillPeriods?: boolean
}

/** the raw group values of a result row (the row itself has the labels) */
const rowKeys = new WeakMap<object, unknown[]>()
/** the raw stack values per column of a result row */
const rowStacks = new WeakMap<object, Map<string, unknown[]>>()

function compareRaw(a: unknown, b: unknown): number {
  const aEmpty: boolean = a === null || a === undefined
  const bEmpty: boolean = b === null || b === undefined
  if (aEmpty || bEmpty) return aEmpty && bEmpty ? 0 : aEmpty ? 1 : -1
  if (typeof a == 'number' && typeof b == 'number') return a - b
  if (typeof a == 'string' && typeof b == 'string')
    return a.localeCompare(b, undefined, { numeric: true })
  return (a as any) < (b as any) ? -1 : (a as any) > (b as any) ? 1 : 0
}

// sums of decimals: 0.1 + 0.2 is 0.30000000000000004
const clean = (n: number): number => Number(n.toPrecision(12))

function aggregate(records: any[], value: { fn: AggregateFunction; field?: string }): unknown {
  if (!value.field) return records.length
  const values: unknown[] = records
    .map((r) => getValue(r, value.field!))
    .filter((v) => v !== null && v !== undefined && v !== '')
  if (value.fn == 'count') return values.length
  if (value.fn == 'sum' || value.fn == 'avg') {
    const numbers: number[] = values.map(Number).filter((n) => Number.isFinite(n))
    const sum: number = numbers.reduce((a, b) => a + b, 0)
    if (value.fn == 'sum') return clean(sum)
    return numbers.length == 0 ? null : clean(sum / numbers.length)
  }
  const sign: number = value.fn == 'min' ? 1 : -1
  return values.reduce<unknown>(
    (best, v) => (best === null || compareRaw(v, best) * sign < 0 ? v : best),
    null,
  )
}

/** name of the column of a value and its stacks: "sum(Amount)(Paid)" */
export function stackKey(reportValue: string, stacks: string[]): string {
  return reportValue + stacks.map((s) => `(${s})`).join('')
}

/** all groups of the records, in their natural order (numbers, dates, names; empty ones last) */
export function evaluateReport(
  records: any[],
  query: ReportQuery,
  options: ReportEvaluationOptions = {},
): ReportRow[] {
  const groupBy: string[] = query.groupBy ?? []
  const stackBy: string[] = query.stackBy ?? []
  const reportValues: string[] = query.reportValues?.length ? query.reportValues : ['count(1)']
  const values = reportValues.map((name) => {
    const parsed = parseReportValue(name)
    if (!parsed) throw new Error(`"${name}" is not a value of a report, expected e.g. sum(Amount)`)
    return { name, ...parsed }
  })
  const fields = [...groupBy, ...stackBy].map((name) => ({ name, ...parseReportField(name) }))
  if (options.fields) {
    const known = new Set(options.fields.map((f) => f.toLocaleLowerCase()))
    const missing: string | undefined = [
      ...fields.map((f) => f.field),
      ...values.map((v) => v.field),
    ]
      .filter((f): f is string => !!f)
      .find((f) => !known.has(f.toLocaleLowerCase()))
    if (missing) throw new Error(`The field "${missing}" does not exist`)
  }
  const rawOf = (record: any, f: { field: string; part?: DatePart }): unknown => {
    const v: unknown = getValue(record, f.field)
    return f.part ? datePartOf(v, f.part) : v === undefined || v === '' ? null : v
  }
  const labelOf = (f: { field: string; part?: DatePart }, raw: unknown): unknown =>
    f.part || raw === null ? raw : (options.labelOf?.(f.field, raw) ?? raw)
  const groupFields = fields.slice(0, groupBy.length)
  const stackFields = fields.slice(groupBy.length)

  type Group = { raw: unknown[]; stacks: Map<string, any[]> }
  const groups = new Map<string, Group>()
  const stacks = new Map<string, { raw: unknown[]; labels: string[] }>()
  const groupOf = (raw: unknown[]): Group => {
    const id: string = JSON.stringify(raw)
    let group = groups.get(id)
    if (!group) groups.set(id, (group = { raw, stacks: new Map() }))
    return group
  }
  for (const record of records) {
    const group: Group = groupOf(groupFields.map((f) => rawOf(record, f)))
    const rawStack: unknown[] = stackFields.map((f) => rawOf(record, f))
    const stackId: string = JSON.stringify(rawStack)
    if (!stacks.has(stackId)) {
      stacks.set(stackId, {
        raw: rawStack,
        labels: rawStack.map((r, i) => String(labelOf(stackFields[i], r) ?? '-')),
      })
    }
    const list: any[] | undefined = group.stacks.get(stackId)
    if (list) list.push(record)
    else group.stacks.set(stackId, [record])
  }
  // without group by there is one row, also for no records
  if (groupBy.length == 0) groupOf([])

  const part: DatePart | undefined = groupFields.length == 1 ? groupFields[0].part : undefined
  if (part && options.fillPeriods !== false) {
    const periods: string[] = Array.from(groups.values())
      .map((g) => g.raw[0] as string | null)
      .filter((p): p is string => p !== null)
      .sort()
    let period: string | undefined = periods[0]
    // far apart (a wrong date like year 0001): no filling
    for (let i = 0; period && period < periods[periods.length - 1] && i < 1000; i++) {
      groupOf([period])
      period = datePartOf(periodStart(period, part, 1), part) ?? undefined
    }
  }

  const byRaw = (a: { raw: unknown[] }, b: { raw: unknown[] }): number => {
    for (let i = 0; i < a.raw.length; i++) {
      const c: number = compareRaw(a.raw[i], b.raw[i])
      if (c != 0) return c
    }
    return 0
  }
  const sortedStacks = Array.from(stacks.entries()).sort((a, b) => byRaw(a[1], b[1]))
  return Array.from(groups.values())
    .sort(byRaw)
    .map((group) => {
      const row: ReportRow = {}
      const columnStacks = new Map<string, unknown[]>()
      groupFields.forEach((f, i) => (row[f.name] = labelOf(f, group.raw[i])))
      for (const v of values) {
        if (stackFields.length == 0) {
          row[v.name] = aggregate(group.stacks.get('[]') ?? [], v)
        } else {
          for (const [id, stack] of sortedStacks) {
            const column: string = stackKey(v.name, stack.labels)
            row[column] = aggregate(group.stacks.get(id) ?? [], v)
            columnStacks.set(column, stack.raw)
          }
        }
      }
      rowKeys.set(row, group.raw)
      rowStacks.set(row, columnStacks)
      return row
    })
}

/** sorts result rows: "City", "^sum(Amount)" (descending); a stacked value is sorted by its total */
export function sortReportRows(rows: ReportRow[], sortedBy: string[]): ReportRow[] {
  const sorting = sortedBy
    .filter((s) => !!s && s != '^')
    .map((s) => (s.startsWith('^') ? { key: s.slice(1), sign: -1 } : { key: s, sign: 1 }))
  if (sorting.length == 0) return rows
  const valueOf = (row: ReportRow, key: string): unknown => {
    if (key in row) return row[key]
    const parts: string[] = Object.keys(row).filter((k) => k.startsWith(key + '('))
    return parts.length ? parts.reduce((sum, k) => sum + (Number(row[k]) || 0), 0) : null
  }
  const empty = (v: unknown): boolean => v === null || v === undefined
  return [...rows].sort((a, b) => {
    for (const s of sorting) {
      const av: unknown = valueOf(a, s.key)
      const bv: unknown = valueOf(b, s.key)
      // empty values stay at the end in both directions
      const c: number = compareRaw(av, bv) * (empty(av) || empty(bv) ? 1 : s.sign)
      if (c != 0) return c
    }
    return 0
  })
}

/**
 * The filter for the records behind a result row, e.g. to show them in a table when a bar is clicked.
 * null: the row does not come from `evaluateReport` / `DataSourceReportService`.
 */
export function reportRowFilter(
  row: ReportRow | null | undefined,
  groupBy: string[],
  /** only the records of this column, e.g. "sum(Amount)(Paid)" */
  stack?: { stackBy: string[]; column: string },
): LogicalExpression | null {
  const raw: unknown[] | undefined = row ? rowKeys.get(row) : undefined
  if (!raw || raw.length != groupBy.length) return null
  const stackRaw: unknown[] = (stack && rowStacks.get(row!)?.get(stack.column)) ?? []
  const names: string[] = [...groupBy, ...(stackRaw.length ? stack!.stackBy : [])]
  const values: unknown[] = [...raw, ...stackRaw]
  const predicates: FieldPredicate[] = names.flatMap((name, i) => {
    const { field, part } = parseReportField(name)
    const predicate = (operator: string, value: unknown): FieldPredicate =>
      ({ fieldName: field, operator, valueSerialized: JSON.stringify(value) }) as FieldPredicate
    if (!part || values[i] === null) return [predicate(FieldOperators.Equal, values[i])]
    const period: string = String(values[i])
    return [
      predicate(FieldOperators.GreaterOrEqual, periodStart(period, part)),
      predicate(FieldOperators.Less, periodStart(period, part, 1)),
    ]
  })
  return { matchAll: true, negate: false, predicates, subTree: [] }
}
