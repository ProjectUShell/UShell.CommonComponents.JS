/* List with detail, board, calendar and timeline. */
import React, { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { guifadSchema } from '../demo/docs/examples/GuifadExamples'
import { LocalStoreDataSource } from '../data/LocalStoreDataSource'
import { announceRecordsChanged, VIEW_STATE_DELAY } from './moduleRuntime'
import { checkParameters } from './moduleDescription'
import { findStandardModule } from './standardModules'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const rowsOf = (): any => ({
  Country: [
    { id: 1, name: 'Germany' },
    { id: 2, name: 'France' },
  ],
  Customer: ['Adler', 'Berger', 'Corvus'].map((name, i) => ({
    id: i + 1,
    name,
    city: 'Berlin',
    countryId: (i % 2) + 1,
    active: true,
  })),
  Order: [
    { id: 11, number: 'SO-11', customerId: 1, orderDate: '2026-03-10T00:00:00', total: 5 },
    { id: 21, number: 'SO-21', customerId: 2, orderDate: '2026-03-12T00:00:00', total: 7 },
  ],
  SalesRep: [],
})

function show(widgetClass: string, unitOfWork: any) {
  const stores: any = {}
  const rows = rowsOf()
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
    populateChangedState: vi.fn(),
    fireEvent: vi.fn(),
    closeUsecase: vi.fn(),
  }
  const widget: any = {
    widgetHost: host,
    state: { usecaseKey: 'uc', fixed: false, unitOfWork: JSON.parse(JSON.stringify(unitOfWork)) },
  }
  const Module = findStandardModule(widgetClass)!.component
  // like the shell: a new rendering after every change of the state
  const Shell = () => {
    const [, set] = useState(0)
    host.populateChangedState = () => set((n) => n + 1)
    return <Module widget={{ ...widget }} />
  }
  const result = render(<Shell />)
  return { host, widget, uow: () => widget.state.unitOfWork, stores, ...result, Shell }
}

const nameField = () => screen.findByLabelText<HTMLInputElement>(/^Name/)
const row = (text: string) => screen.findByRole('row', { name: new RegExp(text) })

describe('list with detail', () => {
  const orders = {
    title: 'Orders',
    widgetClass: 'table',
    keyField: 'CustomerId',
    unitOfWorkDefaults: { entityName: 'Order' },
  }
  const details = [{ title: 'Data', widgetClass: 'form' }, orders]

  it('shows the form of the selected record', async () => {
    const m = show('list-detail', { entityName: 'Customer' })
    expect(screen.getByText('No record selected')).toBeInTheDocument()
    fireEvent.click(await row('Berger'))
    await waitFor(async () => expect((await nameField()).value).toBe('Berger'))
    expect(m.uow().selectedKeys).toEqual([2])
    fireEvent.click(await row('Corvus'))
    await waitFor(async () => expect((await nameField()).value).toBe('Corvus'))
  })

  it('starts with a record and shows what belongs to it', async () => {
    show('master-detail', { entityName: 'Customer', recordKey: 2, details })
    await waitFor(async () => expect((await nameField()).value).toBe('Berger'))
    fireEvent.click(screen.getByRole('tab', { name: 'Orders' }))
    expect(await screen.findByText('SO-21')).toBeInTheDocument()
    expect(screen.queryByText('SO-11')).toBeNull()
    fireEvent.click(await row('Adler'))
    expect(await screen.findByText('SO-11')).toBeInTheDocument()
    expect(screen.queryByText('SO-21')).toBeNull()
  })

  it('asks before unsaved input is lost', async () => {
    const m = show('list-detail', { entityName: 'Customer', recordKey: 1 })
    await waitFor(async () => expect((await nameField()).value).toBe('Adler'))
    fireEvent.change(await nameField(), { target: { value: 'Adler 2' } })
    fireEvent.click(await row('Berger'))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByText('Cancel'))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect((await nameField()).value).toBe('Adler 2')
    expect(m.uow().selectedKeys ?? [1]).toEqual([1])

    fireEvent.click(await row('Berger'))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByText('Discard'))
    await waitFor(async () => expect((await nameField()).value).toBe('Berger'))
    // the former input does not come back
    fireEvent.click(await row('Adler'))
    await waitFor(async () => expect((await nameField()).value).toBe('Adler'))
  })

  it('keeps unsaved input and selection when the user comes back', async () => {
    const m = show('list-detail', { entityName: 'Customer', recordKey: 1 })
    fireEvent.click(await row('Berger'))
    await waitFor(async () => expect((await nameField()).value).toBe('Berger'))
    fireEvent.change(await nameField(), { target: { value: 'Berger 2' } })
    await act(() => new Promise((r) => setTimeout(r, VIEW_STATE_DELAY + 50)))
    m.unmount()
    render(<m.Shell />)
    await waitFor(async () => expect((await nameField()).value).toBe('Berger 2'))
    // the restored input is unsaved as well
    fireEvent.click(await row('Adler'))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByText('Discard'))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  })

  it('creates a record and goes on with it', async () => {
    const m = show('list-detail', {
      entityName: 'Customer',
      recordKey: 1,
      details,
      defaultValues: { Active: true },
    })
    fireEvent.click(await screen.findByRole('button', { name: 'New Customer' }))
    await waitFor(async () => expect((await nameField()).value).toBe(''))
    // orders need a customer
    expect(screen.queryByRole('tab', { name: 'Orders' })).toBeNull()
    fireEvent.change(await nameField(), { target: { value: 'Delta' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    expect(await row('Delta')).toBeInTheDocument()
    await waitFor(() => expect(m.uow().selectedKeys?.length).toBe(1))
    expect(await screen.findByRole('tab', { name: 'Orders' })).toBeInTheDocument()
    await waitFor(async () => expect((await nameField()).value).toBe('Delta'))
  })

  it('is empty after deleting the record', async () => {
    const m = show('list-detail', { entityName: 'Customer', recordKey: 3 })
    await waitFor(async () => expect((await nameField()).value).toBe('Corvus'))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByText('Delete'))
    expect(await screen.findByText('No record selected')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('row', { name: /Corvus/ })).toBeNull())
    expect(m.uow().selectedKeys).toEqual([])
  })

  it('a double click runs the command', async () => {
    const m = show('list-detail', { entityName: 'Customer', events: { recordOpened: 'open' } })
    fireEvent.doubleClick(await row('Adler'))
    expect(m.host.fireEvent).toHaveBeenCalledWith('open', expect.objectContaining({ key: 1 }))
  })

  it('says what is wrong with a detail', async () => {
    const parameters = findStandardModule('list-detail')!.parameters
    expect(
      checkParameters(parameters, { entityName: 'Customer', details: [{ title: 'x' }] }).map(
        (p) => p.parameter,
      ),
    ).toEqual(['details.0.widgetClass'])
    show('list-detail', {
      entityName: 'Customer',
      recordKey: 1,
      details: [{ title: 'x', widgetClass: 'nothing' }],
    })
    expect(await screen.findByText(/'nothing' is not a standard module/)).toBeInTheDocument()
  })
})

describe('board', () => {
  it('shows cards by a lookup and opens the dialog', async () => {
    show('kanban', { entityName: 'Customer', columnField: 'CountryId' })
    expect(await screen.findByText('Germany')).toBeInTheDocument()
    fireEvent.click(await screen.findByText('Berger'))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('a command gets the opened record, others load again after a change', async () => {
    const m = show('kanban', {
      entityName: 'Customer',
      columnField: 'CountryId',
      events: { recordOpened: 'open' },
    })
    fireEvent.click(await screen.findByText('Berger'))
    expect(m.host.fireEvent).toHaveBeenCalledWith('open', expect.objectContaining({ key: 2 }))
    m.stores.Customer.records = [...m.stores.Customer.records].filter((r: any) => r.id != 2)
    act(() => announceRecordsChanged('Customer'))
    await waitFor(() => expect(screen.queryByText('Berger')).toBeNull())
  })

  it('names a field that does not exist', () => {
    show('kanban', { entityName: 'Customer', columnField: 'Status' })
    expect(screen.getByText(/has no field 'Status'/)).toBeInTheDocument()
  })
})

describe('calendar and timeline', () => {
  const dates = { entityName: 'Order', startField: 'OrderDate' }
  const viewState = { view: 'month', date: '2026-03-01' }

  it('shows the records of the month and opens them', async () => {
    show('calendar', { ...dates, viewState })
    fireEvent.click(await screen.findByText('SO-11'))
    expect(await screen.findByRole('dialog', { name: /SO-11/ })).toBeInTheDocument()
  })

  it('remembers the shown month', async () => {
    const m = show('calendar', { ...dates, viewState })
    await screen.findByText('SO-11')
    fireEvent.click(screen.getByRole('button', { name: 'Forward' }))
    await waitFor(() => expect(m.uow().viewState?.date).toMatch(/^2026-04/), { timeout: 2000 })
    m.unmount()
    render(<m.Shell />)
    await waitFor(() => expect(screen.queryByText('SO-11')).toBeNull())
  })

  it('shows the records in rows', async () => {
    show('timeline', { ...dates, rowField: 'CustomerId', viewState })
    expect(await screen.findByText('Adler')).toBeInTheDocument()
    expect(await screen.findByText(/SO-11/)).toBeInTheDocument()
  })

  it('checks lists of choices', () => {
    const { parameters } = findStandardModule('calendar')!
    const wrong = checkParameters(parameters, { ...dates, views: ['year'], hours: { from: '7' } })
    expect(wrong.map((p) => p.parameter)).toEqual(['views', 'hours'])
  })
})
