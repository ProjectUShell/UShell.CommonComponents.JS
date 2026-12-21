import React, { useMemo } from 'react'
import { AreaChart, BarChart, LineChart } from '../../../charts/CartesianCharts'
import PieChart from '../../../charts/PieChart'
import { ChartFormat, ChartSeries, toChartNumber } from '../../../charts/chartModel'
import { EmptyState } from '../../../controls/LayoutBits'
import { ReportChartDefinition } from '../ReportDefinition'
import { getReportSeries } from '../ReportUtils'

const CATEGORY = '__category'
const TOTAL = '__total'

/** the format of a report value: values named "...duration..." are milliseconds (convention of the reports) */
export function reportValueFormat(name: string): ChartFormat {
  return { type: name.toLocaleLowerCase().includes('duration') ? 'duration' : 'number' }
}

export interface ReportChartViewProps {
  /** rows of the report service: the group by fields and one column per value (and stack) */
  data: { [key: string]: any }[]
  report: Pick<ReportChartDefinition, 'type'> & Partial<ReportChartDefinition>
  legend?: boolean
  xAxis?: boolean
  yAxis?: boolean
}

/** Draws the result of a report with the chart components. */
const ReportChartView: React.FC<ReportChartViewProps> = ({
  data,
  report,
  legend = true,
  xAxis = true,
  yAxis = true,
}) => {
  const { type, prefixToRemove } = report
  const groupBy: string[] = report.groupBy ?? []
  const stackBy: string[] = report.stackBy ?? []
  const groups = useMemo(
    () => getReportSeries(data, groupBy, stackBy, report.reportValues ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, JSON.stringify([groupBy, stackBy, report.reportValues])],
  )
  const rows = useMemo(
    () =>
      data.map((d) => {
        const label: string = groupBy.map((g) => String(d[g] ?? '')).join(' / ')
        const first: string[] = groups[0]?.keys ?? []
        return {
          ...d,
          [CATEGORY]:
            (prefixToRemove ? label.replace(prefixToRemove, '') : label) ||
            (groupBy.length ? '(empty)' : 'Total'),
          // pies have one value per slice: the first report value, summed over its stacks
          [TOTAL]: first.reduce((sum, k) => sum + (toChartNumber(d[k]) ?? 0), 0),
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, groups, prefixToRemove],
  )
  const stacked: boolean = stackBy.length > 0
  const series: ChartSeries[] = groups.flatMap((g) =>
    g.keys.map((key) => ({
      key,
      format: reportValueFormat(g.reportValue),
      stack: stacked && (type == 'Bar' || type == 'Area') ? g.reportValue : undefined,
    })),
  )
  const format: ChartFormat = reportValueFormat(groups[0]?.reportValue ?? '')
  const categoryLabel: string = groupBy.join(' / ') || 'Group'
  const frame = { height: '100%', tableToggle: false, 'aria-label': report.name || 'Report' }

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
    return (
      <PieChart
        {...frame}
        data={rows}
        categoryKey={CATEGORY}
        categoryLabel={categoryLabel}
        valueKey={TOTAL}
        valueLabel={groups[0]?.reportValue}
        donut={type == 'Donut'}
        format={format}
        legend={legend}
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
  }
  if (type == 'Line') return <LineChart {...common} categoryAxis={xAxis} valueAxis={yAxis} />
  if (type == 'Area') return <AreaChart {...common} categoryAxis={xAxis} valueAxis={yAxis} />
  // stored reports: `horizontal` means that the categories are on the horizontal axis (columns)
  const columns: boolean = !!report.horizontal
  return (
    <BarChart
      {...common}
      orientation={columns ? 'vertical' : 'horizontal'}
      categoryAxis={columns ? xAxis : yAxis}
      valueAxis={columns ? yAxis : xAxis}
    />
  )
}

export default ReportChartView
