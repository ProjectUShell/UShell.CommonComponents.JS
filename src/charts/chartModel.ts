import { DataTableColumnType, formatCellValue } from '../controls/dataTableModel'

/** how values are formatted: the types of DataTable columns, and 'duration' (milliseconds) */
export type ChartValueType = DataTableColumnType | 'duration'

export interface ChartFormat {
  type?: ChartValueType
  /** currency of type 'currency' (default EUR) */
  currency?: string
  /** default: the locale of the browser */
  locale?: string
  formatOptions?: Intl.NumberFormatOptions & Intl.DateTimeFormatOptions
}

/** color of a series: slot 1..8 of the palette, 'primary' (product color), 'muted' or any css color */
export type ChartColor = number | 'primary' | 'muted' | (string & {})

export interface ChartSeries {
  /** property of the records with the value */
  key: string
  /** default: the key */
  label?: string
  /** default: the palette slot of its position - set it explicitly when series come and go */
  color?: ChartColor
  /** series with the same stack are stacked (default: `stacked` of the chart) */
  stack?: string
  /** own format of this series (default: the format of the chart) */
  format?: ChartFormat
}

/** a line for a limit, target or average */
export interface ChartReferenceLine {
  value: number
  label: string
}

/** a clicked point / bar / slice */
export interface ChartPoint<T = any> {
  category: unknown
  seriesKey: string
  value: number | null
  /** the record of the category (undefined for "Other") */
  record?: T
}

/** number of distinguishable colors - further series are muted, slices are folded into "Other" */
export const CHART_COLOR_COUNT = 8

export function chartColor(color: ChartColor | undefined, index: number): string {
  if (color === 'primary') return 'var(--us-primary)'
  if (color === 'muted') return 'var(--us-fg-subtle)'
  if (typeof color == 'string') return color
  const slot: number = color ?? index + 1
  // never cycled: a repeated color would look like the same series
  return slot >= 1 && slot <= CHART_COLOR_COUNT ? `var(--us-chart-${slot})` : 'var(--us-fg-subtle)'
}

export function toChartNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n: number = typeof value == 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}

/** milliseconds as text: 3725000 -> "1h 2m 5s"; milliseconds only below one second */
export function formatDuration(ms: number): string {
  let rest: number = Math.round(Math.abs(ms))
  if (rest == 0) return '0'
  const parts: string[] = []
  const units: [string, number][] = [
    ['h', 3600000],
    ['m', 60000],
    ['s', 1000],
    ['ms', 1],
  ]
  for (const [unit, size] of units) {
    const n: number = Math.floor(rest / size)
    rest -= n * size
    if (n > 0 && !(unit == 'ms' && parts.length > 0)) parts.push(n + unit)
  }
  return (ms < 0 ? '-' : '') + parts.join(' ')
}

export function formatChartValue(value: unknown, format?: ChartFormat): string {
  if (value === null || value === undefined || value === '') return ''
  if (format?.type == 'duration') {
    const n: number | null = toChartNumber(value)
    return n === null ? String(value) : formatDuration(n)
  }
  return formatCellValue(value, format?.type ?? (typeof value == 'number' ? 'number' : 'text'), {
    locale: format?.locale,
    currency: format?.currency,
    formatOptions: format?.formatOptions,
  })
}

/** axis ticks and tiles: 12,900 -> "12.9K"; in full below 10,000 */
export function formatCompactValue(value: number, format?: ChartFormat): string {
  if (format?.type == 'duration') return formatDuration(value)
  if (format?.type == 'percent') return formatChartValue(value, format)
  const digits: Intl.NumberFormatOptions =
    Math.abs(value) >= 10000
      ? { notation: 'compact', maximumFractionDigits: 1 }
      : { minimumFractionDigits: 0, maximumFractionDigits: 2 }
  const currency: Intl.NumberFormatOptions =
    format?.type == 'currency' ? { style: 'currency', currency: format.currency || 'EUR' } : {}
  const compact = new Intl.NumberFormat(format?.locale, { ...currency, ...digits })
  // some languages have no short form for thousands (German): then without decimals, not "26.076,8 €"
  if (
    Math.abs(value) >= 10000 &&
    !compact.formatToParts(value).some((part) => part.type == 'compact')
  )
    return new Intl.NumberFormat(format?.locale, {
      ...currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  return compact.format(value)
}

const DURATION_STEPS: number[] = [1, 2, 5, 10, 15, 30]
  .map((n) => n * 1000)
  .concat([1, 2, 5, 10, 15, 30].map((n) => n * 60000))
  .concat([1, 2, 3, 6, 12, 24].map((n) => n * 3600000))

/** round axis values that include zero and enclose min and max: 482 -> 0, 100, ... 500 */
export function niceTicks(min: number, max: number, duration?: boolean): number[] {
  const low: number = Math.min(0, min)
  const high: number = Math.max(0, max)
  if (low == high) return [0, 1]
  const raw: number = (high - low) / 5
  const power: number = Math.pow(10, Math.floor(Math.log10(raw)))
  const step: number =
    (duration && raw >= 500 && DURATION_STEPS.find((d) => d >= raw)) ||
    [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= raw * 0.9999)!
  const first: number = Math.floor(low / step + 1e-9)
  const last: number = Math.ceil(high / step - 1e-9)
  // toPrecision: 3 * 0.1 is 0.30000000000000004
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toPrecision(12)),
  )
}

export interface PieSlice<T = any> {
  category: unknown
  label: string
  value: number
  share: number
  color: string
  record?: T
}

export interface PieSliceOptions {
  maxSlices?: number
  sort?: boolean
  otherLabel?: string
  categoryFormat?: ChartFormat
  colors?: { [category: string]: ChartColor }
}

/**
 * The slices of a pie: missing, zero and negative values are left out; with more than `maxSlices` the
 * smallest ones are folded into "Other". Colors follow the position in the data, not the rank.
 */
export function pieSlices<T = any>(
  data: T[],
  categoryKey: string,
  valueKey: string,
  options: PieSliceOptions = {},
): PieSlice<T>[] {
  const max: number = Math.max(2, Math.min(options.maxSlices ?? 6, CHART_COLOR_COUNT))
  const all = data
    .map((record: any) => ({
      category: record[categoryKey] as unknown,
      value: toChartNumber(record[valueKey]) ?? 0,
      record: record as T,
    }))
    .filter((s) => s.value > 0)
  const total: number = all.reduce((sum, s) => sum + s.value, 0)
  const largest = new Set(
    all.length > max ? [...all].sort((a, b) => b.value - a.value).slice(0, max - 1) : all,
  )
  const slices: PieSlice<T>[] = all
    .filter((s) => largest.has(s))
    .map((s, index) => ({
      category: s.category,
      label: formatChartValue(s.category, options.categoryFormat) || '(empty)',
      value: s.value,
      share: s.value / total,
      color: chartColor(options.colors?.[String(s.category)], index),
      record: s.record,
    }))
  if (options.sort !== false) slices.sort((a, b) => b.value - a.value)
  const other: number = all.filter((s) => !largest.has(s)).reduce((sum, s) => sum + s.value, 0)
  if (other > 0) {
    slices.push({
      category: null,
      label: options.otherLabel ?? 'Other',
      value: other,
      share: other / total,
      color: chartColor('muted', 0),
    })
  }
  return slices
}
