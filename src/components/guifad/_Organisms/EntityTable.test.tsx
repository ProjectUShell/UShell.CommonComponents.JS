import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { IDataSource } from 'ushell-modulebase'
import EntityTable from './EntityTable'

const entitySchema: any = {
  name: 'Person',
  namePlural: 'Persons',
  primaryKeyIndexName: 'PK',
  indices: [
    { name: 'PK', unique: true, memberFieldNames: ['Id'] },
    { name: 'IX_Name', unique: false, memberFieldNames: ['Name'] },
  ],
  fields: [
    { name: 'Id', type: 'Int32', required: true, dbGeneratedIdentity: true, filterable: 0 },
    { name: 'Name', type: 'String', required: false, filterable: 0, setabilityFlags: 7 },
    { name: 'Active', type: 'Boolean', required: false, filterable: 0 },
    { name: 'Birthday', type: 'DateTime', required: false, filterable: 0 },
  ],
}

function createDataSource(records: any[]) {
  const ds: any = {
    dataSourceUid: 'Person',
    entitySchema,
    getRecords: vi.fn((filter: any, paging: any) => {
      const page = paging
        ? records.slice(
            (paging.pageNumber - 1) * paging.pageSize,
            paging.pageNumber * paging.pageSize,
          )
        : records
      return Promise.resolve({ page, total: records.length })
    }),
    getEntityRefs: vi.fn(() => Promise.resolve({ page: [], total: 0 })),
    getRecord: vi.fn(() => Promise.resolve(null)),
    entityFactoryMethod: vi.fn(() => ({ Id: 0, Name: '', Active: false, Birthday: null })),
    entityInsertMethod: vi.fn((e: any) => Promise.resolve(e)),
    entityUpdateMethod: vi.fn((e: any) => Promise.resolve(e)),
    entityDeleteMethod: vi.fn(() => Promise.resolve(true)),
  }
  return ds as IDataSource & { [k: string]: any }
}

function people(count: number): any[] {
  return Array.from({ length: count }, (_, i) => ({
    Id: i + 1,
    Name: 'Person ' + (i + 1),
    Active: true,
    Birthday: null,
  }))
}

function lastCall(ds: any): any[] {
  return ds.getRecords.mock.calls[ds.getRecords.mock.calls.length - 1]
}

function search(text: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: /^Search/ }), { target: { value: text } })
}

/** the search text inside the expression sent to the data source (contains on the search fields) */
function searchValues(filter: any): string[] {
  const found: string[] = []
  const walk = (e: any) => {
    if (!e) return
    if (e.matchAll === false)
      (e.predicates ?? []).forEach((p: any) => p.operator == '>=' && found.push(JSON.parse(p.valueSerialized)))
    ;(e.subTree ?? []).forEach(walk)
  }
  walk(filter)
  return Array.from(new Set(found))
}

const advanced: any = {
  matchAll: true,
  negate: false,
  subTree: [],
  predicates: [{ fieldName: 'Name', operator: '|*', valueSerialized: '"P"' }],
}

beforeEach(() => {
  localStorage.clear()
})

describe('EntityTable', () => {
  it('C-42: shows booleans and dates type aware (not empty / raw)', async () => {
    const ds = createDataSource([
      { Id: 1, Name: 'Ann', Active: true, Birthday: '2024-03-05' },
      { Id: 2, Name: 'Bob', Active: false, Birthday: null },
    ])
    render(<EntityTable dataSource={ds} entitySchema={entitySchema} />)
    const annRow = (await screen.findByText('Ann')).closest('tr') as HTMLElement
    expect(annRow).toHaveTextContent('Yes')
    expect(annRow).toHaveTextContent('2024')
    const bobRow = screen.getByText('Bob').closest('tr') as HTMLElement
    expect(bobRow).toHaveTextContent('No')
    expect(bobRow).not.toHaveTextContent('1970')
    expect(bobRow).not.toHaveTextContent('Invalid Date')
  })

  it('C-37: a new search replaces the previous one, an empty one removes it', async () => {
    const ds = createDataSource(people(3))
    render(<EntityTable dataSource={ds} entitySchema={entitySchema} />)
    await screen.findByText('Person 1')
    search('ann')
    await waitFor(() => expect(searchValues(lastCall(ds)[0])).toEqual(['ann']))
    search('bob')
    await waitFor(() => expect(searchValues(lastCall(ds)[0])).toEqual(['bob']))
    search('')
    await waitFor(() => expect(searchValues(lastCall(ds)[0])).toEqual([]))
  })

  it('C-38: sorting and searching start on page 1; page sizes from pageSizes', async () => {
    const ds = createDataSource(people(120))
    render(<EntityTable dataSource={ds} entitySchema={entitySchema} pageSizes={[20, 50]} />)
    await screen.findByText('Person 1')
    expect(lastCall(ds)[1]).toEqual({ pageNumber: 1, pageSize: 50 })
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }))
    await waitFor(() => expect(lastCall(ds)[1].pageNumber).toBe(3))
    fireEvent.click(screen.getByRole('columnheader', { name: /Name/ }))
    await waitFor(() => expect(lastCall(ds)[2]).toEqual([{ fieldName: 'Name', descending: false }]))
    expect(lastCall(ds)[1].pageNumber).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }))
    await waitFor(() => expect(lastCall(ds)[1].pageNumber).toBe(2))
    search('Person')
    await waitFor(() => expect(searchValues(lastCall(ds)[0])).toEqual(['Person']))
    expect(lastCall(ds)[1].pageNumber).toBe(1)
  })

  it('C-35: the create form keeps typed values when the table re-renders', async () => {
    const ds = createDataSource(people(2))
    const { rerender } = render(<EntityTable dataSource={ds} entitySchema={entitySchema} />)
    await screen.findByText('Person 1')
    fireEvent.click(screen.getByRole('button', { name: 'New record' }))
    const nameInput = (await screen.findByLabelText('Name')) as HTMLInputElement
    fireEvent.change(nameInput, { target: { value: 'New person' } })
    rerender(<EntityTable dataSource={ds} entitySchema={entitySchema} rowHeight={2} />)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('New person')
    expect(ds.entityFactoryMethod).toHaveBeenCalledTimes(1)
  })

  it('filters of the former table come back as chips (without old search entries) and are remembered', async () => {
    const oldSearch: any = {
      matchAll: false,
      negate: false,
      subTree: [],
      predicates: [{ fieldName: 'Name', operator: '>=', valueSerialized: '"x"' }],
    }
    localStorage.setItem('filterByEntityName', JSON.stringify({ Person: [advanced, oldSearch] }))
    const ds = createDataSource(people(3))
    render(<EntityTable dataSource={ds} entitySchema={entitySchema} />)
    await screen.findByText('Person 1')
    expect(screen.getByRole('button', { name: /Edit Filter/ })).toBeInTheDocument()
    expect(lastCall(ds)[0]).toEqual(advanced)
    fireEvent.click(screen.getByRole('button', { name: 'Remove Filter' }))
    await waitFor(() => expect(lastCall(ds)[0]).toBeFalsy())
    expect(JSON.parse(localStorage.getItem('filterByEntityName')!)).toEqual({})
  })

  it('commands: copy and delete work on the selection, delete asks first', async () => {
    const ds = createDataSource(people(3))
    render(<EntityTable dataSource={ds} entitySchema={entitySchema} />)
    fireEvent.click((await screen.findByText('Person 2')).closest('tr')!)
    fireEvent.click(screen.getByRole('button', { name: 'Copy record' }))
    await waitFor(() => expect(ds.entityInsertMethod).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('button', { name: 'Delete selected records' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(ds.entityDeleteMethod).toHaveBeenCalledWith([people(3)[1]]))
  })

  it('custom columns: rendered with their own cell, tableFields decide the order', async () => {
    const ds = createDataSource(people(2))
    render(
      <EntityTable
        dataSource={ds}
        entitySchema={entitySchema}
        layoutDescription={{ entityLayouts: [{ entityName: 'Person', tableFields: ['State', 'Name'] } as any] } as any}
        customColumns={[
          { key: 'State', fieldName: 'State', fieldType: 'string', label: 'State', onRenderCell: (_, r) => 'S' + r.Id },
        ]}
      />,
    )
    expect(await screen.findByText('S1')).toBeInTheDocument()
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent ?? '')
    expect(headers.filter((h) => /State|Name|Active/.test(h)).map((h) => h.replace(/[^A-Za-z]/g, ''))).toEqual([
      'State',
      'Name',
    ])
  })

  it('parent filter: combined with the table filter, the toggle switches it off', async () => {
    const ds = createDataSource(people(2))
    const manager: any = {
      getSchemaRoot: () => ({
        entities: [entitySchema, { name: 'Group', fields: [{ name: 'Id', type: 'Int32' }], indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }], primaryKeyIndexName: 'PK' }],
        relations: [
          {
            name: 'GroupPersons',
            primaryEntityName: 'Group',
            foreignEntityName: 'Person',
            foreignKeyIndexName: 'IX_Name',
            primaryNavigationName: 'Persons',
            foreignNavigationName: '',
          },
        ],
      }),
      tryGetDataSource: () => null,
    }
    render(
      <EntityTable
        dataSource={ds}
        entitySchema={entitySchema}
        dataSourceManagerForNavigations={manager}
        parentSchema={manager.getSchemaRoot().entities[1]}
        parent={{ Id: 7 }}
      />,
    )
    await screen.findByText('Person 1')
    expect(lastCall(ds)[0]).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Disable parent filter' }))
    await waitFor(() => expect(lastCall(ds)[0]).toBeFalsy())
  })
})
