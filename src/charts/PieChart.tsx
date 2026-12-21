import React, { useMemo } from 'react'
import { Cell, Pie, PieChart as RPie, ResponsiveContainer, Tooltip } from 'recharts'
import DataTable from '../controls/DataTable'
import { cx } from '../controls/controlStyles'
import { ChartFrame, ChartFrameProps, ChartLegend, ChartTooltipPanel } from './ChartFrame'
import {
  ChartColor,
  ChartFormat,
  ChartPoint,
  formatChartValue,
  formatCompactValue,
  PieSlice,
  pieSlices,
} from './chartModel'

export interface PieChartProps<T = any> extends ChartFrameProps {
  data: T[]
  /** property with the category (one slice each) */
  categoryKey: string
  /** property with the value; only positive values are shown */
  valueKey: string
  /** headers in the table view (default: the keys) */
  categoryLabel?: string
  valueLabel?: string
  /** ring with the total in the middle */
  donut?: boolean
  /** content in the middle of the ring (default: the total); null: nothing */
  centerLabel?: React.ReactNode
  /** more slices are folded into "Other" (default 6, at most 8) */
  maxSlices?: number
  otherLabel?: string
  /** largest slice first (default true) */
  sort?: boolean
  /** fixed colors by category, e.g. `{ Paid: 3 }` */
  colors?: { [category: string]: ChartColor }
  format?: ChartFormat
  categoryFormat?: ChartFormat
  /** legend with value and share (default true) */
  legend?: boolean
  onSelect?: (point: ChartPoint<T>) => void
}

/**
 * The parts of one whole, for few parts. To compare parts exactly, or with many of them, a horizontal
 * BarChart is easier to read.
 * @example <PieChart donut data={rows} categoryKey='status' valueKey='count' />
 */
const PieChart: React.FC<PieChartProps> = ({
  data,
  categoryKey,
  valueKey,
  categoryLabel,
  valueLabel,
  donut = false,
  centerLabel,
  maxSlices,
  otherLabel,
  sort,
  colors,
  format,
  categoryFormat,
  legend = true,
  onSelect,
  ...frame
}) => {
  const optionsKey: string = JSON.stringify([maxSlices, otherLabel, sort, colors, categoryFormat])
  const slices: PieSlice[] = useMemo(
    () =>
      pieSlices(data, categoryKey, valueKey, {
        maxSlices,
        otherLabel,
        sort,
        colors,
        categoryFormat,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, categoryKey, valueKey, optionsKey],
  )
  const total: number = slices.reduce((sum, s) => sum + s.value, 0)
  const text = (s: PieSlice): string => {
    const share: string = formatChartValue(s.share, { type: 'percent', locale: format?.locale })
    return `${formatChartValue(s.value, format)} (${share})`
  }

  return (
    <ChartFrame
      {...frame}
      kindLabel={donut ? 'Donut chart' : 'Pie chart'}
      isEmpty={slices.length == 0}
      table={
        <DataTable
          aria-label='Values of the chart'
          density='compact'
          records={slices}
          getRowId={(_, i) => i}
          pagination={false}
          columns={[
            { key: 'label', header: categoryLabel ?? categoryKey },
            {
              key: 'value',
              header: valueLabel ?? valueKey,
              type: 'number',
              render: (v) => formatChartValue(v, format),
            },
            { key: 'share', header: 'Share', type: 'percent' },
          ]}
        />
      }
    >
      <div className='@container h-full w-full'>
        <div className='flex h-full w-full min-w-0 flex-col gap-3 @md:flex-row @md:items-center @md:gap-6'>
          <div className='relative min-h-0 min-w-0 flex-1 self-stretch'>
            <ResponsiveContainer
              width='100%'
              height='100%'
              initialDimension={{ width: 280, height: 280 }}
            >
              <RPie>
                <Pie
                  data={slices.map((s) => ({ ...s, name: s.label, fill: s.color }))}
                  dataKey='value'
                  innerRadius={donut ? '62%' : 0}
                  outerRadius='94%'
                  startAngle={90}
                  endAngle={-270}
                  stroke='var(--us-surface)'
                  strokeWidth={2}
                  isAnimationActive={false}
                  style={onSelect ? { cursor: 'pointer' } : undefined}
                  onClick={(_: any, i: number) =>
                    onSelect?.({
                      category: slices[i].category,
                      seriesKey: valueKey,
                      value: slices[i].value,
                      record: slices[i].record,
                    })
                  }
                >
                  {slices.map((s, i) => (
                    <Cell key={i} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip
                  isAnimationActive={false}
                  content={({ active, payload }: any) => {
                    const s: PieSlice | undefined = active ? payload?.[0]?.payload : undefined
                    if (!s) return null
                    return (
                      <ChartTooltipPanel
                        rows={[{ key: 'slice', label: s.label, value: text(s), color: s.color }]}
                      />
                    )
                  }}
                />
              </RPie>
            </ResponsiveContainer>
            {donut && centerLabel !== null && (
              <div className='pointer-events-none absolute inset-0 flex items-center justify-center text-center text-xl font-semibold'>
                {centerLabel ?? formatCompactValue(total, format)}
              </div>
            )}
          </div>
          {legend && (
            <div className={cx('max-h-[50%] min-w-0 overflow-auto @md:max-h-full @md:max-w-[50%]')}>
              <ChartLegend
                vertical
                items={slices.map((s, i) => ({
                  key: String(i),
                  label: s.label,
                  color: s.color,
                  value: text(s),
                }))}
              />
            </div>
          )}
        </div>
      </div>
    </ChartFrame>
  )
}

export default PieChart
