import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { BarChart, LineChart, AreaChart } from './CartesianCharts'
import PieChart from './PieChart'
import StatTile from './StatTile'
import {
  chartColor,
  formatChartValue,
  formatCompactValue,
  formatDuration,
  niceTicks,
  pieSlices,
} from './chartModel'
import { getReportSeries } from '../components/report/ReportUtils'
import ReportChartView from '../components/report/_Molecules/ReportChartView'

const data = [
  { month: 'Jan', orders: 12, returns: 3 },
  { month: 'Feb', orders: 20, returns: null },
  { month: 'Mar', orders: 15, returns: 5 },
]

const bars = (c: HTMLElement) => c.querySelectorAll('.recharts-bar-rectangle path')

describe('chart model', () => {
  it('colors: fixed slots, never cycled', () => {
    expect(chartColor(undefined, 0)).toBe('var(--us-chart-1)')
    expect(chartColor(3, 0)).toBe('var(--us-chart-3)')
    expect(chartColor(undefined, 8)).toBe('var(--us-fg-subtle)')
    expect(chartColor('primary', 4)).toBe('var(--us-primary)')
    expect(chartColor('#123456', 4)).toBe('#123456')
  })

  it('formats durations, compact and typed values', () => {
    expect(formatDuration(3725000)).toBe('1h 2m 5s')
    expect(formatDuration(250)).toBe('250ms')
    expect(formatDuration(0)).toBe('0')
    expect(formatDuration(-60000)).toBe('-1m')
    expect(formatCompactValue(9999, { locale: 'en-US' })).toBe('9,999')
    expect(formatCompactValue(12900, { locale: 'en-US' })).toBe('12.9K')
    expect(formatCompactValue(12900.5, { locale: 'de-DE' })).toBe('12.901')
    expect(
      formatCompactValue(1284000, { type: 'currency', currency: 'USD', locale: 'en-US' }),
    ).toBe('$1.3M')
    expect(formatChartValue(null)).toBe('')
  })

  it('axis values are round and enclose the data', () => {
    expect(niceTicks(0, 482)).toEqual([0, 100, 200, 300, 400, 500])
    expect(niceTicks(0, 0.6)).toEqual([0, 0.2, 0.4, 0.6])
    expect(niceTicks(-6500, 24100)).toEqual([-10000, 0, 10000, 20000, 30000])
    expect(niceTicks(0, 7000000, true)).toEqual([0, 1800000, 3600000, 5400000, 7200000])
    expect(niceTicks(0, 0)).toEqual([0, 1])
  })

  it('pie slices: small ones become "Other", colors stay with the position in the data', () => {
    const rows = [5, 40, 0, -3, 10, 30, 1, 2].map((v, i) => ({ name: 'n' + i, v }))
    const slices = pieSlices(rows, 'name', 'v', { maxSlices: 4 })
    expect(slices.map((s) => s.label)).toEqual(['n1', 'n5', 'n4', 'Other'])
    expect(slices[3].value).toBe(8)
    expect(slices.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1)
    expect(slices.map((s) => s.color)).toEqual([
      'var(--us-chart-1)',
      'var(--us-chart-3)',
      'var(--us-chart-2)',
      'var(--us-fg-subtle)',
    ])
  })
})

describe('BarChart, LineChart, AreaChart', () => {
  it('draws the bars, named by the title; one series has no legend', () => {
    const { container } = render(
      <BarChart title='Orders' data={data} categoryKey='month' series={['orders']} />,
    )
    expect(screen.getByRole('figure', { name: 'Orders' })).toBeInTheDocument()
    expect(bars(container)).toHaveLength(3)
    expect(screen.queryByRole('list', { name: 'Legend' })).not.toBeInTheDocument()
    expect(container.textContent).toContain('Feb')
  })

  it('a legend entry hides its series, the other one keeps its color', () => {
    const { container } = render(
      <LineChart data={data} categoryKey='month' series={['orders', 'returns']} />,
    )
    const lines = () => Array.from(container.querySelectorAll('path.recharts-line-curve'))
    expect(lines()).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'orders' }))
    expect(screen.getByRole('button', { name: 'orders' })).toHaveAttribute('aria-pressed', 'false')
    expect(lines()).toHaveLength(1)
    expect(lines()[0].getAttribute('stroke')).toBe('var(--us-chart-2)')
  })

  it('shows the values as a table - also keys that look like paths', () => {
    render(
      <BarChart
        data={[{ s: 'Paid', 'sum(a.b)': 7 }]}
        categoryKey='s'
        categoryLabel='Status'
        series={[{ key: 'sum(a.b)', label: 'Amount' }]}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Show as table' }))
    const table = screen.getByLabelText('Values of the chart')
    expect(within(table).getByText('Amount')).toBeInTheDocument()
    expect(within(table).getByText('Paid')).toBeInTheDocument()
    expect(within(table).getByText('7')).toBeInTheDocument()
  })

  it('reports the clicked bar with its record', () => {
    const onSelect = vi.fn()
    const { container } = render(
      <BarChart data={data} categoryKey='month' series={['orders']} onSelect={onSelect} />,
    )
    fireEvent.click(bars(container)[1])
    expect(onSelect).toHaveBeenCalledWith({
      category: 'Feb',
      seriesKey: 'orders',
      value: 20,
      record: data[1],
    })
  })

  it('states: loading, empty, error with retry', () => {
    const onRetry = vi.fn()
    const p = { data: [], categoryKey: 'month', series: ['orders'] }
    const { rerender } = render(<AreaChart {...p} loading />)
    expect(screen.getByRole('figure')).toHaveAttribute('aria-busy', 'true')
    rerender(<AreaChart {...p} emptyText='Nothing yet' />)
    expect(screen.getByText('Nothing yet')).toBeInTheDocument()
    rerender(<AreaChart {...p} error='Timeout' onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Timeout')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
  })
})

describe('PieChart and StatTile', () => {
  it('the legend names value and share, the donut shows the total', () => {
    const { container } = render(
      <PieChart
        donut
        data={data}
        categoryKey='month'
        valueKey='orders'
        format={{ locale: 'en-US' }}
      />,
    )
    const legend = screen.getByRole('list', { name: 'Legend' })
    expect(within(legend).getAllByRole('listitem')[0]).toHaveTextContent('Feb20 (42.6%)')
    expect(screen.getByText('47')).toBeInTheDocument()
    expect(container.querySelectorAll('.recharts-pie-sector')).toHaveLength(3)
  })

  it('rates the change by direction', () => {
    const format = { locale: 'en-US' }
    const { rerender } = render(
      <StatTile label='Costs' value={1284000} format={format} delta={0.05} upIsGood={false} />,
    )
    expect(screen.getByText('1.3M')).toHaveAttribute('title', '1,284,000')
    expect(screen.getByText(/\+5/)).toHaveClass('text-danger')
    rerender(<StatTile label='Costs' value={1} delta={-0.05} upIsGood={false} />)
    expect(screen.getByText(/-5/)).toHaveClass('text-success')
    rerender(<StatTile label='Costs' value={1} delta={0.05} upIsGood='neutral' />)
    expect(screen.getByText(/\+5/)).not.toHaveClass('text-success')
  })
})

describe('report charts', () => {
  it('finds the value columns of all rows, per report value and stack', () => {
    const rows = [
      { city: 'A', 'sum(x)(Open)': 1 },
      { city: 'B', 'sum(x)(Paid)': 2, 'count(1)(Paid)': 1 },
    ]
    expect(getReportSeries(rows, ['city'], ['status'], ['sum(x)', 'count(1)'])).toEqual([
      { reportValue: 'sum(x)', keys: ['sum(x)(Open)', 'sum(x)(Paid)'] },
      { reportValue: 'count(1)', keys: ['count(1)(Paid)'] },
    ])
  })

  it('a pie without report values does not crash, several groups are merged', () => {
    render(
      <ReportChartView
        data={[
          { city: 'A', year: 1, 'count(1)': 4 },
          { city: 'B', year: 2, 'count(1)': 6 },
        ]}
        report={{ type: 'Pie', groupBy: ['city', 'year'] }}
      />,
    )
    expect(screen.getByRole('list', { name: 'Legend' })).toHaveTextContent('B / 2')
  })

  it('lines show the stacks as series', () => {
    const { container } = render(
      <ReportChartView
        data={[
          { m: 'Jan', 'sum(x)(Open)': 1, 'sum(x)(Paid)': 3 },
          { m: 'Feb', 'sum(x)(Open)': 2, 'sum(x)(Paid)': 4 },
        ]}
        report={{ type: 'Line', groupBy: ['m'], stackBy: ['s'], reportValues: ['sum(x)'] }}
      />,
    )
    expect(container.querySelectorAll('path.recharts-line-curve')).toHaveLength(2)
  })
})
