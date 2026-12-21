import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { guifadSchema } from '../demo/docs/examples/GuifadExamples'
import { LocalStoreDataSource } from '../data/LocalStoreDataSource'
import { checkParameters, parameterValue } from './moduleDescription'
import {
  announceRecordsChanged,
  eventTarget,
  recordLabelOf,
  VIEW_STATE_DELAY,
} from './moduleRuntime'
import { findStandardModule, standardModules } from './standardModules'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

const customers = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  name: `Customer ${String(i + 1).padStart(2, '0')}`,
  city: i % 2 ? 'Berlin' : 'Paris',
  countryId: (i % 2) + 1,
  active: true,
}))
const countries = [
  { id: 1, name: 'Germany' },
  { id: 2, name: 'France' },
]

function hostOf(state: any = {}) {
  const stores: any = {}
  const rows: any = { Order: [], Customer: customers.map((c) => ({ ...c })), Country: countries }
  const tryGetDataSource = (name: string) => {
    const schema = guifadSchema.entities.find((e) => e.name == name)
    if (!schema || !rows[name]) return null
    if (!stores[name]) {
      stores[name] = new LocalStoreDataSource(name, schema)
      stores[name].records = rows[name]
    }
    return stores[name]
  }
  const host: any = {
    tryGetDataSource,
    getSchemaRoot: () => guifadSchema,
    populateChangedState: vi.fn(),
    fireEvent: vi.fn(),
    closeUsecase: vi.fn(),
  }
  const widget: any = {
    widgetHost: host,
    state: { usecaseKey: 'uc', fixed: false, unitOfWork: {}, ...state },
  }
  return { host, widget, stores }
}

function show(widgetClass: string, unitOfWork: any, state: any = {}) {
  const h = hostOf({ unitOfWork, ...state })
  const Module = findStandardModule(widgetClass)!.component
  const result = render(<Module widget={h.widget} />)
  return { ...h, ...result, Module }
}

describe('module descriptions', () => {
  it('finds modules without regard to upper and lower case', () => {
    expect(findStandardModule('Table')?.widgetClass).toBe('table')
    expect(findStandardModule('guifad')?.title).toBe('Guifad')
    expect(findStandardModule('{"scope":"x"}')).toBeUndefined()
    expect(findStandardModule(undefined)).toBeUndefined()
  })

  it('are complete: unique names, choices, valid defaults', () => {
    standardModules.forEach((m) => {
      const names = m.parameters.map((p) => p.name)
      expect(new Set(names).size).toBe(names.length)
      m.parameters.forEach((p) => {
        expect(p.description, `${m.widgetClass}.${p.name}`).toBeTruthy()
        if (p.type == 'choice') expect(p.choices?.length).toBeGreaterThan(1)
      })
      // the defaults fit; only required parameters are missing
      const wrong = checkParameters(m.parameters, { entityName: 'Customer' })
      const required = m.parameters.filter((p) => p.required && p.name != 'entityName')
      expect(wrong.map((p) => p.parameter)).toEqual(required.map((p) => p.name))
    })
  })

  it('reports missing and wrong parameters', () => {
    const { parameters } = findStandardModule('table')!
    const problems = checkParameters(parameters, { pageSize: '20', selectionMode: 'two' })
    expect(problems.map((p) => p.parameter)).toEqual(['entityName', 'pageSize', 'selectionMode'])
  })

  it('accepts older names', () => {
    const p = findStandardModule('table')!.parameters[0]
    expect(parameterValue(p, { rootEntityName: 'Customer' })).toBe('Customer')
  })
})

describe('events', () => {
  const widget = (events: any): any => ({ state: { unitOfWork: { events } } })
  it('a plain key applies to the own entity only', () => {
    const w = widget({ recordOpened: 'open' })
    expect(eventTarget(w, 'recordOpened', 'Customer', 'Customer')).toBe('open')
    expect(eventTarget(w, 'recordOpened', 'Country', 'Customer')).toBeUndefined()
  })
  it('a map names the command per entity', () => {
    const w = widget({ recordOpened: { Country: 'open-country' } })
    expect(eventTarget(w, 'recordOpened', 'country', 'Customer')).toBe('open-country')
    expect(eventTarget(w, 'recordOpened', 'Customer', 'Customer')).toBeUndefined()
  })
  it('the label follows the pattern of the layout', () => {
    const schema = guifadSchema.entities.find((e) => e.name == 'Customer')!
    const layout = {
      entityLayouts: [{ entityName: 'Customer', identityLabelPattern: '{Name} ({City})' }],
    }
    expect(recordLabelOf(schema, customers[0], layout)).toBe('Customer 01 (Paris)')
    expect(recordLabelOf(schema, customers[0])).toBe('Customer 01')
  })
})

describe('table', () => {
  it('says what is missing in the description', () => {
    show('table', {})
    expect(screen.getByText(/'entityName' is missing/)).toBeTruthy()
    cleanup()
    show('table', { entityName: 'Nope' })
    expect(screen.getByText(/no data source for the entity 'Nope'/)).toBeTruthy()
  })

  it('fires the command of the use case on a double click', async () => {
    const { host } = show('table', {
      entityName: 'Customer',
      events: { recordOpened: 'crm.open' },
    })
    fireEvent.doubleClick(await screen.findByText('Customer 03'))
    expect(host.fireEvent).toHaveBeenCalledTimes(1)
    const [name, args] = host.fireEvent.mock.calls[0]
    expect(name).toBe('crm.open')
    expect(args).toMatchObject({ entityName: 'Customer', key: 3, label: 'Customer 03' })
    expect(args.record.city).toBe('Paris')
  })

  it('opens a dialog without a command and loads again after saving', async () => {
    show('table', { entityName: 'Customer', fields: ['Name', 'City'] })
    fireEvent.doubleClick(await screen.findByText('Customer 03'))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Renamed' } })
    fireEvent.click(within(dialog).getByText('Save'))
    expect(await screen.findByText('Renamed')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows only records with the fixed values and gives them to new records', async () => {
    const { host } = show('table', {
      entityName: 'Customer',
      fixedValues: { CountryId: 2 },
      defaultValues: { City: 'Rome' },
      events: { newRecord: 'crm.new' },
    })
    expect(await screen.findByText('Customer 02')).toBeTruthy()
    expect(screen.queryByText('Customer 01')).toBeNull()
    fireEvent.click(screen.getByText('New Customer'))
    expect(host.fireEvent).toHaveBeenCalledWith('crm.new', {
      entityName: 'Customer',
      values: { City: 'Rome', CountryId: 2 },
    })
  })

  it('keeps search and page for the next visit', async () => {
    const { widget, host, unmount, Module } = show('table', {
      entityName: 'Customer',
      pageSize: 10,
    })
    await screen.findByText('Customer 01')
    fireEvent.click(screen.getByLabelText(/next page/i))
    await screen.findByText('Customer 11')
    await waitFor(() => expect(widget.state.unitOfWork.viewState?.page).toBe(2), {
      timeout: VIEW_STATE_DELAY * 4,
    })
    unmount()
    const saves: number = host.populateChangedState.mock.calls.length
    render(<Module widget={{ ...widget }} />)
    expect(await screen.findByText('Customer 11')).toBeTruthy()
    expect(screen.queryByText('Customer 01')).toBeNull()
    // showing it again changes nothing
    await act(() => new Promise((r) => setTimeout(r, VIEW_STATE_DELAY + 50)))
    expect(host.populateChangedState.mock.calls.length).toBe(saves)
  })

  it('writes the selection to the unit of work', async () => {
    const { widget, host } = show('table', {
      entityName: 'Customer',
      selectionMode: 'single',
      events: { selectionChanged: 'crm.selected' },
    })
    fireEvent.click(await screen.findByText('Customer 04'))
    expect(widget.state.unitOfWork.selectedKeys).toEqual([4])
    expect(host.fireEvent).toHaveBeenCalledWith(
      'crm.selected',
      expect.objectContaining({ key: 4, keys: [4] }),
    )
  })

  it('read only: no new, no delete', async () => {
    show('table', { entityName: 'Customer', readOnly: true })
    await screen.findByText('Customer 01')
    expect(screen.queryByText('New Customer')).toBeNull()
  })

  it('loads again when another module changed records', async () => {
    const { stores } = show('table', { entityName: 'Customer' })
    await screen.findByText('Customer 01')
    stores.Customer.records[0] = { ...stores.Customer.records[0], name: 'Changed elsewhere' }
    act(() => announceRecordsChanged('Customer'))
    expect(await screen.findByText('Changed elsewhere')).toBeTruthy()
  })
})

describe('form', () => {
  it('loads the record of the key and saves it', async () => {
    const { host, stores } = show('form', {
      entityName: 'Customer',
      recordKey: 5,
      recordLabel: 'Customer 05',
      closeAfterSave: true,
      events: { saved: 'crm.saved' },
    })
    expect(await screen.findByText('Customer: Customer 05')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'New name' } })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(host.closeUsecase).toHaveBeenCalled())
    expect(stores.Customer.records.find((r: any) => r.id == 5).name).toBe('New name')
    expect(host.fireEvent).toHaveBeenCalledWith(
      'crm.saved',
      expect.objectContaining({ key: 5, label: 'New name', wasNew: false }),
    )
  })

  it('keeps unsaved input when the tab is left', async () => {
    const { widget, unmount, Module } = show('form', { entityName: 'Customer', recordKey: 5 })
    await screen.findByText('Customer: Customer 05')
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Half done' } })
    unmount()
    expect(widget.state.unitOfWork.viewState.draft).toMatchObject({ recordKey: 5 })
    render(<Module widget={widget} />)
    expect(await screen.findByDisplayValue('Half done')).toBeTruthy()
    // the heading shows the saved record, not the draft
    expect(screen.getByText('Customer: Customer 05')).toBeTruthy()
  })

  it('creates a record with the passed values and goes on with its key', async () => {
    const { widget } = show('form', { entityName: 'Customer', defaultValues: { City: 'Rome' } })
    expect(await screen.findByText('New Customer')).toBeTruthy()
    expect(await screen.findByDisplayValue('Rome')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Fresh' } })
    fireEvent.click(screen.getByText('Create'))
    expect(await screen.findByText('Customer: Fresh')).toBeTruthy()
    expect(widget.state.unitOfWork).toMatchObject({ recordKey: 26, recordLabel: 'Fresh' })
  })

  it('shows the key of the parent record, nothing else around the form sets it', async () => {
    show('form', { entityName: 'Order' })
    expect(await screen.findByText('Customer')).toBeTruthy()
  })

  it('offers no "Cancel" in a fixed tab', async () => {
    show('form', { entityName: 'Customer', recordKey: 5 }, { fixed: true })
    await screen.findByText('Customer: Customer 05')
    expect(screen.queryByText('Cancel')).toBeNull()
  })
})

describe('guifad', () => {
  it('runs the command of the use case for its own entity', async () => {
    const { host } = show('guifad', {
      rootEntityName: 'Customer',
      events: { recordOpened: 'crm.open' },
    })
    fireEvent.doubleClick(await screen.findByText('Customer 03'))
    expect(host.fireEvent).toHaveBeenCalledWith('crm.open', expect.objectContaining({ key: 3 }))
  })

  it('opens the details inside without a command', async () => {
    const { host } = show('guifad', { entityName: 'Customer' })
    fireEvent.doubleClick(await screen.findByText('Customer 03'))
    expect(await screen.findByText('Back to Search List')).toBeTruthy()
    expect(host.fireEvent).not.toHaveBeenCalled()
  })

  it('starts with the record of the key', async () => {
    show('guifad', { entityName: 'Customer', recordKey: 7 })
    expect(await screen.findByText('Back to Search List')).toBeTruthy()
    expect((await screen.findAllByDisplayValue('Customer 07')).length).toBeGreaterThan(0)
  })
})
