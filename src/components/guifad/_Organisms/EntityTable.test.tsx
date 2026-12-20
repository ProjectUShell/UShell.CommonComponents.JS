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
  const input = screen.getByPlaceholderText(/^search/i) as HTMLInputElement
  fireEvent.change(input, { target: { value: text } })
  // the SearchBar (other scope) reacts on Enter in keyDown or keyUp
  fireEvent.keyDown(input, { key: 'Enter' })
  fireEvent.keyUp(input, { key: 'Enter' })
}

function universalSearchValues(filter: any): string[] {
  // the universal search expression: matchAll false, predicates on the string index fields
  return (filter?.subTree ?? [])
    .filter((e: any) => e.matchAll === false && e.predicates?.length > 0)
    .map((e: any) => e.predicates[0].valueSerialized)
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
    expect(within(annRow).getByText('Yes')).toBeInTheDocument()
    expect(
      within(annRow).getByText(new Date(2024, 2, 5).toLocaleDateString('de')),
    ).toBeInTheDocument()
    const bobRow = screen.getByText('Bob').closest('tr') as HTMLElement
    expect(within(bobRow).getByText('No')).toBeInTheDocument()
    expect(bobRow).not.toHaveTextContent('1970')
    expect(bobRow).not.toHaveTextContent('Invalid Date')
  })

  it('C-37: a new universal search replaces the previous one, it does not add another filter', async () => {
    const ds = createDataSource(people(3))
    render(<EntityTable dataSource={ds} entitySchema={entitySchema} />)
    await screen.findByText('Person 1')

    search('ann')
    await waitFor(() => expect(universalSearchValues(lastCall(ds)[0])).toEqual(['ann']))

    search('bob')
    await waitFor(() => expect(universalSearchValues(lastCall(ds)[0])).toEqual(['bob']))

    // an empty search removes the search filter
    search('')
    await waitFor(() => expect(universalSearchValues(lastCall(ds)[0])).toEqual([]))
  })

  it('C-38: sorting, searching and a new page size start on page 1', async () => {
    const ds = createDataSource(people(120))
    render(<EntityTable dataSource={ds} entitySchema={entitySchema} pageSizes={[20, 50]} />)
    await screen.findByText('Person 1')

    fireEvent.click(screen.getByRole('button', { name: '3' }))
    await waitFor(() => expect(lastCall(ds)[1].pageNumber).toBe(3))

    // sort by Name
    fireEvent.click(await screen.findByText('Name'))
    await waitFor(() => expect(lastCall(ds)[2]).toEqual([{ fieldName: 'Name', descending: false }]))
    expect(lastCall(ds)[1].pageNumber).toBe(1)

    fireEvent.click(await screen.findByRole('button', { name: '2' }))
    await waitFor(() => expect(lastCall(ds)[1].pageNumber).toBe(2))
    search('Person')
    await waitFor(() => expect(universalSearchValues(lastCall(ds)[0])).toEqual(['Person']))
    expect(lastCall(ds)[1].pageNumber).toBe(1)

    fireEvent.click(await screen.findByRole('button', { name: '2' }))
    await waitFor(() => expect(lastCall(ds)[1].pageNumber).toBe(2))
    const pageSizeSelect = (await screen.findByRole('combobox')) as HTMLSelectElement
    expect(pageSizeSelect.value).toBe('50') // controlled: shows the current page size
    fireEvent.change(pageSizeSelect, { target: { value: '20' } })
    await waitFor(() => expect(lastCall(ds)[1]).toEqual({ pageNumber: 1, pageSize: 20 }))
    expect(pageSizeSelect.value).toBe('20')
  })

  it('C-35: the create form keeps typed values when the table re-renders', async () => {
    const ds = createDataSource(people(2))
    const { container, rerender } = render(
      <EntityTable dataSource={ds} entitySchema={entitySchema} />,
    )
    await screen.findByText('Person 1')

    const addButton = container.querySelector('.UShell_EntityTable_Toolbar button') as HTMLElement
    fireEvent.click(addButton)
    const nameInput = (await screen.findByLabelText('Name')) as HTMLInputElement
    fireEvent.change(nameInput, { target: { value: 'New person' } })
    expect(nameInput.value).toBe('New person')

    // any re-render of the table (props change, reload, ...) used to create a new entity
    rerender(<EntityTable dataSource={ds} entitySchema={entitySchema} rowHeight={2} />)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10))
    })
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('New person')
    expect(ds.entityFactoryMethod).toHaveBeenCalledTimes(1)
  })
})
