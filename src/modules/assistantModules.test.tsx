/* Assistant, import, documents and file explorer. */
import React, { useState } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { guifadSchema } from '../demo/docs/examples/GuifadExamples'
import { demoFileService } from '../demo/docs/examples/FileExamples'
import { LocalStoreDataSource } from '../data/LocalStoreDataSource'
import { VIEW_STATE_DELAY } from './moduleRuntime'
import { checkParameters } from './moduleDescription'
import { findStandardModule } from './standardModules'
import { matchesValues } from './WizardModule'

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:test')
  URL.revokeObjectURL = vi.fn()
  if (!Blob.prototype.arrayBuffer)
    Blob.prototype.arrayBuffer = function () {
      return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as ArrayBuffer)
        reader.readAsArrayBuffer(this)
      })
    }
})
afterEach(() => {
  cleanup()
  localStorage.clear()
})

const field = (name: string, type = 'String', extra: any = {}) => ({
  name,
  type,
  required: false,
  maxLength: 0,
  setabilityFlags: 7,
  ...extra,
})
const documentEntity: any = {
  name: 'CustomerDocument',
  namePlural: 'CustomerDocuments',
  primaryKeyIndexName: 'PK',
  indices: [
    { name: 'PK', unique: true, memberFieldNames: ['Id'] },
    { name: 'FK_Customer', unique: false, memberFieldNames: ['CustomerId'] },
  ],
  fields: [
    field('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
    field('CustomerId', 'Int32', { required: true }),
    field('FileName', 'String', { required: true, identityLabel: true }),
    field('Category', 'String'),
    field('FileKey', 'String', { systemInternal: true }),
  ],
}
const schema: any = {
  ...guifadSchema,
  entities: [...guifadSchema.entities, documentEntity],
  relations: [
    ...guifadSchema.relations,
    {
      name: 'Customer_Document',
      primaryEntityName: 'Customer',
      foreignEntityName: 'CustomerDocument',
      foreignKeyIndexName: 'FK_Customer',
      isLookupRelation: false,
      foreignEntityIsMultiple: true,
      primaryNavigationName: 'Documents',
      foreignNavigationName: 'Customer',
    },
  ],
}

const rowsOf = (): any => ({
  Country: [
    { id: 1, name: 'Germany' },
    { id: 2, name: 'France' },
  ],
  Customer: ['Adler', 'Berger'].map((name, i) => ({
    id: i + 1,
    name,
    city: 'Berlin',
    countryId: 1,
    active: true,
  })),
  CustomerDocument: [
    { id: 1, customerId: 1, fileName: 'a.txt', category: 'Offer', fileKey: '/templates/a.txt' },
    { id: 2, customerId: 2, fileName: 'b.txt', category: 'Offer', fileKey: '/templates/b.txt' },
    { id: 3, customerId: 2, fileName: 'c.txt', category: 'Other', fileKey: '/templates/c.txt' },
  ],
  Order: [],
  SalesRep: [],
})

function show(widgetClass: string, unitOfWork: any, fixed = false) {
  const stores: any = {}
  const rows = rowsOf()
  const host: any = {
    tryGetDataSource: (name: string) => {
      const entity = schema.entities.find((e: any) => e.name == name)
      if (!entity || !rows[name]) return null
      if (!stores[name]) {
        stores[name] = new LocalStoreDataSource(name, entity)
        stores[name].records = rows[name]
      }
      return stores[name]
    },
    getSchemaRoot: () => schema,
    getServiceByName: (name: string) => {
      if (name != 'crm.files') throw new Error(`No service '${name}' is declared by the modules`)
      return demoFileService
    },
    fireEvent: vi.fn(),
    closeUsecase: vi.fn(),
  }
  const widget: any = {
    widgetHost: host,
    state: { usecaseKey: 'uc', fixed, unitOfWork: JSON.parse(JSON.stringify(unitOfWork)) },
  }
  const Module = findStandardModule(widgetClass)!.component
  const Shell = () => {
    const [, set] = useState(0)
    host.populateChangedState = () => set((n) => n + 1)
    return <Module widget={{ ...widget }} />
  }
  const result = render(<Shell />)
  const records = async (name: string) => (await host.tryGetDataSource(name).getRecords()).page
  return { host, uow: () => widget.state.unitOfWork, records, ...result, Shell }
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const nameField = () => screen.findByLabelText<HTMLInputElement>(/^Name/)
const enter = async (value: string) => fireEvent.change(await nameField(), { target: { value } })
const choose = (...files: File[]) =>
  fireEvent.change(screen.getByTestId('file-input'), { target: { files } })
const waitForState = () => act(() => new Promise((r) => setTimeout(r, VIEW_STATE_DELAY + 50)))

describe('assistant', () => {
  const steps = [
    { title: 'Company', fields: ['Name', 'CountryId'] },
    { title: 'France only', fields: ['City'], when: { CountryId: 2 } },
    { title: 'Check', summary: true },
  ]
  const defaults = { CountryId: 1, Active: true }

  it('compares values without regard to the type', () => {
    expect(matchesValues({ countryId: 3 }, { CountryId: 3 })).toBe(true)
    expect(matchesValues({ countryId: 3 }, { CountryId: ['4', '3'] })).toBe(true)
    expect(matchesValues({ countryId: null }, { CountryId: 3 })).toBe(false)
    expect(matchesValues({}, { CountryId: null })).toBe(true)
    expect(matchesValues({ countryId: 3, active: false }, { CountryId: 3, Active: true })).toBe(
      false,
    )
  })

  it('creates a record and closes', async () => {
    const m = show('wizard', {
      entityName: 'Customer',
      steps,
      defaultValues: defaults,
      closeAfterSave: true,
      events: { saved: 'done' },
    })
    await enter('Delta')
    expect(screen.queryByText('France only')).toBeNull()
    click('Next')
    expect(await screen.findByText('Delta')).toBeInTheDocument()
    click('Create')
    await waitFor(() => expect(m.host.closeUsecase).toHaveBeenCalled())
    expect(m.host.fireEvent).toHaveBeenCalledWith(
      'done',
      expect.objectContaining({ entityName: 'Customer', label: 'Delta', wasNew: true }),
    )
    expect((await m.records('Customer')).length).toBe(3)
  })

  it('a step appears with its values', async () => {
    show('wizard', { entityName: 'Customer', steps, defaultValues: { ...defaults, CountryId: 2 } })
    expect((await screen.findAllByText('France only')).length).toBeGreaterThan(0)
  })

  it('goes on where the user stopped', async () => {
    const m = show('wizard', { entityName: 'Customer', steps, defaultValues: defaults })
    await enter('Delta')
    click('Next')
    await screen.findByText('Delta')
    await waitForState()
    m.unmount()
    render(<m.Shell />)
    expect(await screen.findByRole('button', { name: 'Create' })).toBeInTheDocument()
    expect(screen.getByText('Delta')).toBeInTheDocument()
  })

  it('stays open in a fixed tab and starts again', async () => {
    const m = show('wizard', { entityName: 'Customer', steps, defaultValues: defaults }, true)
    await enter('Delta')
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
    click('Next')
    await screen.findByText('Delta')
    click('Create')
    expect(await screen.findByText('Delta was saved')).toBeInTheDocument()
    await waitForState()
    expect(m.uow().viewState?.entry ?? null).toBeNull()
    click('Enter another one')
    expect((await nameField()).value).toBe('')
  })

  it('edits a record with the sections of the layout as steps', async () => {
    const m = show('assistant', {
      entityName: 'Customer',
      recordKey: 2,
      layoutDescription: {
        entityLayouts: [
          {
            entityName: 'Customer',
            partitions: [
              { name: 'General', type: 'group', fields: ['Name'] },
              { name: 'Address', type: 'group', fields: ['City', 'CountryId'] },
            ],
          },
        ],
      },
    })
    await waitFor(async () => expect((await nameField()).value).toBe('Berger'))
    await enter('Berger 2')
    click('Next')
    await screen.findByLabelText(/^City/)
    click('Next')
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Berger 2 was saved')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enter another one' })).toBeNull()
    expect((await m.records('Customer')).find((r: any) => r.id == 2).name).toBe('Berger 2')
  })

  it('names missing steps and unknown fields', () => {
    show('wizard', { entityName: 'Customer' })
    expect(screen.getByText(/'steps' is missing/)).toBeInTheDocument()
    cleanup()
    show('wizard', { entityName: 'Customer', steps: [{ title: 'A', fields: ['Name', 'Nmae'] }] })
    expect(screen.getByText(/steps\[0\]\.fields.*has no field 'Nmae'/)).toBeInTheDocument()
  })
})

describe('import', () => {
  it('stores the rows with the fixed values', async () => {
    const m = show('import', {
      entityName: 'Customer',
      fixedValues: { CountryId: 2, Active: true },
      columnNames: [{ field: 'Name', names: ['Firma'] }],
      events: { imported: 'done' },
    })
    choose(new File(['Firma;City\nDelta;Ulm\nEcho;Bonn\n'], 'a.csv', { type: 'text/csv' }))
    await screen.findByText('2 rows, 2 columns')
    click('Next')
    await waitFor(() => click('Next'))
    await waitFor(() => screen.getByRole('button', { name: /Import 2 rows|Next/ }))
    if (!screen.queryByRole('button', { name: 'Import 2 rows' })) click('Next')
    fireEvent.click(await screen.findByRole('button', { name: 'Import 2 rows' }))
    expect(await screen.findByText('2 rows imported')).toBeInTheDocument()
    expect(m.host.fireEvent).toHaveBeenCalledWith(
      'done',
      expect.objectContaining({ entityName: 'Customer', created: 2, failed: 0 }),
    )
    const delta = (await m.records('Customer')).find((r: any) => (r.Name ?? r.name) == 'Delta')
    expect(delta.CountryId ?? delta.countryId).toBe(2)
  })

  it('checks the parameters', () => {
    const parameters = findStandardModule('import')!.parameters
    expect(
      checkParameters(parameters, {
        entityName: 'Customer',
        existing: 'x',
        columnNames: [{ field: 'Name', names: 'Firma' }],
      }).length,
    ).toBe(2)
    show('import', { entityName: 'Customer', keyFields: ['Number'] })
    expect(screen.getByText(/has no field 'Number'/)).toBeInTheDocument()
  })
})

describe('documents', () => {
  const base = { entityName: 'CustomerDocument', fileService: 'crm.files' }

  it('shows and adds the documents of the record', async () => {
    const m = show('documents', { ...base, fixedValues: { customerid: 2 } })
    expect(await screen.findByText('b.txt')).toBeInTheDocument()
    expect(screen.queryByText('a.txt')).toBeNull()
    choose(new File(['x'], 'new.txt', { type: 'text/plain' }))
    await waitFor(async () => expect((await m.records('CustomerDocument')).length).toBe(4))
    const added = (await m.records('CustomerDocument')).find(
      (r: any) => (r.FileName ?? r.fileName) == 'new.txt',
    )
    expect(added.CustomerId ?? added.customerId).toBe(2)
    expect(added.FileKey ?? added.fileKey).toMatch(/Customer\/2\/.*new\.txt$/)
  })

  it('uses further fixed values as filter and for new ones', async () => {
    const m = show('documents', { ...base, fixedValues: { CustomerId: 2, Category: 'Other' } })
    expect(await screen.findByText('c.txt')).toBeInTheDocument()
    expect(screen.queryByText('b.txt')).toBeNull()
    choose(new File(['x'], 'new.txt', { type: 'text/plain' }))
    await waitFor(() => expect(screen.getByRole('row', { name: /new.txt/ })).toBeInTheDocument())
    expect((await m.records('CustomerDocument')).length).toBe(4)
  })

  it('only shows documents without a record', async () => {
    show('documents', base)
    expect(await screen.findByText('a.txt')).toBeInTheDocument()
    expect(screen.getByText('b.txt')).toBeInTheDocument()
    expect(screen.queryByTestId('file-input')).toBeNull()
  })

  it('is a detail of a list', async () => {
    show('list-detail', {
      entityName: 'Customer',
      details: [
        {
          title: 'Documents',
          widgetClass: 'documents',
          keyField: 'CustomerId',
          unitOfWorkDefaults: base,
        },
      ],
    })
    fireEvent.click(await screen.findByRole('row', { name: /Adler/ }))
    expect(await screen.findByText('a.txt')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('row', { name: /Berger/ }))
    expect(await screen.findByText('b.txt')).toBeInTheDocument()
    expect(screen.queryByText('a.txt')).toBeNull()
  })

  it('says when the service is missing', () => {
    show('documents', { ...base, fileService: 'other' })
    expect(screen.getByText(/The service 'other' cannot be used/)).toBeInTheDocument()
  })
})

describe('file explorer', () => {
  const base = { fileService: 'crm.files', directory: '/shared', rootLabel: 'Shared' }

  it('remembers the folder and passes on the selection', async () => {
    const m = show('files', base)
    fireEvent.click(await screen.findByRole('row', { name: /readme.txt/ }))
    await waitFor(() => expect(m.uow().selectedFiles).toEqual(['/shared/readme.txt']))
    fireEvent.click(await within(screen.getByRole('tree')).findByText('2026'))
    expect(await screen.findByRole('row', { name: /plan.csv/ })).toBeInTheDocument()
    await waitForState()
    expect(m.uow().viewState.path).toBe('/2026')
    m.unmount()
    render(<m.Shell />)
    expect(await screen.findByRole('row', { name: /plan.csv/ })).toBeInTheDocument()
  })

  it('starts in a folder, read only', async () => {
    show('file-explorer', { ...base, folder: '/images', readOnly: true })
    expect(await screen.findByRole('row', { name: /site.svg/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'New folder' })).toBeNull()
  })

  it('needs a service', () => {
    show('files', {})
    expect(screen.getByText(/'fileService'/)).toBeInTheDocument()
  })
})
