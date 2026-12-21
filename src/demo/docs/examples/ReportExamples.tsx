import React, { useMemo, useState } from 'react'
import {
  Button,
  DataSourceChart,
  DataSourceChartPoint,
  DataSourceReportService,
  DataSourceTable,
  LocalStorageReportRepository,
  ReportDefinition,
  ReportManager1,
} from '../../../index'
import { useGuifadDatabase } from './GuifadExamples'
import { useDemoDatabase } from './BindingExamples'

// ================================================================== DataSourceChart

// #region ChartCount
export const ChartCount = () => {
  const db = useDemoDatabase()
  return (
    <DataSourceChart
      title='Customers by segment'
      dataSource={db.tryGetDataSource('Customer')}
      dataSourceManager={db}
      groupBy='Segment'
    />
  )
}
// #endregion

// #region ChartSum
export const ChartSum = () => {
  const db = useDemoDatabase()
  return (
    <DataSourceChart
      title='Revenue by country'
      dataSource={db.tryGetDataSource('Customer')}
      dataSourceManager={db}
      orientation='horizontal'
      groupBy='CountryId'
      value='sum(Revenue)'
      sortBy='^sum(Revenue)'
      format={{ type: 'currency', currency: 'EUR' }}
      valueLabels
      valueAxis={false}
    />
  )
}
// #endregion

// #region ChartPeriod
export const ChartPeriod = () => {
  const db = useGuifadDatabase()
  return (
    <DataSourceChart
      title='Orders per month'
      dataSource={db.tryGetDataSource('Order')}
      dataSourceManager={db}
      type='line'
      groupBy='month(OrderDate)'
      value='sum(Total)'
      format={{ type: 'currency', currency: 'EUR' }}
      dots
    />
  )
}
// #endregion

// #region ChartSplit
export const ChartSplit = () => {
  const db = useDemoDatabase()
  const [sideBySide, setSideBySide] = useState(false)
  return (
    <DataSourceChart
      title='Customers by country and segment'
      actions={
        <Button size='small' aria-pressed={sideBySide} onClick={() => setSideBySide((s) => !s)}>
          Side by side
        </Button>
      }
      dataSource={db.tryGetDataSource('Customer')}
      dataSourceManager={db}
      groupBy='CountryId'
      splitBy='Segment'
      sideBySide={sideBySide}
    />
  )
}
// #endregion

// #region ChartArea
export const ChartArea = () => {
  const db = useDemoDatabase()
  return (
    <DataSourceChart
      title='New customers per year'
      dataSource={db.tryGetDataSource('Customer')}
      dataSourceManager={db}
      type='area'
      groupBy='year(CustomerSince)'
      splitBy='Active'
    />
  )
}
// #endregion

// #region ChartShare
export const ChartShare = () => {
  const db = useDemoDatabase()
  return (
    <div className='grid gap-6 sm:grid-cols-2'>
      <DataSourceChart
        title='Revenue by segment'
        dataSource={db.tryGetDataSource('Customer')}
        dataSourceManager={db}
        type='donut'
        groupBy='Segment'
        value='sum(Revenue)'
        format={{ type: 'currency', currency: 'EUR', formatOptions: { maximumFractionDigits: 0 } }}
      />
      <DataSourceChart
        title='Customers by city'
        dataSource={db.tryGetDataSource('Customer')}
        dataSourceManager={db}
        type='pie'
        groupBy='City'
        maxSlices={5}
      />
    </div>
  )
}
// #endregion

// #region ChartValues
export const ChartValues = () => {
  const db = useDemoDatabase()
  return (
    <DataSourceChart
      title='Smallest, average and largest revenue'
      dataSource={db.tryGetDataSource('Customer')}
      dataSourceManager={db}
      groupBy='Segment'
      value={['min(Revenue)', 'avg(Revenue)', 'max(Revenue)']}
      format={{ type: 'currency', currency: 'EUR' }}
    />
  )
}
// #endregion

// #region ChartDrillDown
export const ChartDrillDown = () => {
  const db = useDemoDatabase()
  const [point, setPoint] = useState<DataSourceChartPoint | null>(null)
  return (
    <div className='flex flex-col gap-4'>
      <DataSourceChart
        title='Customers by country'
        description='Click a bar to see its customers'
        dataSource={db.tryGetDataSource('Customer')}
        dataSourceManager={db}
        groupBy='CountryId'
        height={200}
        onSelect={setPoint}
      />
      {point && (
        <div className='h-72'>
          <DataSourceTable
            aria-label={`Customers: ${point.category}`}
            dataSource={db.tryGetDataSource('Customer')}
            dataSourceManager={db}
            filter={point.filter}
            include={['Name', 'City', 'CountryId', 'Revenue']}
          />
        </div>
      )}
    </div>
  )
}
// #endregion

// #region ChartFilter
export const ChartFilter = () => {
  const db = useDemoDatabase()
  const filter = useMemo(
    () => ({
      matchAll: true,
      negate: false,
      predicates: [{ fieldName: 'Active', operator: '==', valueSerialized: 'true' }],
      subTree: [],
    }),
    [],
  )
  return (
    <DataSourceChart
      title='Active customers: the 5 largest cities'
      dataSource={db.tryGetDataSource('Customer')}
      dataSourceManager={db}
      groupBy='City'
      sortBy='^count(1)'
      limit={5}
      filter={filter}
    />
  )
}
// #endregion

// #region ChartMaxRecords
export const ChartMaxRecords = () => {
  const db = useDemoDatabase()
  return (
    <DataSourceChart
      title='Customers by segment'
      note='Source: customer master data.'
      dataSource={db.tryGetDataSource('Customer')}
      dataSourceManager={db}
      groupBy='Segment'
      maxRecords={40}
      height={200}
    />
  )
}
// #endregion

// #region ChartError
export const ChartError = () => {
  const db = useDemoDatabase()
  return (
    <DataSourceChart
      title='Unknown field'
      dataSource={db.tryGetDataSource('Customer')}
      dataSourceManager={db}
      groupBy='Colour'
      height={200}
    />
  )
}
// #endregion

// ================================================================== ReportManager

// #region ReportsLocal
const reportStore = new LocalStorageReportRepository('docs-reports-customer')

export const ReportsLocal = () => {
  const db = useDemoDatabase()
  const service = useMemo(
    () => new DataSourceReportService(db.tryGetDataSource('Customer')!, { dataSourceManager: db }),
    [db],
  )
  return (
    <div className='h-[34rem] overflow-hidden rounded-panel border border-border'>
      <ReportManager1 reportRepository={reportStore} reportSerivce={service} />
    </div>
  )
}
// #endregion

/** example reports, once per browser */
function seedReports() {
  const seedKey = 'docs-reports-seeded'
  if (localStorage.getItem(seedKey)) return
  localStorage.setItem(seedKey, '1')
  const base = { ...new ReportDefinition(), horizontal: true, reportValues: ['count(1)'] }
  const reports: ReportDefinition[] = [
    {
      ...base,
      name: 'Customers by segment',
      folder: 'Customers',
      type: 'Donut',
      groupBy: ['Segment'],
    },
    {
      ...base,
      name: 'Customers by country and segment',
      folder: 'Customers',
      groupBy: ['CountryId'],
      stackBy: ['Segment'],
    },
    {
      ...base,
      name: 'New customers per year',
      folder: 'Customers/Development',
      type: 'Line',
      groupBy: ['year(CustomerSince)'],
    },
    {
      ...base,
      name: 'Revenue by city',
      folder: 'Revenue',
      horizontal: false,
      groupBy: ['City'],
      reportValues: ['sum(Revenue)'],
      sortedBy: '^sum(Revenue)',
    },
    {
      ...base,
      name: 'Revenue figures',
      folder: 'Revenue',
      type: 'Table',
      groupBy: ['CountryId', 'Segment'],
      reportValues: ['count(1)', 'sum(Revenue)', 'avg(Revenue)', 'max(CustomerSince)'],
    },
  ]
  reports.forEach((r) => reportStore.addOrUpdateReport(r).catch(() => undefined))
}
seedReports()

// #region ReportsInitial
const newReport: ReportDefinition = {
  ...new ReportDefinition(),
  name: 'Revenue per quarter',
  folder: 'Revenue',
  type: 'Area',
  groupBy: ['quarter(CustomerSince)'],
  stackBy: ['Active'],
  reportValues: ['sum(Revenue)'],
  limit: 100,
}

export const ReportsInitial = () => {
  const db = useDemoDatabase()
  const service = useMemo(
    () =>
      new DataSourceReportService(db.tryGetDataSource('Customer')!, {
        dataSourceManager: db,
        maxRecords: 50,
      }),
    [db],
  )
  return (
    <div className='h-[34rem] overflow-hidden rounded-panel border border-border'>
      <ReportManager1
        reportRepository={reportStore}
        reportSerivce={service}
        initialReport={newReport}
      />
    </div>
  )
}
// #endregion
