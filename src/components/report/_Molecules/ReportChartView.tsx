import React, { useMemo } from 'react'
import {
  AreaChart,
  BarChart,
  BarChartProps,
  LineChart,
  LineChartProps,
} from '../../../charts/CartesianCharts'
import PieChart, { PieChartProps } from '../../../charts/PieChart'
import { ChartFrameProps } from '../../../charts/ChartFrame'
import {
  CHART_COLOR_COUNT,
  ChartFormat,
  ChartPoint,
  ChartReferenceLine,
  ChartSeries,
  toChartNumber,
} from '../../../charts/chartModel'
import { EmptyState } from '../../../controls/LayoutBits'
import { ReportChartDefinition } from '../ReportDefinition'
import { parseReportValue, stackKey } from '../reportEvaluation'
import {
  describeReportKey,
  FieldLabels,
  formatReportField,
  getReportSeries,
  stackLabelOf,
} from '../ReportUtils'

const CATEGORY = '__category'
const TOTAL = '__total'
const INDEX = '__index'
const OTHER = 'Other'

/** the format of a report value: values named "...duration..." are milliseconds (convention of the reports) */
export function reportValueFormat(name: string): ChartFormat {
  return { type: name.toLocaleLowerCase().includes('duration') ? 'duration' : 'number' }
}

export interface ReportChartOptions {
  /** format of the values (default: numbers, durations by name) */
  format?: ChartFormat
  /** limits, targets, averages (not for pies) */
  referenceLines?: ChartReferenceLine[]
  /** bars: the value at the end of the bars */
  valueLabels?: boolean
  /** lines and areas */
  curve?: LineChartProps['curve']
  /** lines and areas: markers at all points */
  dots?: boolean
  /** pies: more slices are folded into "Other" */
  maxSlices?: number
  /** middle of a donut (default: the total) */
  centerLabel?: React.ReactNode
}

export interface ReportChartViewProps extends ReportChartOptions, ChartFrameProps {
  /** rows of the report service: the group by fields and one column per value (and stack) */
  data: { [key: string]: any }[]
  report: Pick<ReportChartDefinition, 'type'> & Partial<ReportChartDefinition>
  legend?: boolean
  xAxis?: boolean
  yAxis?: boolean
  /** labels of the fields */
  fieldLabels?: FieldLabels
  /** `record` of the point is the row of `data` */
  onSelect?: (point: ChartPoint) => void
}

/** Draws the result of a report with the chart components. */
const ReportChartView: React.FC<ReportChartViewProps> = ({
  data,
  report,
  legend = true,
  xAxis = true,
  yAxis = true,
  fieldLabels,
  onSelect,
  format: formatProp,
  referenceLines,
  valueLabels,
  curve,
  dots,
  maxSlices,
  centerLabel,
  ...frameProps
}) => {
  const { type, prefixToRemove } = report
  const groupBy: string[] = report.groupBy ?? []
  const stackBy: string[] = report.stackBy ?? []
  const stacked: boolean = stackBy.length > 0
  const definitionKey: string = JSON.stringify([
    groupBy,
    stackBy,
    report.reportValues,
    prefixToRemove,
  ])

  const { rows, groups } = useMemo(() => {
    const found = getReportSeries(data, groupBy, stackBy, report.reportValues ?? [])
    const totalOf = (d: any, keys: string[]): number =>
      keys.reduce((sum, k) => sum + (toChartNumber(d[k]) ?? 0), 0)
    // more stacks than colors: the small ones become "Other" (only for values that can be added)
    const folded = found.map((g) => {
      const fn = parseReportValue(g.reportValue)?.fn
      if (g.keys.length <= CHART_COLOR_COUNT || (fn != 'count' && fn != 'sum'))
        return { ...g, rest: [] as string[] }
      const sizes = new Map(
        g.keys.map((k) => [k, data.reduce((sum, d) => sum + (toChartNumber(d[k]) ?? 0), 0)]),
      )
      const largest = new Set(
        [...g.keys].sort((a, b) => sizes.get(b)! - sizes.get(a)!).slice(0, CHART_COLOR_COUNT - 1),
      )
      return {
        ...g,
        keys: g.keys.filter((k) => largest.has(k)),
        rest: g.keys.filter((k) => !largest.has(k)),
      }
    })
    const all: string[] = folded[0] ? [...folded[0].keys, ...folded[0].rest] : []
    return {
      groups: folded,
      rows: data.map((d, index) => {
        const label: string = groupBy.map((g) => formatReportField(g, d[g])).join(' / ')
        const row: any = {
          ...d,
          [INDEX]: index,
          [CATEGORY]:
            (prefixToRemove ? label.replace(prefixToRemove, '') : label) ||
            (groupBy.length ? '(empty)' : 'Total'),
          // pies have one value per slice: the first report value, summed over its stacks
          [TOTAL]: totalOf(d, all),
        }
        for (const g of folded)
          if (g.rest.length) row[stackKey(g.reportValue, [OTHER])] = totalOf(d, g.rest)
        return row
      }),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, definitionKey])

  const series: ChartSeries[] = groups.flatMap((g) => {
    const valueLabel: string = describeReportKey(g.reportValue, fieldLabels)
    const common = {
      format: formatProp ?? reportValueFormat(g.reportValue),
      stack:
        stacked && !report.sideBySide && (type == 'Bar' || type == 'Area')
          ? g.reportValue
          : undefined,
    }
    const keys: ChartSeries[] = g.keys.map((key) => {
      const stack: string | undefined = stackLabelOf(key, g.reportValue)
      return {
        key,
        label: !stack ? valueLabel : groups.length > 1 ? `${stack}: ${valueLabel}` : stack,
        ...common,
      }
    })
    if (g.rest.length)
      keys.push({
        key: stackKey(g.reportValue, [OTHER]),
        label: groups.length > 1 ? `${OTHER}: ${valueLabel}` : OTHER,
        color: 'muted',
        ...common,
      })
    return keys
  })
  const format: ChartFormat = formatProp ?? reportValueFormat(groups[0]?.reportValue ?? '')
  const categoryLabel: string =
    groupBy.map((g) => describeReportKey(g, fieldLabels)).join(' / ') || 'Group'
  const frame: ChartFrameProps = {
    ...frameProps,
    height: frameProps.height ?? '100%',
    'aria-label':
      frameProps['aria-label'] ?? (frameProps.title ? undefined : report.name || 'Report'),
  }
  // the row of the caller, not the enriched one
  const select = onSelect
    ? (p: ChartPoint) => onSelect({ ...p, record: p.record && data[p.record[INDEX]] })
    : undefined

  if (type == 'Table') {
    return (
      <div className='flex h-full w-full items-center justify-center'>
        <EmptyState
          size='small'
          title='This report is a table'
          description='Choose a chart type to show it as a chart.'
        />
      </div>
    )
  }
  if (type == 'Pie' || type == 'Donut') {
    const pie: Partial<PieChartProps> = { maxSlices, format, legend, centerLabel }
    return (
      <PieChart
        {...frame}
        {...pie}
        data={rows}
        categoryKey={CATEGORY}
        categoryLabel={categoryLabel}
        valueKey={TOTAL}
        valueLabel={describeReportKey(groups[0]?.reportValue ?? 'count(1)', fieldLabels)}
        donut={type == 'Donut'}
        onSelect={select}
      />
    )
  }
  const common = {
    ...frame,
    data: rows,
    categoryKey: CATEGORY,
    categoryLabel,
    series,
    format,
    legend: legend && series.length > 1,
    referenceLines,
    onSelect: select,
  }
  const lines = { categoryAxis: xAxis, valueAxis: yAxis, curve, dots }
  if (type == 'Line') return <LineChart {...common} {...lines} />
  if (type == 'Area') return <AreaChart {...common} {...lines} />
  // stored reports: `horizontal` means that the categories are on the horizontal axis (columns)
  const columns: boolean = !!report.horizontal
  const orientation: BarChartProps['orientation'] = columns ? 'vertical' : 'horizontal'
  return (
    <BarChart
      {...common}
      orientation={orientation}
      valueLabels={valueLabels}
      categoryAxis={columns ? xAxis : yAxis}
      valueAxis={columns ? yAxis : xAxis}
    />
  )
}

export default ReportChartView
