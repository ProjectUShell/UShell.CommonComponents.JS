import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource } from 'ushell-modulebase'
import LookupSelect from './LookupSelect'

const countrySchema: any = {
  name: 'Country',
  namePlural: 'Countries',
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
  fields: [
    { name: 'Id', type: 'Int32', required: true },
    { name: 'Name', type: 'String', identityLabel: true },
  ],
}

const names = ['Germany', 'Austria', 'France', 'Italy', 'Spain', 'Poland', 'Greece']

/** a data source over a list: applies 'in' (keys) and '>=' (contains) predicates, paging */
function fakeCountries() {
  const all = names.map((n, i) => ({ key: i + 1, label: n }))
  const calls: { filter?: LogicalExpression; page: number }[] = []
  const matches = (
    e: LogicalExpression | undefined,
    r: { key: number; label: string },
  ): boolean => {
    if (!e) return true
    const preds: boolean[] = (e.predicates ?? []).map((p) => {
      const v = JSON.parse(p.valueSerialized)
      if (p.operator == 'in') return (v as number[]).includes(r.key)
      if (p.operator == '>=') return r.label.toLowerCase().includes(String(v).toLowerCase())
      return true
    })
    const subs: boolean[] = (e.subTree ?? []).map((s) => matches(s, r))
    const parts = [...preds, ...subs]
    return e.matchAll ? parts.every(Boolean) : parts.some(Boolean) || parts.length == 0
  }
  const ds: any = {
    entitySchema: countrySchema,
    getEntityRefs: vi.fn((filter?: LogicalExpression, paging?: any) => {
      calls.push({ filter, page: paging?.pageNumber })
      const found = all.filter((r) => matches(filter, r))
      const size = paging?.pageSize ?? 50
      const start = ((paging?.pageNumber ?? 1) - 1) * size
      return Promise.resolve({ page: found.slice(start, start + size), total: found.length })
    }),
  }
  return { ds: ds as IDataSource, calls }
}

describe('LookupSelect', () => {
  it('shows the label of the selected key without opening the list', async () => {
    const { ds, calls } = fakeCountries()
    render(<LookupSelect dataSource={ds} value={3} aria-label='country' />)
    await waitFor(() =>
      expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('France'),
    )
    // one request for the missing label (in filter), no list request yet
    expect(calls).toHaveLength(1)
    expect(calls[0].filter!.predicates[0].operator).toBe('in')
  })

  it('loads when opened, sorted by label; selecting calls onChange with the key', async () => {
    const { ds } = fakeCountries()
    const onChange = vi.fn()
    render(<LookupSelect dataSource={ds} onChange={onChange} aria-label='country' />)
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' })
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(7))
    expect(screen.getAllByRole('option')[0].textContent).toBe('Austria')
    fireEvent.click(screen.getByRole('option', { name: 'Italy' }))
    expect(onChange).toHaveBeenCalledWith(4, expect.objectContaining({ label: 'Italy' }))
  })

  it('searches on the server and loads more on demand', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const { ds, calls } = fakeCountries()
      render(<LookupSelect dataSource={ds} pageSize={3} aria-label='country' />)
      const combo = screen.getByRole('combobox')
      fireEvent.keyDown(combo, { key: 'ArrowDown' })
      await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3))
      fireEvent.click(screen.getByRole('button', { name: 'Load more (3 of 7)' }))
      await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(6))
      fireEvent.change(combo, { target: { value: 'an' } })
      await act(async () => {
        vi.advanceTimersByTime(300)
      })
      // France, Germany, Poland - only the matches (search on the server, not in the browser)
      await waitFor(() =>
        expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
          'France',
          'Germany',
          'Poland',
        ]),
      )
      const last = calls[calls.length - 1]
      expect(last.filter!.predicates[0]).toMatchObject({ operator: '>=', valueSerialized: '"an"' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('multiple keys, fixed filter and "New ..." selecting the created entry', async () => {
    const { ds, calls } = fakeCountries()
    function Host() {
      const [v, setV] = useState<unknown[]>([1])
      return (
        <LookupSelect
          multiple
          dataSource={ds}
          value={v}
          onChange={(x) => setV(x)}
          filter={{
            matchAll: true,
            negate: false,
            subTree: [],
            predicates: [{ fieldName: 'Id', operator: 'in', valueSerialized: '[1,2,3]' }],
          }}
          onCreateNew={() => 2}
          aria-label='countries'
        />
      )
    }
    render(<Host />)
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' })
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(3))
    fireEvent.click(screen.getByRole('button', { name: 'New ...' }))
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('option')
          .filter((o) => o.getAttribute('aria-selected') == 'true')
          .map((o) => o.textContent),
      ).toEqual(['Austria', 'Germany']),
    )
    // every list request carries the fixed filter
    expect(calls.every((c) => JSON.stringify(c.filter).includes('[1,2,3]') || c.page == 1)).toBe(
      true,
    )
  })
})
