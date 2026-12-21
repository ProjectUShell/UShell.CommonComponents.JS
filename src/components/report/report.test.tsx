import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { LocalStoreDataSourceManager } from '../../data/LocalDataSourceManager'
import DataSourceChart from '../../binding/DataSourceChart'
import { DataSourceReportService } from './DataSourceReportService'
import { LocalStorageReportRepository } from './LocalStorageReportRepository'
import { ReportDefinition } from './ReportDefinition'
import { ReportServiceConnector } from './ReportServiceConnector'
import {
  datePartOf,
  evaluateReport,
  formatPeriod,
  parseReportField,
  parseReportValue,
  reportRowFilter,
  sortReportRows,
} from './reportEvaluation'
import { cleanReportFilter, describeReportKey } from './ReportUtils'
import ReportChartEditor from './_Molecules/ReportChartEditor'
import { reportTree } from './_Organisms/ReportExplorer'
import { ReportManager, ReportManager1 } from './_Templates/ReportManager'

const field = (name: string, type: string, extra: any = {}) => ({
  name,
  type,
  maxLength: 0,
  summary: '',
  required: false,
  setabilityFlags: 7,
  filterable: 1,
  ...extra,
})
const schema: any = {
  entities: [
    {
      name: 'Customer',
      namePlural: 'Customers',
      primaryKeyIndexName: 'PK',
      indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
      fields: [field('Id', 'Int32'), field('Name', 'String', { identityLabel: true })],
    },
    {
      name: 'Order',
      namePlural: 'Orders',
      primaryKeyIndexName: 'PK',
      indices: [
        { name: 'PK', unique: true, memberFieldNames: ['Id'] },
        { name: 'FK_Customer', unique: false, memberFieldNames: ['CustomerId'] },
      ],
      fields: [
        field('Id', 'Int32'),
        field('CustomerId', 'Int32'),
        field('Status', 'Int32', { knownValueRangeName: 'Status' }),
        field('OrderDate', 'DateTime'),
        field('Amount', 'Decimal'),
      ],
    },
  ],
  relations: [
    {
      name: 'R',
      primaryEntityName: 'Customer',
      foreignEntityName: 'Order',
      foreignKeyIndexName: 'FK_Customer',
      isLookupRelation: true,
      foreignEntityIsMultiple: true,
      foreignNavigationName: 'Customer',
      primaryNavigationName: 'Orders',
    },
  ],
  knownValueRanges: [
    {
      name: 'Status',
      knownValues: [
        { valueSerialized: '1', label: 'Open' },
        { valueSerialized: '2', label: 'Paid' },
      ],
    },
  ],
}
const orders = [
  { id: 1, customerId: 1, status: 1, orderDate: '2026-01-15T00:00:00', amount: 10.1 },
  { id: 2, customerId: 1, status: 2, orderDate: '2026-01-31T23:30:00', amount: 20.2 },
  { id: 3, customerId: 2, status: 2, orderDate: '2026-04-01T00:00:00', amount: 30 },
  { id: 4, customerId: 3, status: 2, orderDate: null, amount: null },
]

function database() {
  const manager = new LocalStoreDataSourceManager(schema, 'report-test')
  ;(manager.tryGetDataSource('Customer') as any).setAllRecords([
    { id: 1, name: 'Adler' },
    { id: 2, name: 'Berger' },
    { id: 3, name: 'Berger' },
  ])
  ;(manager.tryGetDataSource('Order') as any).setAllRecords(orders)
  return { manager, orders: manager.tryGetDataSource('Order')! }
}

beforeEach(() => localStorage.clear())

describe('report evaluation', () => {
  it('reads values and fields', () => {
    expect(parseReportValue('Sum( Amount )')).toEqual({ fn: 'sum', field: 'Amount' })
    expect(parseReportValue('count(1)')).toEqual({ fn: 'count' })
    expect(parseReportValue('sum(1)')).toBeNull()
    expect(parseReportValue('sum(a) / 2')).toBeNull()
    expect(parseReportField('month(OrderDate)')).toEqual({ field: 'OrderDate', part: 'month' })
    expect(parseReportField('City')).toEqual({ field: 'City' })
  })

  it('periods', () => {
    expect(datePartOf('2026-05-31T23:59:00', 'month')).toBe('2026-05')
    expect(datePartOf('2026-05-31', 'quarter')).toBe('2026-Q2')
    expect(datePartOf('no date', 'day')).toBeNull()
    expect(formatPeriod('2026-05', 'month', 'en-US')).toBe('May 2026')
    expect(formatPeriod('2026-Q2', 'quarter')).toBe('Q2 2026')
  })

  it('groups, aggregates and counts', () => {
    const rows = evaluateReport(orders, {
      groupBy: ['CustomerId'],
      reportValues: ['count(1)', 'count(Amount)', 'sum(Amount)', 'avg(Amount)', 'max(OrderDate)'],
    })
    expect(rows[0]).toEqual({
      CustomerId: 1,
      'count(1)': 2,
      'count(Amount)': 2,
      'sum(Amount)': 30.3,
      'avg(Amount)': 15.15,
      'max(OrderDate)': '2026-01-31T23:30:00',
    })
    expect(rows[2]).toMatchObject({ 'count(Amount)': 0, 'sum(Amount)': 0, 'avg(Amount)': null })
  })

  it('no group: one row, also without records; unknown fields are errors', () => {
    expect(evaluateReport([], {})).toEqual([{ 'count(1)': 0 }])
    expect(() => evaluateReport([], { groupBy: ['X'] }, { fields: ['Id'] })).toThrow('"X"')
    expect(() => evaluateReport([], { reportValues: ['1; drop'] })).toThrow('not a value')
  })

  it('stacks become columns in every row', () => {
    const rows = evaluateReport(
      orders,
      { groupBy: ['CustomerId'], stackBy: ['Status'], reportValues: ['sum(Amount)'] },
      { labelOf: (f, v) => (f == 'Status' ? { 1: 'Open', 2: 'Paid' }[v as number] : undefined) },
    )
    expect(rows[0]).toEqual({ CustomerId: 1, 'sum(Amount)(Open)': 10.1, 'sum(Amount)(Paid)': 20.2 })
    expect(rows[1]['sum(Amount)(Open)']).toBe(0)
    // sorted by the total of the stacks
    expect(sortReportRows(rows, ['^sum(Amount)']).map((r) => r.CustomerId)).toEqual([1, 2, 3])
    expect(sortReportRows(rows, ['sum(Amount)']).map((r) => r.CustomerId)).toEqual([3, 2, 1])
  })

  it('fills missing months; empty dates are the last group in both directions', () => {
    const rows = evaluateReport(orders, { groupBy: ['month(OrderDate)'] })
    const months = (r: any[]) => r.map((x) => x['month(OrderDate)'])
    expect(months(rows)).toEqual(['2026-01', '2026-02', '2026-03', '2026-04', null])
    expect(rows.map((r) => r['count(1)'])).toEqual([2, 0, 0, 1, 1])
    expect(months(sortReportRows(rows, ['^month(OrderDate)']))[4]).toBeNull()
  })

  it('the filter of a row finds its records', () => {
    const groupBy = ['month(OrderDate)', 'CustomerId']
    const rows = evaluateReport(orders, { groupBy })
    expect(reportRowFilter(rows[0], groupBy)!.predicates).toEqual([
      { fieldName: 'OrderDate', operator: '>=', valueSerialized: '"2026-01-01"' },
      { fieldName: 'OrderDate', operator: '<', valueSerialized: '"2026-02-01"' },
      { fieldName: 'CustomerId', operator: '==', valueSerialized: '1' },
    ])
    expect(reportRowFilter({}, groupBy)).toBeNull()
    const stacked = evaluateReport([{ city: 'Rome', paid: true, amount: 1 }], {
      groupBy: ['city'],
      stackBy: ['paid'],
      reportValues: ['sum(amount)'],
    })
    const column = 'sum(amount)(true)'
    const filter = reportRowFilter(stacked[0], ['city'], { stackBy: ['paid'], column })!
    expect(filter.predicates.map((p) => [p.fieldName, p.valueSerialized])).toEqual([
      ['city', '"Rome"'],
      ['paid', 'true'],
    ])
  })

  it('labels and filters without unfinished conditions', () => {
    expect(describeReportKey('sum(Amount)')).toBe('Sum of Amount')
    expect(describeReportKey('month(OrderDate)', { OrderDate: 'Date' })).toBe('Date (month)')
    expect(describeReportKey('count(1)')).toBe('Count')
    const empty: any = { predicates: [{ fieldName: '', operator: '' }], subTree: [] }
    expect(cleanReportFilter(empty)).toBeUndefined()
  })
})

describe('DataSourceReportService', () => {
  it('shows labels of lookups and known values; equal labels stay separate', async () => {
    const db = database()
    const service = new DataSourceReportService(db.orders, { dataSourceManager: db.manager })
    const r = await service.generateReport({ groupBy: ['CustomerId'], stackBy: ['Status'] })
    expect(r.page.map((x) => x.CustomerId)).toEqual(['Adler', 'Berger (2)', 'Berger (3)'])
    expect(r.page[0]).toMatchObject({ 'count(1)(Open)': 1, 'count(1)(Paid)': 1 })
  })

  function source(count: number, serverPageSize: number) {
    const getRecords = vi.fn((_f: any, p: any) => {
      const size = Math.min(p.pageSize, serverPageSize)
      const start = (p.pageNumber - 1) * size
      const n = Math.max(0, Math.min(size, count - start))
      return Promise.resolve({
        page: Array.from({ length: n }, (_, i) => ({ id: start + i })),
        total: count,
      })
    })
    return { getRecords } as any
  }

  it('loads all pages, also when the server limits the page size', async () => {
    const ds = source(250, 100)
    const r = await new DataSourceReportService(ds).generateReport({ reportValues: ['max(id)'] })
    expect(r.page).toEqual([{ 'max(id)': 249 }])
    expect(r).toMatchObject({ loadedRecords: 250, totalRecords: 250 })
    expect(ds.getRecords).toHaveBeenCalledTimes(3)
  })

  it('stops at maxRecords and tells it; reuses the records until reload', async () => {
    const ds = source(5000, 1000)
    const service = new DataSourceReportService(ds, { maxRecords: 1500 })
    const r = await service.generateReport({})
    expect(r).toMatchObject({
      loadedRecords: 1500,
      totalRecords: 5000,
      page: [{ 'count(1)': 1500 }],
    })
    await service.generateReport({ reportValues: ['min(id)'] })
    expect(ds.getRecords).toHaveBeenCalledTimes(2)
    service.reload()
    await service.generateReport({})
    expect(ds.getRecords).toHaveBeenCalledTimes(4)
  })
})

describe('ReportServiceConnector', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('errors and faults reject instead of being swallowed', async () => {
    const answer = (status: number, body: string) =>
      vi.stubGlobal('fetch', () => Promise.resolve(new Response(body, { status })))
    const run = () =>
      new ReportServiceConnector('/r').generateReport(new ReportDefinition(), [], 20, 0)
    answer(500, '<html>')
    await expect(run()).rejects.toThrow('500')
    answer(200, '{"fault":"no access"}')
    await expect(run()).rejects.toThrow('no access')
    answer(200, '{"return":{"page":[],"totalCount":0}}')
    await expect(run()).resolves.toEqual({ page: [], totalCount: 0 })
  })
})

describe('DataSourceChart', () => {
  it('draws the groups with labels and gives the filter of a clicked bar', async () => {
    const db = database()
    const onSelect = vi.fn()
    const { container } = render(
      <DataSourceChart
        title='Orders'
        dataSource={db.orders}
        dataSourceManager={db.manager}
        groupBy='CustomerId'
        sortBy='^count(1)'
        onSelect={onSelect}
      />,
    )
    await waitFor(() =>
      expect(container.querySelectorAll('.recharts-bar-rectangle path')).toHaveLength(3),
    )
    expect(container.textContent).toContain('Adler')
    fireEvent.click(container.querySelectorAll('.recharts-bar-rectangle path')[0])
    const point = onSelect.mock.calls[0][0]
    expect(point).toMatchObject({ category: 'Adler', value: 2 })
    expect(point.filter.predicates).toEqual([
      { fieldName: 'CustomerId', operator: '==', valueSerialized: '1' },
    ])
  })

  it('shows notes and errors', async () => {
    const db = database()
    const { rerender } = render(
      <DataSourceChart dataSource={db.orders} groupBy='CustomerId' limit={2} maxRecords={3} />,
    )
    expect(await screen.findByText(/only 3 of 4 records/)).toBeInTheDocument()
    rerender(<DataSourceChart dataSource={db.orders} groupBy='Nope' />)
    expect(await screen.findByRole('alert')).toHaveTextContent('The field "Nope" does not exist')
  })
})

describe('report editor and manager', () => {
  const orderSchema = schema.entities[1]

  it('shows the stored function of a value and changes it', () => {
    const onUpdate = vi.fn()
    render(
      <ReportChartEditor
        entitySchema={orderSchema}
        schemaRoot={schema}
        reportChartDefinition={{
          ...new ReportDefinition(),
          reportValues: ['Max(Amount)', 'weird / 2'],
          sortedBy: '^Max(Amount)',
        }}
        onUpdateDefinition={onUpdate}
      />,
    )
    const value = screen.getByRole('group', { name: 'Max of Amount' })
    expect(within(value).getByLabelText('Function')).toHaveValue('Maximum')
    expect(screen.getByText('weird / 2')).toBeInTheDocument()
    fireEvent.keyDown(within(value).getByLabelText('Function'), { key: 'ArrowDown' })
    fireEvent.click(screen.getByRole('option', { name: 'Sum' }))
    // the sorting by the replaced value is dropped
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ reportValues: ['sum(Amount)', 'weird / 2'], sortedBy: '' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Add value' }))
    expect(onUpdate.mock.lastCall![0].reportValues).toContain('count(1)')
  })

  it('sorts the reports into folders', () => {
    const r = (name: string, folder: string) => ({ ...new ReportDefinition(), name, folder })
    const tree = reportTree([r('b', 'Sales/2026'), r('a', ''), r('c', 'Sales')])
    expect(tree.map((i) => i.text)).toEqual(['Sales', 'a'])
    expect(tree[0].children!.map((i) => i.text)).toEqual(['2026', 'c'])
  })

  it('repositories with different keys are separate', async () => {
    await new LocalStorageReportRepository('A').addOrUpdateReport({
      ...new ReportDefinition(),
      name: 'x',
    })
    expect(await new LocalStorageReportRepository('A').getReports()).toHaveLength(1)
    expect(await new LocalStorageReportRepository('B').getReports()).toHaveLength(0)
  })

  it('opens, favors, changes, saves as new and deletes a report', async () => {
    const db = database()
    const service = new DataSourceReportService(db.orders, { dataSourceManager: db.manager })
    const stored = { ...new ReportDefinition(), name: 'By status', groupBy: ['Status'] }
    const save = vi.fn()
    const remove = vi.fn()
    render(
      <ReportManager
        reportCollection={[stored]}
        addOrUpdateReport={save}
        deleteReport={remove}
        canSaveReport={() => ({ success: true, reason: '' })}
        reportSerivce={service}
      />,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Add By status to the favorites' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Favorites' }))
    fireEvent.click(screen.getByText('By status'))
    // a stored report opens without editor
    expect(await screen.findByRole('figure', { name: 'By status' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/Name/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Copy' } })
    expect(screen.getByText('Not saved')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save as new report' }))
    await waitFor(() => expect(save).toHaveBeenCalledWith({ ...stored, name: 'Copy' }))
    await waitFor(() => expect(screen.queryByText('Not saved')).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    const dialog = await screen.findByRole('alertdialog').catch(() => screen.findByRole('dialog'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(remove).toHaveBeenCalled())
    expect(await screen.findByRole('button', { name: 'New report' })).toBeInTheDocument()
  })

  it('a new report stays open with its editor after it was saved', async () => {
    const db = database()
    const service = new DataSourceReportService(db.orders, { dataSourceManager: db.manager })
    const repository = new LocalStorageReportRepository('manager1')
    const getReports = vi.spyOn(repository, 'getReports')
    render(<ReportManager1 reportRepository={repository} reportSerivce={service} />)
    fireEvent.click((await screen.findAllByRole('button', { name: 'New report' }))[0])
    fireEvent.change(await screen.findByLabelText(/^Name/), { target: { value: 'Mine' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(getReports).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Mine')
    fireEvent.click(screen.getByRole('button', { name: 'Reports' }))
    expect(await screen.findByText('Mine')).toBeInTheDocument()
  })
})
