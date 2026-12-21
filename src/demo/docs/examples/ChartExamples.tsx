import React, { useState } from 'react'
import {
  AreaChart,
  BarChart,
  Button,
  Card,
  ChartPoint,
  LineChart,
  PieChart,
  Select,
  StatTile,
} from '../../../index'

// #region chartData
// demo data (invented)
const sales = [
  { month: 'Jan', online: 4200, stores: 5100, partners: 1800, target: 11000 },
  { month: 'Feb', online: 4600, stores: 4800, partners: 2100, target: 11000 },
  { month: 'Mar', online: 5300, stores: 5000, partners: 2300, target: 11500 },
  { month: 'Apr', online: 5900, stores: 4700, partners: 2200, target: 11500 },
  { month: 'May', online: 6400, stores: 4900, partners: 2600, target: 12000 },
  { month: 'Jun', online: 7100, stores: 4600, partners: 2900, target: 12000 },
]
const regions = [
  { region: 'North Rhine-Westphalia', orders: 482 },
  { region: 'Bavaria', orders: 431 },
  { region: 'Baden-Wuerttemberg', orders: 365 },
  { region: 'Lower Saxony', orders: 214 },
  { region: 'Hesse', orders: 187 },
]
const orderStatus = [
  { status: 'Open', count: 48 },
  { status: 'Paid', count: 132 },
  { status: 'Shipped', count: 87 },
  { status: 'Returned', count: 12 },
]
const costs = [
  'Rent',
  'Salaries',
  'IT',
  'Travel',
  'Marketing',
  'Insurance',
  'Training',
  'Office',
  'Legal',
].map((type, i) => ({
  type,
  amount: [21000, 96000, 18000, 6400, 24500, 5200, 3100, 2400, 1900][i],
}))
const response = Array.from({ length: 30 }, (_, i) => ({
  day: `2026-11-${String(i + 1).padStart(2, '0')}`,
  api: i == 11 || i == 12 ? null : Math.round(180 + 60 * Math.sin(i / 4) + (i % 5) * 9),
  web: Math.round(320 + 45 * Math.cos(i / 5) + (i % 4) * 14),
}))
// #endregion

const eur = { type: 'currency' as const, currency: 'EUR' }

// ================================================================== BarChart

// #region BarBasic
export const BarBasic = () => (
  <BarChart
    title='Online sales'
    description='EUR per month, first half of the year'
    data={sales}
    categoryKey='month'
    series={[{ key: 'online', label: 'Online' }]}
    format={{ type: 'currency', currency: 'EUR' }}
  />
)
// #endregion

// #region BarGrouped
export const BarGrouped = () => (
  <BarChart
    title='Sales by channel'
    data={sales}
    categoryKey='month'
    series={[
      { key: 'online', label: 'Online' },
      { key: 'stores', label: 'Stores' },
      { key: 'partners', label: 'Partners' },
    ]}
    format={eur}
  />
)
// #endregion

// #region BarStacked
export const BarStacked = () => (
  <BarChart
    title='Total sales'
    stacked
    data={sales}
    categoryKey='month'
    series={[
      { key: 'online', label: 'Online' },
      { key: 'stores', label: 'Stores' },
      { key: 'partners', label: 'Partners' },
    ]}
    format={eur}
  />
)
// #endregion

// #region BarStacks
export const BarStacks = () => (
  <BarChart
    title='Own channels and partners'
    data={sales}
    categoryKey='month'
    series={[
      { key: 'online', label: 'Online', stack: 'own' },
      { key: 'stores', label: 'Stores', stack: 'own' },
      { key: 'partners', label: 'Partners' },
    ]}
    format={eur}
  />
)
// #endregion

// #region BarHorizontal
export const BarHorizontal = () => (
  <BarChart
    title='Orders by region'
    orientation='horizontal'
    valueLabels
    valueAxis={false}
    grid={false}
    height={220}
    data={regions}
    categoryKey='region'
    series={[{ key: 'orders', label: 'Orders' }]}
  />
)
// #endregion

// #region BarValueLabels
export const BarValueLabels = () => (
  <BarChart
    title='Orders by status'
    valueLabels
    data={orderStatus}
    categoryKey='status'
    series={[{ key: 'count', label: 'Orders' }]}
  />
)
// #endregion

// #region BarReferenceLine
export const BarReferenceLine = () => (
  <BarChart
    title='Online sales against the target'
    data={sales}
    categoryKey='month'
    series={[{ key: 'online', label: 'Online' }]}
    referenceLines={[{ value: 6000, label: 'Target' }]}
    format={eur}
  />
)
// #endregion

// #region BarNegative
export const BarNegative = () => (
  <BarChart
    title='Result per quarter'
    data={[
      { q: 'Q1', result: 18000 },
      { q: 'Q2', result: -6500 },
      { q: 'Q3', result: 9200 },
      { q: 'Q4', result: 24100 },
    ]}
    categoryKey='q'
    series={[{ key: 'result', label: 'Result' }]}
    format={eur}
  />
)
// #endregion

// #region BarSelect
export const BarSelect = () => {
  const [point, setPoint] = useState<ChartPoint | null>(null)
  return (
    <div className='flex flex-col gap-2'>
      <BarChart
        title='Orders by status'
        data={orderStatus}
        categoryKey='status'
        series={[{ key: 'count', label: 'Orders' }]}
        onSelect={setPoint}
      />
      <p className='m-0 text-sm text-fg-muted'>
        {point ? `Selected: ${point.category} (${point.value})` : 'Click a bar.'}
      </p>
    </div>
  )
}
// #endregion

// ================================================================== LineChart

// #region LineBasic
export const LineBasic = () => (
  <LineChart
    title='Response time'
    description='Milliseconds per day, November 2026'
    data={response}
    categoryKey='day'
    categoryFormat={{ type: 'date', formatOptions: { day: 'numeric', month: 'short' } }}
    series={[
      { key: 'api', label: 'API' },
      { key: 'web', label: 'Web' },
    ]}
    connectNulls
  />
)
// #endregion

// #region LineGaps
export const LineGaps = () => (
  <LineChart
    title='API response time with a gap'
    data={response}
    categoryKey='day'
    categoryFormat={{ type: 'date', formatOptions: { day: 'numeric', month: 'short' } }}
    series={[{ key: 'api', label: 'API' }]}
  />
)
// #endregion

// #region LineCurves
export const LineCurves = () => {
  const [curve, setCurve] = useState<'linear' | 'smooth' | 'step'>('smooth')
  return (
    <LineChart
      title='Online sales'
      actions={
        <Select
          aria-label='Curve'
          size='small'
          className='w-32'
          clearable={false}
          value={curve}
          onChange={(v) => setCurve((v as any) ?? 'linear')}
          options={['linear', 'smooth', 'step'].map((c) => ({ value: c, label: c }))}
        />
      }
      curve={curve}
      dots
      data={sales}
      categoryKey='month'
      series={[{ key: 'online', label: 'Online' }]}
      format={eur}
    />
  )
}
// #endregion

// #region LineReference
export const LineReference = () => (
  <LineChart
    title='Web response time and limit'
    data={response}
    categoryKey='day'
    categoryFormat={{ type: 'date', formatOptions: { day: 'numeric', month: 'short' } }}
    series={[{ key: 'web', label: 'Web', color: 2 }]}
    referenceLines={[{ value: 400, label: 'Limit' }]}
    format={{ type: 'duration' }}
  />
)
// #endregion

// #region LineBare
export const LineBare = () => (
  <LineChart
    aria-label='Online sales'
    data={sales}
    categoryKey='month'
    series={['online']}
    height={80}
    categoryAxis={false}
    valueAxis={false}
    grid={false}
    tableToggle={false}
  />
)
// #endregion

// ================================================================== AreaChart

// #region AreaBasic
export const AreaBasic = () => (
  <AreaChart
    title='Online sales'
    data={sales}
    categoryKey='month'
    series={[{ key: 'online', label: 'Online' }]}
    format={eur}
  />
)
// #endregion

// #region AreaStacked
export const AreaStacked = () => (
  <AreaChart
    title='Sales by channel'
    stacked
    curve='smooth'
    data={sales}
    categoryKey='month'
    series={[
      { key: 'online', label: 'Online' },
      { key: 'stores', label: 'Stores' },
      { key: 'partners', label: 'Partners' },
    ]}
    format={eur}
  />
)
// #endregion

// ================================================================== PieChart

// #region PieBasic
export const PieBasic = () => (
  <PieChart title='Orders by status' data={orderStatus} categoryKey='status' valueKey='count' />
)
// #endregion

// #region PieDonut
export const PieDonut = () => (
  <PieChart
    title='Orders by status'
    donut
    data={orderStatus}
    categoryKey='status'
    valueKey='count'
  />
)
// #endregion

// #region PieCenter
export const PieCenter = () => (
  <PieChart
    title='Orders by status'
    donut
    centerLabel={
      <span>
        47 %<span className='block text-xs font-normal text-fg-muted'>paid</span>
      </span>
    }
    data={orderStatus}
    categoryKey='status'
    valueKey='count'
  />
)
// #endregion

// #region PieOther
export const PieOther = () => (
  <PieChart
    title='Costs by type'
    maxSlices={5}
    otherLabel='Other costs'
    data={costs}
    categoryKey='type'
    valueKey='amount'
    format={eur}
  />
)
// #endregion

// #region PieColors
export const PieColors = () => (
  <PieChart
    title='Orders by status, fixed colors, order of the data'
    sort={false}
    colors={{ Paid: 6, Open: 4, Returned: 'muted' }}
    data={orderStatus}
    categoryKey='status'
    valueKey='count'
  />
)
// #endregion

// ================================================================== StatTile

// #region StatBasic
export const StatBasic = () => (
  <div className='grid gap-3 sm:grid-cols-3'>
    <StatTile label='Open orders' value={128} />
    <StatTile label='Sales' value={1284000} format={{ type: 'currency', currency: 'EUR' }} />
    <StatTile label='Processing time' value={5400000} format={{ type: 'duration' }} />
  </div>
)
// #endregion

// #region StatDelta
export const StatDelta = () => (
  <div className='grid gap-3 sm:grid-cols-3'>
    <StatTile label='Sales' value={84200} delta={0.124} deltaLabel='vs. last month' />
    <StatTile
      label='Costs'
      value={31900}
      delta={0.05}
      upIsGood={false}
      deltaLabel='vs. last month'
    />
    <StatTile
      label='Employees'
      value={214}
      delta={-3}
      deltaFormat={{ type: 'integer' }}
      upIsGood='neutral'
      deltaLabel='vs. last year'
    />
  </div>
)
// #endregion

// #region StatTrend
export const StatTrend = () => (
  <div className='grid gap-3 sm:grid-cols-2'>
    <StatTile label='Online sales' value={7100} trend={sales.map((s) => s.online)} />
    <StatTile
      label='Store sales'
      value={4600}
      trend={sales.map((s) => s.stores)}
      delta={-0.061}
      deltaLabel='vs. May'
    />
  </div>
)
// #endregion

// #region StatStates
export const StatStates = () => (
  <div className='grid gap-3 sm:grid-cols-4'>
    <StatTile label='Loading' value={null} loading />
    <StatTile label='Reloading' value={128} loading />
    <StatTile label='No value' value={null} />
    <StatTile label='Failed' value={null} error='Not available' />
  </div>
)
// #endregion

// #region StatClick
export const StatClick = () => {
  const [clicks, setClicks] = useState(0)
  return (
    <div className='grid gap-3 sm:grid-cols-3'>
      <StatTile label='Overdue invoices' value={17} onClick={() => setClicks((c) => c + 1)} />
      <StatTile label='Exact value' value={1284000} compact={false} />
      <StatTile label='Text' value={`${clicks} clicks`} />
    </div>
  )
}
// #endregion

// ================================================================== shared

// #region ChartStates
export const ChartStates = () => {
  const [failed, setFailed] = useState(true)
  const p = { categoryKey: 'month', series: ['online'], height: 200 }
  return (
    <div className='grid gap-6 sm:grid-cols-2'>
      <BarChart title='Loading' {...p} data={[]} loading />
      <BarChart title='Reloading' {...p} data={sales} loading />
      <BarChart title='No data' {...p} data={[]} emptyText='No sales in this period' />
      <BarChart
        title='Error'
        {...p}
        data={sales}
        error={failed ? 'The server did not answer.' : undefined}
        onRetry={() => setFailed(false)}
      />
    </div>
  )
}
// #endregion

// #region ChartTable
export const ChartTable = () => (
  <BarChart
    title='Sales by channel'
    defaultShowTable
    data={sales}
    categoryKey='month'
    categoryLabel='Month'
    series={[
      { key: 'online', label: 'Online' },
      { key: 'stores', label: 'Stores' },
    ]}
    format={eur}
  />
)
// #endregion

// #region ChartInCard
export const ChartInCard = () => (
  <div className='h-72'>
    <Card
      className='h-full'
      bodyClassName='min-h-0 flex-1'
      title='Orders by region'
      actions={<Button size='small'>Export</Button>}
    >
      <BarChart
        aria-label='Orders by region'
        height='100%'
        orientation='horizontal'
        data={regions}
        categoryKey='region'
        series={[{ key: 'orders', label: 'Orders' }]}
      />
    </Card>
  </div>
)
// #endregion

// #region ChartColors
export const ChartColors = () => (
  <BarChart
    title='The eight series colors, in their order'
    data={[Object.fromEntries([['n', ''], ...Array.from({ length: 8 }, (_, i) => ['s' + i, 10])])]}
    categoryKey='n'
    series={Array.from({ length: 8 }, (_, i) => ({ key: 's' + i, label: String(i + 1) }))}
    valueAxis={false}
    grid={false}
    height={120}
    tableToggle={false}
  />
)
// #endregion

// #region ChartPrimary
export const ChartPrimary = () => (
  <BarChart
    title='Online sales in the product color, partners muted'
    data={sales}
    categoryKey='month'
    series={[
      { key: 'online', label: 'Online', color: 'primary' },
      { key: 'partners', label: 'Partners', color: 'muted' },
    ]}
    format={eur}
  />
)
// #endregion
