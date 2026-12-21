import { LogicalExpression } from 'fusefx-repositorycontract'
import { SchemaColumn } from '../../binding/schemaColumns'
import { formatCellValue } from '../../controls/dataTableModel'
import { beautifyPascalCase } from '../../utils/StringUtils'
import { ReportResult } from './IReportService'
import { formatPeriod, parseReportField, parseReportValue } from './reportEvaluation'

/** the filter without unfinished conditions (no field or operator); undefined: nothing to filter */
export function cleanReportFilter(
  filter: LogicalExpression | null | undefined,
): LogicalExpression | undefined {
  if (!filter) return undefined
  const predicates = (filter.predicates ?? []).filter((p) => !!p.fieldName && !!p.operator)
  const subTree = (filter.subTree ?? [])
    .map(cleanReportFilter)
    .filter((e): e is LogicalExpression => !!e)
  return predicates.length + subTree.length == 0 ? undefined : { ...filter, predicates, subTree }
}

/** label of each field: the header of its table column, e.g. "Customer" for "CustomerId" */
export type FieldLabels = { [fieldName: string]: string }

export function fieldLabelsOf(columns: SchemaColumn[]): FieldLabels {
  return Object.fromEntries(columns.map((c) => [c.fieldName, c.headerText ?? c.fieldName]))
}

const FUNCTION_LABELS = { count: 'Count', sum: 'Sum', avg: 'Average', min: 'Min', max: 'Max' }

/** "sum(Amount)" -> "Sum of Amount", "month(OrderDate)" -> "Order Date (month)", "CityId" -> "City" */
export function describeReportKey(key: string, labels: FieldLabels = {}): string {
  const labelOf = (field: string): string => {
    const name = Object.keys(labels).find((l) => l.toLocaleLowerCase() == field.toLocaleLowerCase())
    return name ? labels[name] : beautifyPascalCase(field)
  }
  const value = parseReportValue(key)
  if (value) {
    return value.field
      ? `${FUNCTION_LABELS[value.fn]} of ${labelOf(value.field)}`
      : FUNCTION_LABELS.count
  }
  const { field, part } = parseReportField(key)
  if (part) return `${labelOf(field)} (${part})`
  // an own expression of a backend service
  return /^\w+$/.test(key) ? labelOf(key) : key
}

/** "sum(Amount)(Paid)(2026)" -> "Paid / 2026"; undefined: not stacked */
export function stackLabelOf(key: string, reportValue: string): string | undefined {
  if (!key.startsWith(reportValue + '(')) return undefined
  return key
    .slice(reportValue.length + 1, -1)
    .split(')(')
    .join(' / ')
}

/** a group by value as text: periods in the language of the user, empty values as "(empty)" */
export function formatReportField(name: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '(empty)'
  const { part } = parseReportField(name)
  if (part) return formatPeriod(value, part)
  if (typeof value == 'string' && /^\d{4}-\d{2}-\d{2}(T|$)/.test(value))
    return formatCellValue(value, /T(?!00:00:00)/.test(value) ? 'datetime' : 'date')
  return String(value)
}

/** what a reader must know about an incomplete result */
export function describeIncomplete(
  result: ReportResult | null | undefined,
  options: { limited?: boolean } = {},
): string | undefined {
  if (!result) return undefined
  const n = (x: number): string => x.toLocaleString()
  const notes: string[] = []
  const { loadedRecords: loaded, totalRecords: total } = result
  if (loaded !== undefined && total !== undefined && loaded < total)
    notes.push(`Incomplete: only ${n(loaded)} of ${n(total)} records were evaluated.`)
  if (options.limited && result.page?.length < result.totalCount)
    notes.push(`${n(result.page.length)} of ${n(result.totalCount)} groups are shown.`)
  return notes.length ? notes.join(' ') : undefined
}

/**
 * The value columns of a report result, per report value. With `stackBy` the service returns one column per
 * stack, named "sum(Amount)(Paid)"; without report values it returns a count.
 */
export function getReportSeries(
  data: { [key: string]: any }[],
  groupBy: string[],
  stackBy: string[],
  reportValues: string[],
): { reportValue: string; keys: string[] }[] {
  // all rows: a stack may be missing in the first one
  const columns: string[] = [...new Set((data ?? []).flatMap((d) => Object.keys(d)))].filter(
    (k) => !groupBy.includes(k) && !stackBy.includes(k),
  )
  if (reportValues.length == 0) return columns.map((k) => ({ reportValue: k, keys: [k] }))
  return reportValues
    .map((rv) => ({
      reportValue: rv,
      keys: columns.filter((k) => k == rv || k.startsWith(rv + '(')),
    }))
    .filter((g) => g.keys.length > 0)
}

export function getTimeSpanString(durationInMs: number) {
  const h = Math.floor(durationInMs / (60 * 60 * 1000))
  const remainingM = durationInMs - h * 60 * 60 * 1000
  const m = Math.floor(remainingM / (60 * 1000))
  const remainingS = durationInMs - h * 60 * 60 * 1000 - m * 60 * 1000
  const s = Math.floor(remainingS / 1000)
  const remainingMs = durationInMs - h * 60 * 60 * 1000 - m * 60 * 1000 - s * 1000
  const ms = Math.floor(remainingMs)
  if (h > 0) {
    return `${h}h ${m}m ${s}s ${ms}ms`
  }
  if (m > 0) {
    return `${m}m ${s}s ${ms}ms`
  }
  if (s > 0) {
    return `${s}s ${ms}ms`
  }
  return `${ms}ms`
}
