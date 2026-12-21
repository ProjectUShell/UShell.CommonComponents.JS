import React, { useMemo, useState } from 'react'
import {
  Area,
  AreaChart as RArea,
  Bar,
  BarChart as RBar,
  CartesianGrid,
  LabelList,
  Line,
  LineChart as RLine,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import DataTable from '../controls/DataTable'
import { DataTableColumn } from '../controls/dataTableModel'
import { ChartFrame, ChartFrameProps, ChartLegend, ChartTooltipPanel } from './ChartFrame'
import {
  chartColor,
  ChartFormat,
  ChartPoint,
  ChartReferenceLine,
  ChartSeries,
  formatChartValue,
  formatCompactValue,
  niceTicks,
  toChartNumber,
} from './chartModel'

/** props of BarChart, LineChart and AreaChart */
export interface CartesianChartProps<T = any> extends ChartFrameProps {
  data: T[]
  /** property with the category */
  categoryKey: string
  /** header of the category in the table view (default: the key) */
  categoryLabel?: string
  /** the series; a string is a series with this key */
  series: (ChartSeries | string)[]
  /** format of the values */
  format?: ChartFormat
  /** format of the categories, e.g. `{ type: 'date' }` */
  categoryFormat?: ChartFormat
  /** default: with two or more series */
  legend?: boolean
  /** a legend entry hides / shows its series (default true) */
  legendToggle?: boolean
  /** default true */
  categoryAxis?: boolean
  /** default true */
  valueAxis?: boolean
  /** default true */
  grid?: boolean
  /** limits, targets, averages */
  referenceLines?: ChartReferenceLine[]
  /** a click on a bar / point */
  onSelect?: (point: ChartPoint<T>) => void
}

export interface BarChartProps<T = any> extends CartesianChartProps<T> {
  /** 'vertical' (default): columns; 'horizontal': bars - for long labels and rankings */
  orientation?: 'vertical' | 'horizontal'
  /** all series on top of each other (single stacks: `stack` of the series) */
  stacked?: boolean
  /** the value at the end of the bars (not when stacked) */
  valueLabels?: boolean
}

export interface LineChartProps<T = any> extends CartesianChartProps<T> {
  curve?: 'linear' | 'smooth' | 'step'
  /** markers at all points (default: only at the hovered one) */
  dots?: boolean
  /** draws the line across missing values */
  connectNulls?: boolean
}

export interface AreaChartProps<T = any> extends LineChartProps<T> {
  /** all series on top of each other: parts of a total */
  stacked?: boolean
}

const tick = { fill: 'var(--us-fg-muted)', fontSize: 12 }
const curves = { linear: 'linear', smooth: 'monotone', step: 'stepAfter' } as const

const CartesianChart: React.FC<
  Omit<BarChartProps & AreaChartProps, never> & { kind: 'bar' | 'line' | 'area' }
> = ({
  kind,
  data,
  categoryKey,
  categoryLabel,
  series: seriesProp,
  format,
  categoryFormat,
  legend,
  legendToggle = true,
  categoryAxis = true,
  valueAxis = true,
  grid = true,
  referenceLines = [],
  onSelect,
  orientation = 'vertical',
  stacked = false,
  valueLabels = false,
  curve = 'linear',
  dots = false,
  connectNulls = false,
  ...frame
}) => {
  const [hidden, setHidden] = useState<string[]>([])
  // slot: the plot row holds the values by position (report columns like "sum(a.b)" are no valid paths);
  // the color belongs to the series: hiding one must not repaint the others
  const series = seriesProp.map((s, i) => {
    const own: ChartSeries = typeof s == 'string' ? { key: s } : s
    return {
      key: own.key,
      slot: 'v' + i,
      label: own.label ?? own.key,
      color: chartColor(own.color, i),
      format: own.format ?? format,
      stack: own.stack ?? (stacked ? 'stack' : undefined),
    }
  })
  const visible = series.filter((s) => !hidden.includes(s.key))
  const horizontal: boolean = kind == 'bar' && orientation == 'horizontal'
  const seriesKeys: string = JSON.stringify(series.map((s) => s.key))
  const categoryFormatKey: string = JSON.stringify(categoryFormat)

  const rows = useMemo(
    () =>
      data.map((record: any, index) => {
        const row: any = {
          __index: index,
          __category: formatChartValue(record[categoryKey], categoryFormat),
        }
        series.forEach((s) => (row[s.slot] = toChartNumber(record[s.key])))
        return row
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, categoryKey, categoryFormatKey, seriesKeys],
  )

  const select = (key: string, index: number) => {
    const record: any = data[index]
    if (!record) return
    onSelect?.({
      category: record[categoryKey],
      seriesKey: key,
      value: toChartNumber(record[key]),
      record,
    })
  }

  const renderTooltip = ({ active, payload }: any) => {
    const row: any = active ? payload?.[0]?.payload : undefined
    if (!row) return null
    return (
      <ChartTooltipPanel
        title={row.__category}
        rows={[
          ...visible.map((s) => ({
            key: s.key,
            label: s.label,
            color: s.color,
            value: formatChartValue(row[s.slot], s.format),
          })),
          ...referenceLines.map((r) => ({
            key: 'ref:' + r.label,
            label: r.label,
            value: formatChartValue(r.value, format),
          })),
        ]}
      />
    )
  }

  // the ends of all bars and points: the parts of a stack add up, separately above and below zero
  const ends: number[] = referenceLines.map((r) => r.value)
  for (const row of rows) {
    const sums: { [stack: string]: number } = {}
    for (const s of visible) {
      const value: number = row[s.slot] ?? 0
      const id: string = (s.stack ?? s.slot) + (value < 0 ? '-' : '+')
      sums[id] = (sums[id] ?? 0) + value
    }
    ends.push(...Object.values(sums))
  }
  const min: number = ends.reduce((a, b) => Math.min(a, b), 0)
  const max: number = ends.reduce((a, b) => Math.max(a, b), 0)
  const ticks: number[] = niceTicks(min, max, format?.type == 'duration')
  const hasNegative: boolean = min < 0
  // by index: records with the same category label stay separate
  const categoryProps = {
    dataKey: '__index',
    tickFormatter: (i: any) => rows[Number(i)]?.__category ?? '',
    tick,
    // with negative values the line is at zero, not at the edge
    axisLine: hasNegative ? false : { stroke: 'var(--us-border-strong)' },
    tickLine: false,
    hide: !categoryAxis,
  }
  const valueProps = {
    ticks,
    domain: [ticks[0], ticks[ticks.length - 1]],
    interval: 0 as const,
    tickFormatter: (v: any) => formatCompactValue(Number(v), format),
    tick,
    axisLine: false,
    tickLine: false,
    hide: !valueAxis,
  }
  const common = [
    grid && (
      <CartesianGrid
        key='grid'
        stroke='var(--us-border)'
        horizontal={!horizontal}
        vertical={horizontal}
      />
    ),
    horizontal ? (
      <XAxis key='x' type='number' {...valueProps} />
    ) : (
      <XAxis
        key='x'
        type='category'
        minTickGap={12}
        interval='equidistantPreserveStart'
        {...categoryProps}
      />
    ),
    horizontal ? (
      <YAxis key='y' type='category' width='auto' {...categoryProps} />
    ) : (
      <YAxis key='y' type='number' width='auto' {...valueProps} />
    ),
    <Tooltip
      key='tooltip'
      content={renderTooltip}
      isAnimationActive={false}
      cursor={
        kind == 'bar'
          ? { fill: 'var(--us-hover)', fillOpacity: 0.6, stroke: 'none' }
          : { stroke: 'var(--us-border-strong)' }
      }
    />,
    hasNegative && (
      <ReferenceLine
        key='zero'
        {...(horizontal ? { x: 0 } : { y: 0 })}
        stroke='var(--us-border-strong)'
      />
    ),
    ...referenceLines.map((r) => (
      <ReferenceLine
        key={'ref:' + r.label}
        {...(horizontal ? { x: r.value } : { y: r.value })}
        stroke='var(--us-fg-muted)'
        strokeWidth={1.5}
        strokeDasharray='6 4'
        label={{
          value: `${r.label} ${formatCompactValue(r.value, format)}`,
          position: horizontal ? 'top' : 'insideBottomRight',
          fill: 'var(--us-fg-muted)',
          fontSize: 11,
          // readable on top of a bar
          style: { paintOrder: 'stroke', stroke: 'var(--us-surface)', strokeWidth: 4 },
        }}
      />
    )),
  ]
  const margin = {
    top: referenceLines.length > 0 || valueLabels ? 20 : 8,
    // lines end at the edge: room for half of the last category
    right: valueLabels && horizontal ? 48 : kind != 'bar' && categoryAxis ? 28 : 12,
    bottom: 0,
    left: 0,
  }
  const clickable: React.CSSProperties | undefined = onSelect ? { cursor: 'pointer' } : undefined
  const lineProps = (s: (typeof series)[number]) => ({
    dataKey: s.slot,
    name: s.label,
    type: curves[curve],
    stroke: s.color,
    strokeWidth: 2,
    connectNulls,
    isAnimationActive: false,
    // a single point has no line: always show it
    dot:
      dots || rows.length == 1
        ? { r: 4, fill: s.color, fillOpacity: 1, stroke: 'var(--us-surface)', strokeWidth: 2 }
        : false,
    activeDot: {
      r: 5,
      stroke: 'var(--us-surface)',
      strokeWidth: 2,
      style: clickable,
      onClick: (dot: any) => select(s.key, dot?.index ?? dot?.payload?.__index),
    } as any,
  })

  let plot: React.ReactElement
  if (kind == 'bar') {
    // rounded at the data end only; in a stack only its last bar
    const isEnd = (s: (typeof series)[number]): boolean =>
      !s.stack || visible.filter((x) => x.stack == s.stack).pop() == s
    plot = (
      <RBar data={rows} layout={horizontal ? 'vertical' : 'horizontal'} margin={margin} barGap={2}>
        {common}
        {visible.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.slot}
            name={s.label}
            fill={s.color}
            stackId={s.stack}
            maxBarSize={24}
            // surface colored edge = the gap between the parts of a stack
            stroke={s.stack ? 'var(--us-surface)' : undefined}
            radius={!isEnd(s) ? 0 : horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
            isAnimationActive={false}
            style={clickable}
            onClick={(_: any, index: number) => select(s.key, index)}
          >
            {valueLabels && !s.stack && (
              <LabelList
                dataKey={s.slot}
                position={horizontal ? 'right' : 'top'}
                formatter={(v: any) =>
                  toChartNumber(v) === null ? '' : formatCompactValue(Number(v), s.format)
                }
                style={{ fill: 'var(--us-fg)', fontSize: 11 }}
              />
            )}
          </Bar>
        ))}
      </RBar>
    )
  } else if (kind == 'line') {
    plot = (
      <RLine data={rows} margin={margin}>
        {common}
        {visible.map((s) => (
          <Line key={s.key} strokeLinecap='round' strokeLinejoin='round' {...lineProps(s)} />
        ))}
      </RLine>
    )
  } else {
    plot = (
      <RArea data={rows} margin={margin}>
        {common}
        {visible.map((s) => (
          <Area
            key={s.key}
            stackId={s.stack}
            fill={s.color}
            fillOpacity={s.stack ? 0.3 : 0.1}
            {...lineProps(s)}
          />
        ))}
      </RArea>
    )
  }

  const columns: DataTableColumn[] = [
    {
      key: categoryKey,
      header: categoryLabel ?? categoryKey,
      value: (r: any) => r[categoryKey],
      render: (v: unknown) => formatChartValue(v, categoryFormat),
    },
    ...series.map((s) => ({
      key: s.slot,
      header: s.label,
      type: 'number' as const,
      value: (r: any) => toChartNumber(r[s.key]),
      render: (v: unknown) => formatChartValue(v, s.format),
    })),
  ]

  return (
    <ChartFrame
      {...frame}
      kindLabel={kind == 'bar' ? 'Bar chart' : kind == 'line' ? 'Line chart' : 'Area chart'}
      isEmpty={rows.length == 0 || series.length == 0}
      legend={
        (legend ?? series.length > 1) && (
          <ChartLegend
            mark={kind == 'line' ? 'line' : 'rect'}
            items={series
              .map((s) => ({ ...s, hidden: hidden.includes(s.key) }))
              .map(({ key, label, color, hidden }) => ({ key, label, color, hidden }))}
            onToggle={
              legendToggle
                ? (key) =>
                    setHidden((h) => (h.includes(key) ? h.filter((k) => k != key) : [...h, key]))
                : undefined
            }
          />
        )
      }
      table={
        <DataTable
          aria-label='Values of the chart'
          density='compact'
          records={data}
          columns={columns}
          getRowId={(_, i) => i}
          pagination={false}
        />
      }
    >
      <ResponsiveContainer
        width='100%'
        height='100%'
        initialDimension={{ width: 600, height: 280 }}
      >
        {plot}
      </ResponsiveContainer>
    </ChartFrame>
  )
}

/**
 * Compares the values of categories: columns or bars, grouped or stacked.
 * @example <BarChart title='Orders' data={rows} categoryKey='month' series={['count']} />
 */
export const BarChart: React.FC<BarChartProps> = (props) => <CartesianChart {...props} kind='bar' />

/**
 * Change over time (or along another ordered axis), for up to about four series.
 * @example <LineChart data={rows} categoryKey='day' categoryFormat={{ type: 'date' }} series={['a', 'b']} />
 */
export const LineChart: React.FC<LineChartProps> = (props) => (
  <CartesianChart {...props} kind='line' />
)

/** Like LineChart, with the volume below the line; stacked: the parts of a total over time. */
export const AreaChart: React.FC<AreaChartProps> = (props) => (
  <CartesianChart {...props} kind='area' />
)
