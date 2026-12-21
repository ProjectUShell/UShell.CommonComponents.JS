import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import LookupField from './LookupField'
import { RecordUiProvider } from './recordLinks'

const countrySchema: any = {
  name: 'Country',
  namePlural: 'Countries',
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
  fields: [
    { name: 'Id', type: 'Int32', required: true, filterable: 0 },
    { name: 'Name', type: 'String', required: true, identityLabel: true, filterable: 0 },
  ],
}

function countries(count: number): any {
  const records = Array.from({ length: count }, (_, i) => ({
    Id: i + 1,
    Name: 'Country ' + (i + 1),
  }))
  return {
    dataSourceUid: 'Country',
    entitySchema: countrySchema,
    getRecords: vi.fn((_f: any, paging: any) =>
      Promise.resolve({
        page: paging
          ? records.slice(
              (paging.pageNumber - 1) * paging.pageSize,
              paging.pageNumber * paging.pageSize,
            )
          : records,
        total: records.length,
      }),
    ),
    getEntityRefs: vi.fn((_f: any, paging: any) =>
      Promise.resolve({
        page: records
          .slice((paging.pageNumber - 1) * paging.pageSize, paging.pageNumber * paging.pageSize)
          .map((r) => ({ key: r.Id, label: r.Name })),
        total: records.length,
      }),
    ),
    getRecord: vi.fn(() => Promise.resolve(null)),
    entityFactoryMethod: () => ({}),
    entityInsertMethod: vi.fn(),
    entityUpdateMethod: vi.fn(),
    entityDeleteMethod: vi.fn(),
  }
}

function Field({ dataSource, threshold }: { dataSource: any; threshold?: number }) {
  const [value, setValue] = useState<unknown>(null)
  return (
    <>
      <LookupField
        dataSource={dataSource}
        entityName='Country'
        value={value}
        onChange={setValue}
        dialogThreshold={threshold}
        aria-label='Country'
      />
      <output>value: {String(value)}</output>
    </>
  )
}

describe('LookupField (GuiFAD lookups)', () => {
  it('few entries: only the combobox', async () => {
    render(<Field dataSource={countries(5)} />)
    await waitFor(() => expect(screen.getByRole('combobox')).toBeInTheDocument())
    await new Promise((r) => setTimeout(r, 20))
    expect(screen.queryByRole('button', { name: 'Search Country' })).not.toBeInTheDocument()
  })

  it('more entries than the threshold: [...] opens a search list, a row is chosen by double click', async () => {
    render(<Field dataSource={countries(8)} threshold={5} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Search Country' }))
    const dialog = await screen.findByRole('dialog')
    const cell = await within(dialog).findByText('Country 7')
    fireEvent.doubleClick(cell.closest('[role="row"]')!)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('value: 7')).toBeInTheDocument()
  })

  it('a selected entry gets an open link when the entity can be administrated', async () => {
    const openRecord = vi.fn()
    const ds = countries(3)
    render(
      <RecordUiProvider openRecord={openRecord} canOpenRecord={(n) => n == 'Country'}>
        <LookupField
          dataSource={ds}
          entityName='Country'
          value={2}
          onChange={() => {}}
          aria-label='Country'
        />
      </RecordUiProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Open Country' }))
    expect(openRecord).toHaveBeenCalledWith('Country', 2)
  })

  it('no link without a provider or when the entity cannot be opened', async () => {
    render(
      <RecordUiProvider openRecord={() => {}} canOpenRecord={() => false}>
        <LookupField
          dataSource={countries(3)}
          entityName='Country'
          value={2}
          onChange={() => {}}
          aria-label='Country'
        />
      </RecordUiProvider>,
    )
    await screen.findByRole('combobox')
    expect(screen.queryByRole('button', { name: 'Open Country' })).not.toBeInTheDocument()
  })
})
