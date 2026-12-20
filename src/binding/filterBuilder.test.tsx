import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import {
  FilterField,
  FilterGroup,
  countIncomplete,
  describeExpression,
  expressionToFilterGroup,
  filterGroupToExpression,
  newCondition,
  newGroup,
  operatorsOf,
} from './filterModel'
import FilterBuilder from './FilterBuilder'
import SavedFilters, { loadSavedFilters, savedFiltersKey } from './SavedFilters'

const fields: FilterField[] = [
  { name: 'Name', label: 'Name', kind: 'text', required: true },
  { name: 'Age', label: 'Age', kind: 'number' },
  { name: 'BirthDate', label: 'Birth date', kind: 'date' },
  {
    name: 'Kind',
    label: 'Kind',
    kind: 'choice',
    choices: [
      { value: 1, label: 'Customer' },
      { value: 2, label: 'Supplier' },
    ],
  },
  { name: 'CountryId', label: 'Country', kind: 'lookup', lookupEntityName: 'Country' },
]

const cond = (field: string, operator?: any, value?: unknown) => ({ ...newCondition(), field, operator, value })

describe('filter model', () => {
  it('operators fit the field kind; required fields offer no "is empty"', () => {
    expect(operatorsOf('text', true).map((o) => o.value)).toEqual(['contains', 'startsWith', 'endsWith', '==', '!='])
    expect(operatorsOf('number').map((o) => o.value)).toContain('isEmpty')
    expect(operatorsOf('lookup')[0].value).toBe('in')
  })

  it('a tree becomes a FUSE expression: groups, negation, operators, incomplete conditions left out', () => {
    const tree: FilterGroup = {
      ...newGroup(true),
      items: [
        cond('Name', 'startsWith', 'A'),
        cond('Age', '>=', 18),
        cond('Age'), // incomplete
        { ...newGroup(false), negate: true, items: [cond('Kind', 'in', [1, 2]), cond('CountryId', 'isEmpty')] },
        { ...newGroup(false), items: [cond('BirthDate', '<', '2000-01-01')] },
      ],
    }
    expect(countIncomplete(tree)).toBe(1)
    expect(filterGroupToExpression(tree)).toEqual({
      matchAll: true,
      negate: false,
      predicates: [
        { fieldName: 'Name', operator: '|*', valueSerialized: '"A"' },
        { fieldName: 'Age', operator: '>=', valueSerialized: '18' },
        // a group with one condition needs no own level
        { fieldName: 'BirthDate', operator: '<', valueSerialized: '"2000-01-01"' },
      ],
      subTree: [
        {
          matchAll: false,
          negate: true,
          subTree: [],
          predicates: [
            { fieldName: 'Kind', operator: 'in', valueSerialized: '[1,2]' },
            { fieldName: 'CountryId', operator: '==', valueSerialized: 'null' },
          ],
        },
      ],
    })
    expect(filterGroupToExpression(newGroup())).toBeNull()
  })

  it('an expression becomes an editable tree (also old raw values)', () => {
    const e: LogicalExpression = {
      matchAll: false,
      negate: false,
      predicates: [
        { fieldName: 'name', operator: '>=', valueSerialized: '"an"' },
        { fieldName: 'Kind', operator: '==', valueSerialized: '2' },
        { fieldName: 'Age', operator: '!=', valueSerialized: 'null' },
        { fieldName: 'BirthDate', operator: '>', valueSerialized: '"1990-05-01T00:00:00"' },
        { fieldName: 'Name', operator: '==', valueSerialized: 'Bob' },
      ],
      subTree: [{ matchAll: true, negate: true, predicates: [{ fieldName: 'Age', operator: '<', valueSerialized: '5' }], subTree: [] }],
    }
    const g = expressionToFilterGroup(e, fields)
    expect(g.matchAll).toBe(false)
    expect(g.items.map((i: any) => [i.field, i.operator, i.value])).toEqual([
      ['Name', 'contains', 'an'],
      ['Kind', 'in', [2]],
      ['Age', 'isNotEmpty', undefined],
      ['BirthDate', '>', '1990-05-01'],
      ['Name', '==', 'Bob'],
      [undefined, undefined, undefined],
    ])
    expect((g.items[5] as FilterGroup).negate).toBe(true)
    // and back (the choice list of one value becomes '==')
    expect(filterGroupToExpression(g)!.predicates[1]).toEqual({ fieldName: 'Kind', operator: '==', valueSerialized: '2' })
  })

  it('describes an expression', () => {
    const e = filterGroupToExpression({
      ...newGroup(true),
      items: [
        cond('Kind', 'in', [2]),
        { ...newGroup(false), items: [cond('Age', '>=', 18), cond('CountryId', 'isEmpty')] },
      ],
    })
    expect(describeExpression(e, fields)).toBe('Kind is Supplier and (Age ≥ 18 or Country is empty)')
    const negated = filterGroupToExpression({ ...newGroup(true), negate: true, items: [cond('Name', 'contains', 'x'), cond('Age', '<', 3)] })
    expect(describeExpression(negated, fields)).toBe("not (Name contains 'x' and Age < 3)")
  })
})

describe('FilterBuilder', () => {
  it('adds conditions and groups, switches AND / OR and reports the expression', async () => {
    const onChange = vi.fn()
    render(<FilterBuilder fields={fields} onChange={onChange} />)
    // the field of the first (empty) condition
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Field of condition 1' }), { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: 'Age' }))
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Age value' }), { target: { value: '21' } })
    fireEvent.blur(screen.getByRole('spinbutton', { name: 'Age value' }))
    await waitFor(() =>
      expect(onChange.mock.lastCall![0]).toEqual({
        matchAll: true,
        negate: false,
        subTree: [],
        predicates: [{ fieldName: 'Age', operator: '==', valueSerialized: '21' }],
      }),
    )
    // OR on the top level
    fireEvent.click(screen.getByRole('radio', { name: 'Any (or)' }))
    expect(onChange.mock.lastCall![0].matchAll).toBe(false)
    // a sub group (with an empty condition: incomplete)
    fireEvent.click(screen.getByRole('button', { name: 'Group' }))
    expect(onChange.mock.lastCall![1]).toEqual({ incomplete: 1, conditions: 1 })
    expect(screen.getByRole('group', { name: 'Group 2' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove group 2' }))
    expect(screen.queryByRole('group', { name: 'Group 2' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Remove condition 1' }))
    expect(onChange.mock.lastCall![0]).toBeNull()
    expect(screen.getByText('No conditions - all records.')).toBeInTheDocument()
  })

  it('shows a given expression; maxDepth 1 offers no groups; "not" can be hidden', () => {
    render(
      <FilterBuilder
        fields={fields}
        maxDepth={1}
        allowNegation={false}
        defaultValue={{ matchAll: true, negate: false, subTree: [], predicates: [{ fieldName: 'Name', operator: '|*', valueSerialized: '"Be"' }] }}
      />,
    )
    expect(screen.getByRole('textbox', { name: 'Name value' })).toHaveValue('Be')
    expect(screen.getByRole('combobox', { name: 'Operator of condition 1' })).toHaveValue('starts with')
    expect(screen.queryByRole('button', { name: 'Group' })).toBeNull()
    expect(screen.queryByRole('checkbox', { name: 'Not' })).toBeNull()
  })

  it('lookup values are searched with loadLookupOptions', async () => {
    const load = vi.fn((_f: FilterField, text: string) =>
      Promise.resolve([
        { value: 49, label: 'Germany' },
        { value: 33, label: 'France' },
      ].filter((o) => o.label.toLowerCase().includes(text.toLowerCase()))),
    )
    const onChange = vi.fn()
    render(
      <FilterBuilder
        fields={fields}
        loadLookupOptions={load}
        onChange={onChange}
        defaultValue={{ matchAll: true, negate: false, subTree: [], predicates: [{ fieldName: 'CountryId', operator: 'in', valueSerialized: '[]' }] }}
      />,
    )
    await waitFor(() => expect(load).toHaveBeenCalledWith(fields[4], ''))
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Country value' }), { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: 'France' }))
    await waitFor(() =>
      expect(onChange.mock.lastCall![0].predicates[0]).toEqual({ fieldName: 'CountryId', operator: '==', valueSerialized: '33' }),
    )
  })
})

describe('SavedFilters', () => {
  beforeEach(() => localStorage.clear())
  const expression: LogicalExpression = {
    matchAll: true,
    negate: false,
    subTree: [],
    predicates: [{ fieldName: 'Age', operator: '>', valueSerialized: '30' }],
  }
  const expression2: LogicalExpression = {
    matchAll: true,
    negate: false,
    subTree: [],
    predicates: [{ fieldName: 'Name', operator: '>=', valueSerialized: '"a"' }],
  }

  it('saves in the format of the former QueryLibrary, applies and deletes', async () => {
    // an old saved query (two filter tags) stays available
    localStorage.setItem(savedFiltersKey('Person'), JSON.stringify({ old: [expression, expression] }))
    const onApply = vi.fn()
    render(<SavedFilters entityName='Person' current={[expression, expression2]} onApply={onApply} />)
    fireEvent.click(screen.getByRole('button', { name: /Saved filters/ }))
    fireEvent.change(await screen.findByRole('textbox', { name: 'Name of the filter' }), { target: { value: 'Adults' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    // all current filters are stored together (one filter tag each)
    expect(loadSavedFilters('Person')).toEqual({
      old: [expression, expression],
      Adults: [expression, expression2],
    })
    fireEvent.click(screen.getByRole('button', { name: 'old' }))
    // the parts of a saved query come back one by one
    expect(onApply.mock.lastCall![0]).toEqual([expression, expression])
    expect(onApply.mock.lastCall![1]).toBe('old')
    fireEvent.click(screen.getByRole('button', { name: /Saved filters/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Delete saved filter Adults' }))
    expect(Object.keys(loadSavedFilters('Person'))).toEqual(['old'])
    expect(within(document.body).queryByRole('button', { name: 'Adults' })).toBeNull()
  })
})
