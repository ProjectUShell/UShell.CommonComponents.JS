import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { IDataSource } from 'ushell-modulebase'
import MassEditDialog, { massUpdateRecords } from './MassEditDialog'
import EntityForm from '../components/guifad/_Organisms/EntityForm'
import LookUpSelect from '../components/guifad/_Molecules/LookUpSelect'

const field = (name: string, type: string, extra: any = {}) => ({
  name,
  type,
  maxLength: 0,
  summary: '',
  required: false,
  defaultValue: null,
  dbGeneratedIdentity: false,
  setabilityFlags: 7,
  contentConcern: null,
  identityLabel: false,
  filterable: 0,
  systemInternal: false,
  knownValueRangeName: null,
  ...extra,
})

const schema: any = {
  name: 'Task',
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
  fields: [
    field('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
    field('Title', 'String', { identityLabel: true, required: true }),
    field('Owner', 'String'),
    field('Done', 'Boolean', { required: true }),
    // not batch updatable (flags 1 + 2)
    field('Code', 'String', { setabilityFlags: 3 }),
  ],
}

function fakeSource(extra: Partial<IDataSource> = {}): IDataSource {
  return {
    dataSourceUid: 'Task',
    entitySchema: schema,
    entityUpdateMethod: vi.fn(async (e: any) => e),
    entityInsertMethod: vi.fn(async (e: any) => ({ ...e, Id: 99 })),
    entityFactoryMethod: () => ({ Id: 0, Title: '', Owner: null, Done: false, Code: '' }),
    getRecord: vi.fn(async () => null),
    ...extra,
  } as any
}

const records = [
  { Id: 1, Title: 'A', Owner: 'x', Done: false, Code: 'a' },
  { Id: 2, Title: 'B', Owner: 'y', Done: false, Code: 'b' },
]

describe('massUpdateRecords', () => {
  it('uses MassupdateByKeys when the backend supports it', async () => {
    const massupdateByKeys = vi.fn(async (keys: any[]) => keys)
    const ds = fakeSource({ massupdateByKeys } as any)
    const r = await massUpdateRecords(ds, records, { Owner: 'z' }, {
      capabilities: { supportsMassupdate: true },
    })
    expect(massupdateByKeys).toHaveBeenCalledWith([1, 2], { Owner: 'z' })
    expect(ds.entityUpdateMethod).not.toHaveBeenCalled()
    expect(r).toEqual({ updated: 2, failed: 0 })
  })

  it('saves the records one by one without mass update, counting failures', async () => {
    const update = vi.fn(async (e: any) => {
      if (e.Id == 2) throw new Error('locked')
      return e
    })
    const ds = fakeSource({ entityUpdateMethod: update } as any)
    const progress: number[] = []
    const r = await massUpdateRecords(ds, records, { Owner: 'z' }, {
      onProgress: (done) => progress.push(done),
    })
    expect(update).toHaveBeenCalledWith({ Id: 1, Title: 'A', Owner: 'z', Done: false, Code: 'a' })
    expect(r).toEqual({ updated: 1, failed: 1 })
    expect(progress).toEqual([1, 2])
  })

  it('updates by filter only with the mass update of the backend', async () => {
    const massupdate = vi.fn(async () => [1, 2, 3])
    const filter: any = { matchAll: true, negate: false, predicates: [], subTree: [] }
    const r = await massUpdateRecords(fakeSource({ massupdate } as any), [], { Done: true }, {
      capabilities: { supportsMassupdate: true },
      filter,
    })
    expect(massupdate).toHaveBeenCalledWith(filter, { Done: true })
    expect(r.updated).toBe(3)
    await expect(massUpdateRecords(fakeSource(), [], { Done: true }, { filter })).rejects.toThrow()
  })
})

describe('MassEditDialog', () => {
  it('offers only batch updatable fields and applies the chosen ones', async () => {
    const ds = fakeSource()
    const onDone = vi.fn()
    render(
      <MassEditDialog open onClose={() => {}} dataSource={ds} records={records} onDone={onDone} />,
    )
    expect(screen.getByText('Edit 2 records')).toBeInTheDocument()
    const fieldGroup = screen.getByRole('group', { name: 'Fields' })
    expect(fieldGroup.textContent).toContain('Owner')
    expect(fieldGroup.textContent).not.toContain('Code')

    // nothing chosen: "Apply" asks for a field
    fireEvent.click(screen.getByRole('button', { name: 'Apply to 2 records' }))
    expect(await screen.findByText('Choose at least one field.')).toBeInTheDocument()

    // typing a value chooses the field
    fireEvent.change(screen.getByLabelText('Owner', { selector: 'input[type=text], input:not([type])' }), {
      target: { value: 'Team' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply to 2 records' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledWith({ updated: 2, failed: 0 }))
    expect(ds.entityUpdateMethod).toHaveBeenCalledTimes(2)
    expect((ds.entityUpdateMethod as any).mock.calls[1][0].Owner).toBe('Team')
  })
})

describe('guifad EntityForm (shell over DataSourceForm)', () => {
  it('edits, marks dirty and saves with the former props', async () => {
    const ds = fakeSource()
    const setDirty = vi.fn()
    const onSaved = vi.fn()
    render(
      <EntityForm
        dataSource={ds}
        entity={records[0]}
        dirty={false}
        setDirty={setDirty}
        onSaved={onSaved}
        isCreation={false}
      />,
    )
    const title = screen.getByDisplayValue('A')
    fireEvent.change(title, { target: { value: 'A2' } })
    expect(setDirty).toHaveBeenCalledWith(true)
    fireEvent.click(screen.getByRole('button', { name: 'Save (Ctrl+S)' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(onSaved.mock.calls[0][0].Title).toBe('A2')
    expect(ds.entityUpdateMethod).toHaveBeenCalled()
    expect(setDirty).toHaveBeenLastCalledWith(false)
  })

  it('creates a new record with isCreation (insert, bottom toolbar "Ok")', async () => {
    const ds = fakeSource()
    const onSaved = vi.fn()
    render(
      <EntityForm
        dataSource={ds}
        entity={{ Id: 0, Title: '', Owner: null, Done: false, Code: '' }}
        dirty={true}
        onSaved={onSaved}
        isCreation={true}
        toolbar='bottom'
      />,
    )
    fireEvent.change(screen.getByLabelText(/Title/, { selector: 'input' }), {
      target: { value: 'New' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ok' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(ds.entityInsertMethod).toHaveBeenCalled()
    expect(onSaved.mock.calls[0][0].Id).toBe(99)
  })
})

describe('guifad EntityForm unit of work', () => {
  it('restores unsaved edits only for the same record', () => {
    const uow: any = { editingEntity: { ...records[0], Title: 'edited A' }, editingIsCreation: false }
    const { unmount } = render(
      <EntityForm
        dataSource={fakeSource()}
        entity={records[0]}
        dirty={true}
        onSaved={() => {}}
        isCreation={false}
        uow={uow}
        persistUow={() => {}}
      />,
    )
    expect(screen.getByDisplayValue('edited A')).toBeInTheDocument()
    unmount()
    // a new record (guifad passes dirty=true) must not get the edits of another record
    render(
      <EntityForm
        dataSource={fakeSource()}
        entity={{ Id: 0, Title: '', Owner: null, Done: false, Code: '' }}
        dirty={true}
        onSaved={() => {}}
        isCreation={true}
        uow={uow}
        persistUow={() => {}}
      />,
    )
    expect(screen.queryByDisplayValue('edited A')).not.toBeInTheDocument()
  })
})

describe('LookUpSelect (shell over LookupSelect)', () => {
  it('keeps the former props and shows the label', () => {
    const manager: any = {
      tryGetDataSource: () => null,
      getSchemaRoot: () => ({ entities: [], relations: [] }),
    }
    render(
      <LookUpSelect
        dataSourceManager={manager}
        lookUpRelation={{ primaryEntityName: 'Country', foreignNavigationName: 'Country' } as any}
        initialValue={null}
        onValueSet={() => {}}
        allowNull
      />,
    )
    expect(screen.getByText('Country')).toBeInTheDocument()
  })
})
