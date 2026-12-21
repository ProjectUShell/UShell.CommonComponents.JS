/* Chart, key figure, dashboard and reports. */
import React, { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { guifadSchema } from '../demo/docs/examples/GuifadExamples'
import { LocalStoreDataSource } from '../data/LocalStoreDataSource'
import { formatPeriod } from '../components/report/reportEvaluation'
import { ReportDefinition } from '../components/report/ReportDefinition'
import { LocalStorageReportRepository } from '../components/report/LocalStorageReportRepository'
import { periodsUntil } from './FigureModule'
import { checkParameters } from './moduleDescription'
import { announceRecordsChanged } from './moduleRuntime'
import { withGivenReports } from './ReportsModule'
import { findStandardModule } from './standardModules'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 3, 15, 12) })
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

const march = formatPeriod('2026-03', 'month')
const february = formatPeriod('2026-02', 'month')
const order = (id: number, customerId: number, orderDate: string, total: number) => ({
  id,
  number: 'SO-' + id,
  customerId,
  orderDate: orderDate + 'T00:00:00',
  total,
})

function show(widgetClass: string, unitOfWork: any) {
  const stores: any = {}
  const rows: any = {
    Customer: [
      { id: 1, name: 'Adler', city: 'Berlin', active: true },
      { id: 2, name: 'Berger', city: 'Rome', active: true },
    ],
    Order: [
      order(1, 1, '2026-02-10', 100),
      order(2, 1, '2026-03-10', 100),
      order(3, 2, '2026-03-31', 50),
      order(4, 2, '2026-04-01', 7),
    ],
  }
  const host: any = {
    tryGetDataSource: (name: string) => {
      const schema = guifadSchema.entities.find((e) => e.name == name)
      if (!schema || !rows[name]) return null
      if (!stores[name]) {
        stores[name] = new LocalStoreDataSource(name, schema)
        stores[name].records = rows[name]
      }
      return stores[name]
    },
    getSchemaRoot: () => guifadSchema,
    fireEvent: vi.fn(),
  }
  const widget: any = {
    widgetHost: host,
    state: { usecaseKey: 'uc', fixed: false, unitOfWork: JSON.parse(JSON.stringify(unitOfWork)) },
  }
  const Module = findStandardModule(widgetClass)!.component
  const Shell = () => {
    const [, set] = useState(0)
    host.populateChangedState = () => set((n) => n + 1)
    return <Module widget={{ ...widget }} />
  }
  return { host, stores, uow: () => widget.state.unitOfWork, ...render(<Shell />) }
}

describe('parameters', () => {
  const problemsOf = (name: string, uow: any) =>
    checkParameters(findStandardModule(name)!.parameters, uow).map((p) => p.parameter)
  it('knows groups, aggregates and objects', () => {
    const chart = { entityName: 'Order', groupBy: ['month(OrderDate)'], value: 'sum(Total)' }
    expect(problemsOf('chart', chart)).toEqual([])
    expect(problemsOf('chart', { ...chart, value: 'total' })).toEqual(['value'])
    expect(problemsOf('chart', { ...chart, format: { type: 'money' } })).toEqual(['format.type'])
  })
  it('takes objects for layout, filter and values', () => {
    const objects = { layoutDescription: { entityLayouts: [] }, filter: {}, fixedValues: {} }
    expect(problemsOf('table', { entityName: 'Order', ...objects })).toEqual([])
    expect(problemsOf('table', { entityName: 'Order', filter: 'x' })).toEqual(['filter'])
  })
  it('names fields that do not exist, also inside of groups and values', () => {
    show('chart', { entityName: 'Order', groupBy: 'month(Day)', value: ['sum(Total)', 'sum(X)'] })
    expect(screen.getByText(/no field 'Day'/)).toBeInTheDocument()
    expect(screen.getByText(/no field 'X'/)).toBeInTheDocument()
  })
})

describe('periods', () => {
  it('end with the last complete or the current one', () => {
    const day = new Date(2026, 0, 31)
    expect(periodsUntil(day, 'month', 'last', 3)).toEqual(['2025-10', '2025-11', '2025-12'])
    expect(periodsUntil(day, 'month', 'current', 2)).toEqual(['2025-12', '2026-01'])
    expect(periodsUntil(day, 'quarter', 'last', 2)).toEqual(['2025-Q3', '2025-Q4'])
    expect(periodsUntil(day, 'year', 'last', 2)).toEqual(['2024', '2025'])
    expect(periodsUntil(day, 'day', 'last', 2)).toEqual(['2026-01-29', '2026-01-30'])
  })
})

describe('key figure', () => {
  const sum = { entityName: 'Order', value: 'sum(Total)', dateField: 'OrderDate' }

  it('counts on the server without loading records', async () => {
    const m = show('figure', { entityName: 'Order', fixedValues: { CustomerId: 1 } })
    expect(await screen.findByText('2')).toBeInTheDocument()
    const source = m.stores.Order
    const loads = vi.fn()
    source.count = vi.fn(async () => 5)
    source.getRecords = loads
    act(() => announceRecordsChanged('Order'))
    expect(await screen.findByText('5')).toBeInTheDocument()
    expect(loads).not.toHaveBeenCalled()
  })
  it('compares the last complete period with the one before', async () => {
    show('figure', { ...sum, title: 'Turnover' })
    expect(await screen.findByText('150')).toBeInTheDocument()
    expect(screen.getByText(`Turnover · ${march}`)).toBeInTheDocument()
    expect(screen.getByText(/\+50/)).toHaveClass('text-success')
    expect(screen.getByText(new RegExp(`vs\\. ${february}`))).toBeInTheDocument()
  })
  it('does not compare the current period', async () => {
    show('figure', { ...sum, shownPeriod: 'current' })
    expect(await screen.findByText('7')).toBeInTheDocument()
    expect(screen.queryByText(/vs\./)).toBeNull()
  })
  it('opens the records of the period', async () => {
    const m = show('figure', { ...sum, events: { recordsOpened: 'open' } })
    fireEvent.click(await screen.findByText('150'))
    const [key, args] = m.host.fireEvent.mock.calls[0]
    expect(key).toBe('open')
    expect(args).toMatchObject({ entityName: 'Order', label: march, value: 150 })
    const { page } = await m.stores.Order.getRecords(args.filter, { pageNumber: 1, pageSize: 9 })
    expect(page.map((r: any) => r.id)).toEqual([2, 3])
  })
  it('shows them in a dialog without a command', async () => {
    show('figure', sum)
    fireEvent.click(await screen.findByText('150'))
    const dialog = await screen.findByRole('dialog', { name: `Orders: ${march}` })
    expect(await within(dialog).findByText('SO-3')).toBeInTheDocument()
    expect(within(dialog).queryByText('SO-4')).toBeNull()
    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Close' }).pop()!)
  })
  it('is no button when a click does nothing', async () => {
    show('figure', { ...sum, showRecords: false })
    await screen.findByText('150')
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('does not show a number of a part of the records', async () => {
    show('figure', { entityName: 'Order', value: 'sum(Total)', maxRecords: 2 })
    expect(await screen.findByText(/only 2 of 4 records/)).toBeInTheDocument()
  })
})

describe('chart', () => {
  it('starts the command with the filter of the clicked month', async () => {
    const m = show('chart', {
      entityName: 'Order',
      groupBy: 'month(OrderDate)',
      fixedValues: { CustomerId: 2 },
      events: { recordsOpened: 'open' },
    })
    const bars = () => m.container.querySelectorAll('.recharts-bar-rectangle path')
    await waitFor(() => expect(bars()).toHaveLength(2))
    fireEvent.click(bars()[0])
    const [key, args] = m.host.fireEvent.mock.calls[0]
    expect(key).toBe('open')
    expect(args).toMatchObject({ entityName: 'Order', label: march, value: 1 })
    const { page } = await m.stores.Order.getRecords(args.filter, { pageNumber: 1, pageSize: 9 })
    expect(page.map((r: any) => r.id)).toEqual([3])
  })
})

describe('dashboard', () => {
  const cards = [
    {
      id: 'n',
      title: 'Orders',
      widgetClass: 'figure',
      unitOfWorkDefaults: { entityName: 'Order' },
    },
    {
      id: 'c',
      title: 'Customers',
      widgetClass: 'table',
      unitOfWorkDefaults: { entityName: 'Customer' },
    },
  ]
  it('shows the modules; fixed values only go to entities with such a field', async () => {
    show('dashboard', { cards, fixedValues: { CustomerId: 2 } })
    expect(await screen.findByText('2')).toBeInTheDocument()
    expect(await screen.findByRole('row', { name: /Adler/ })).toBeInTheDocument()
    // the heading of the card, not a second one of the module
    expect(screen.getAllByText('Customers')).toHaveLength(1)
  })
  it('keeps the arrangement and the state of the cards in the use case', async () => {
    const m = show('dashboard', { cards })
    fireEvent.click(screen.getByRole('button', { name: 'Customize' }))
    fireEvent.click(screen.getByRole('button', { name: 'Options of Orders' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Remove' }))
    expect(m.uow().viewState.layout.cards.find((c: any) => c.id == 'n').hidden).toBe(true)
    await waitFor(() => expect(screen.queryByText('Orders')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(m.uow().viewState.layout).toBeNull()
    expect(await screen.findByRole('group', { name: 'Orders' })).toBeInTheDocument()
  })
  it('loads the cards again', async () => {
    const m = show('dashboard', { cards })
    await screen.findByText('4')
    m.stores.Order.records = m.stores.Order.records.slice(1)
    fireEvent.click(screen.getByRole('button', { name: 'Load again' }))
    expect(await screen.findByText('3')).toBeInTheDocument()
  })
  it('a table sorts by a field that is no column', async () => {
    show('table', {
      entityName: 'Order',
      fields: ['Number'],
      sorting: [{ key: 'OrderDate', descending: true }],
    })
    await screen.findByText('SO-4')
    const numbers = screen.getAllByText(/^SO-/).map((e) => e.textContent)
    expect(numbers).toEqual(['SO-4', 'SO-3', 'SO-2', 'SO-1'])
  })
  it('names a card without module', () => {
    show('dashboard', { cards: [{ id: 'x', title: 'X', widgetClass: 'nothing' }] })
    expect(screen.getByText(/'nothing' is not a standard module/)).toBeInTheDocument()
  })
})

describe('reports', () => {
  const given = [{ name: 'Per month', type: 'Table' as const, groupBy: ['month(OrderDate)'] }]
  it('given reports cannot be changed, own ones can', async () => {
    const r = withGivenReports(given, new LocalStorageReportRepository('test'))
    const own = { ...new ReportDefinition(), name: 'Mine' }
    expect(r.canSaveReport({ ...own, name: 'Per month' }).success).toBe(false)
    await expect(r.deleteReport({ ...own, name: 'Per month' })).rejects.toThrow()
    await r.addOrUpdateReport(own)
    expect((await r.getReports()).map((x) => x.name)).toEqual(['Per month', 'Mine'])
  })
  it('opens a report at the start and keeps the open one', async () => {
    const m = show('reports', { entityName: 'Order', reports: given, report: 'Per month' })
    expect(await screen.findByRole('button', { name: 'Edit' })).toBeInTheDocument()
    await waitFor(() => expect(m.uow().viewState?.report).toBe('Per month'))
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(await screen.findByRole('button', { name: 'Save' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
  })
  it('starts with the list', async () => {
    show('reports', { entityName: 'Order', reports: given })
    expect(await screen.findByText('Per month')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
  })
})
