/* Text, web page and start page. */
import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { guifadSchema } from '../demo/docs/examples/GuifadExamples'
import { LocalStoreDataSource } from '../data/LocalStoreDataSource'
import { fillAddress } from './moduleAddress'
import { announceRecordsChanged } from './moduleRuntime'
import { findStandardModule } from './standardModules'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

function show(widgetClass: string, unitOfWork: any) {
  const customers: any = new LocalStoreDataSource(
    'Customer',
    guifadSchema.entities.find((e) => e.name == 'Customer')!,
  )
  customers.records = [
    { id: 1, name: 'Adler', countryId: 1, active: true },
    { id: 2, name: 'Berger', countryId: 1, active: false },
    { id: 3, name: 'Corvus', countryId: 2, active: true },
  ]
  const host: any = {
    tryGetDataSource: (name: string) => (name == 'Customer' ? customers : null),
    getSchemaRoot: () => guifadSchema,
    tryGetModuleBaseUrl: () => 'https://app.example/crm',
    populateChangedState: vi.fn(),
    fireEvent: vi.fn(),
  }
  const Module = findStandardModule(widgetClass)!.component
  render(
    <Module widget={{ widgetHost: host, state: { usecaseKey: 'uc', unitOfWork } as any } as any} />,
  )
  return { host, customers }
}

describe('text', () => {
  it('shows the text and starts commands', () => {
    const { host } = show('text', {
      title: 'Help',
      text: ['## First steps', '', 'Start with a [customer](command:crm.new?country=3).'],
    })
    expect(screen.getByRole('heading', { name: 'First steps' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'customer' }))
    expect(host.fireEvent).toHaveBeenCalledWith('crm.new', { country: '3' })
  })

  it('loads a file next to the module.json', async () => {
    const fetch = vi.fn(
      async () =>
        new Response('![Logo](logo.png) from the file', {
          headers: { 'content-type': 'text/markdown' },
        }),
    )
    vi.stubGlobal('fetch', fetch)
    show('markdown', { url: 'help/start.md' })
    expect(await screen.findByText(/from the file/)).toBeInTheDocument()
    expect((fetch.mock.calls as any)[0][0]).toBe('https://app.example/crm/help/start.md')
    expect(screen.getByRole<HTMLImageElement>('img').src).toBe(
      'https://app.example/crm/help/logo.png',
    )
  })

  it('says when the file is missing or a web page', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    )
    show('text', { url: 'a.md' })
    expect(await screen.findByText(/answered 404/)).toBeInTheDocument()
    cleanup()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html>', { headers: { 'content-type': 'text/html' } })),
    )
    show('text', { url: 'a.md' })
    expect(await screen.findByText(/no text file/)).toBeInTheDocument()
  })

  it('lists the headings', async () => {
    show('text', { text: '# One\n\n## Two', showContents: true })
    expect(await screen.findByRole('link', { name: 'Two' })).toBeInTheDocument()
  })

  it('names missing and wrong parameters', () => {
    show('text', {})
    expect(screen.getByText(/'text' or 'url' is missing/)).toBeInTheDocument()
    cleanup()
    show('text', { text: 5 })
    expect(screen.getByText(/a text or a list of lines/)).toBeInTheDocument()
  })
})

describe('web page', () => {
  const frame = () => document.querySelector('iframe')

  it('fills the address with encoded values', () => {
    show('web-page', {
      url: 'https://x.example/c/{recordKey}?n={record.Name}',
      recordKey: '../a b',
      record: { Name: 'A&B' },
    })
    expect(frame()!.src).toBe('https://x.example/c/..%2Fa%20b?n=A%26B')
    expect(frame()!.getAttribute('sandbox')).toContain('allow-scripts')
    expect(frame()!.getAttribute('sandbox')).not.toContain('top-navigation')
  })

  it('only allows what is declared', () => {
    show('iframe', { url: 'page.html', permissions: ['forms', 'camera'] })
    expect(frame()!.src).toBe('https://app.example/crm/page.html')
    expect(frame()!.getAttribute('sandbox')).toBe('allow-forms')
    expect(frame()!.getAttribute('allow')).toBe('camera')
  })

  it('shows no page without value or with a script', () => {
    show('web-page', { url: 'https://x.example/{recordKey}' })
    expect(frame()).toBeNull()
    expect(screen.getByText(/no value for \{recordKey\}/)).toBeInTheDocument()
    cleanup()
    show('web-page', { url: 'javascript:alert(1)' })
    expect(frame()).toBeNull()
    expect(screen.getByText(/is no web address/)).toBeInTheDocument()
    // a value cannot become the protocol
    expect(fillAddress('{url}', { url: 'javascript:x' }).url).toBe('javascript%3Ax')
  })

  it('does not show the application in itself', () => {
    vi.spyOn(window, 'frameElement', 'get').mockReturnValue({ src: 'https://app.example/x' } as any)
    show('web-page', { url: '/x' })
    expect(frame()).toBeNull()
    expect(screen.getByText(/leads to this application itself/)).toBeInTheDocument()
    cleanup()
    show('web-page', { url: '/y' })
    expect(frame()).not.toBeNull()
    vi.restoreAllMocks()
  })

  it('loads again', () => {
    show('web-page', { url: 'https://x.example/', showToolbar: true })
    const before = frame()
    fireEvent.click(screen.getByRole('button', { name: 'Load again' }))
    expect(frame()).not.toBe(before)
  })
})

describe('start page', () => {
  it('starts commands and opens addresses', () => {
    const { host } = show('start-page', {
      tiles: [
        { title: 'Customers', command: 'crm.nav', group: 'Daily' },
        { title: 'Handbook', url: 'help.pdf' },
      ],
    })
    expect(screen.getByRole('heading', { name: 'Daily' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Customers' }))
    expect(host.fireEvent).toHaveBeenCalledWith('crm.nav', {})
    expect(screen.getByRole<HTMLAnchorElement>('link', { name: 'Handbook' }).href).toBe(
      'https://app.example/crm/help.pdf',
    )
  })

  it('counts records and counts again after a change', async () => {
    const { host, customers } = show('tiles', {
      tiles: [
        { title: 'All', command: 'a', entityName: 'Customer' },
        {
          title: 'Active',
          command: 'b',
          entityName: 'Customer',
          fixedValues: { Active: true },
          values: { kind: 'x' },
        },
      ],
    })
    expect(await screen.findByRole('button', { name: /All.*3/ })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /Active.*2/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Active/ }))
    const [command, args] = host.fireEvent.mock.lastCall
    expect(command).toBe('b')
    expect(args).toMatchObject({ entityName: 'Customer', label: 'Active', kind: 'x' })
    expect(args.filter.predicates[0].fieldName).toBe('Active')
    customers.records = customers.records.slice(0, 1)
    act(() => announceRecordsChanged('Customer'))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Active.*1/ })).toBeInTheDocument(),
    )
  })

  it('still works when the records cannot be counted', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    show('start-page', { tiles: [{ title: 'A', command: 'a', entityName: 'Nothing' }] })
    await waitFor(() => expect(warn).toHaveBeenCalled())
    expect(screen.getByRole('button', { name: 'A' })).toBeInTheDocument()
    warn.mockRestore()
  })

  it('names tiles without target', () => {
    show('start-page', { tiles: [{ title: 'A' }, { title: 'B', url: 'javascript:x' }] })
    expect(screen.getByText(/entry 1: 'command' or 'url' is missing/)).toBeInTheDocument()
    expect(screen.getByText(/entry 2: 'javascript:x' is no web address/)).toBeInTheDocument()
  })
})
