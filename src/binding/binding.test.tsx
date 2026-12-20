import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression, PaginatedList } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import {
  columnFilterToExpression,
  columnFiltersToExpression,
  combineExpressions,
  describeColumnFilter,
} from './columnFilters'
import {
  columnTypeOfField,
  columnsFromSchema,
  searchExpressionOf,
  searchFieldsOf,
} from './schemaColumns'
import DataSourceTable from './DataSourceTable'

// ------------------------------------------------------------------ schema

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

const person: EntitySchema = {
  name: 'Person',
  namePlural: 'Persons',
  inheritedEntityName: null,
  summary: '',
  isBlEntrypoint: true,
  primaryKeyIndexName: 'PK',
  indices: [
    { name: 'PK', unique: true, memberFieldNames: ['Id'] },
    { name: 'FK_Country', unique: false, memberFieldNames: ['CountryId'] },
  ],
  fields: [
    field('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
    field('Age', 'Int32'),
    field('Name', 'String', { identityLabel: true, required: true }),
    field('Active', 'Boolean'),
    field('Kind', 'PersonKind', { knownValueRangeName: 'PersonKind' }),
    field('CountryId', 'Int32'),
    field('BirthDate', 'DateTime'),
    field('Secret', 'String', { systemInternal: true }),
  ],
} as any

const country: EntitySchema = {
  name: 'Country',
  namePlural: 'Countries',
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
  fields: [
    field('Id', 'Int32', { required: true }),
    field('Name', 'String', { identityLabel: true }),
  ],
} as any

const schemaRoot: SchemaRoot = {
  entities: [person, country],
  relations: [
    {
      name: 'Country_Person',
      primaryEntityName: 'Country',
      foreignEntityName: 'Person',
      foreignKeyIndexName: 'FK_Country',
      isLookupRelation: true,
      primaryEntityIsOptional: true,
      foreignEntityIsMultiple: true,
      primaryNavigationName: 'Persons',
      foreignNavigationName: 'Country',
      primaryNavigationSummary: '',
      foreignNavigationSummary: '',
      cascadeDelete: false,
    },
  ],
  knownValueRanges: [
    {
      name: 'PersonKind',
      knownValues: [
        { valueSerialized: '1', label: 'Customer' },
        { valueSerialized: '2', label: 'Supplier' },
      ],
    },
  ],
} as any

// ------------------------------------------------------------------ filters

describe('column filters -> FUSE expressions', () => {
  it('text operators follow the FUSE operator table', () => {
    const p = (op: any) =>
      columnFilterToExpression('Name', { kind: 'text', operator: op, value: 'an' })!.predicates[0]
    expect(p('contains')).toEqual({ fieldName: 'Name', operator: '>=', valueSerialized: '"an"' })
    expect(p('startsWith').operator).toBe('|*')
    expect(p('endsWith').operator).toBe('*|')
    expect(p('equals').operator).toBe('==')
    expect(p('notEquals').operator).toBe('!=')
    expect(
      columnFilterToExpression('Name', { kind: 'text', operator: 'contains', value: '' }),
    ).toBeNull()
  })

  it('ranges: both bounds inclusive; date-only "to" includes the whole day', () => {
    const n = columnFilterToExpression('Age', { kind: 'range', from: 18, to: 65 }, 'number')!
    expect(n.matchAll).toBe(true)
    expect(n.predicates).toEqual([
      { fieldName: 'Age', operator: '>=', valueSerialized: '18' },
      { fieldName: 'Age', operator: '<=', valueSerialized: '65' },
    ])
    const d = columnFilterToExpression('BirthDate', { kind: 'range', to: '2026-12-31' }, 'date')!
    expect(d.predicates).toEqual([
      { fieldName: 'BirthDate', operator: '<', valueSerialized: '"2027-01-01"' },
    ])
  })

  it('choices: ==, in, and an explicit OR with "empty"', () => {
    expect(
      columnFilterToExpression('Kind', { kind: 'choice', values: [1] })!.predicates[0],
    ).toEqual({
      fieldName: 'Kind',
      operator: '==',
      valueSerialized: '1',
    })
    expect(
      columnFilterToExpression('Kind', { kind: 'choice', values: [1, 2] })!.predicates[0],
    ).toEqual({
      fieldName: 'Kind',
      operator: 'in',
      valueSerialized: '[1,2]',
    })
    const withEmpty = columnFilterToExpression('Kind', { kind: 'choice', values: [1, null] })!
    expect(withEmpty.matchAll).toBe(false)
    expect(withEmpty.predicates.map((x) => x.operator + x.valueSerialized)).toEqual([
      '==1',
      '==null',
    ])
    expect(columnFilterToExpression('Kind', { kind: 'empty' })!.predicates[0].valueSerialized).toBe(
      'null',
    )
    expect(columnFilterToExpression('Kind', { kind: 'notEmpty' })!.predicates[0].operator).toBe(
      '!=',
    )
  })

  it('combines column filters with AND as sub trees (nothing dropped)', () => {
    const e = columnFiltersToExpression(
      {
        name: { kind: 'text', operator: 'contains', value: 'a' },
        kind: { kind: 'choice', values: [1, null] },
        unknown: { kind: 'empty' },
      },
      [
        { key: 'name', fieldName: 'Name' },
        { key: 'kind', fieldName: 'Kind' },
      ],
    )!
    expect(e.matchAll).toBe(true)
    expect(e.subTree).toHaveLength(2)
    expect(e.subTree[1].matchAll).toBe(false)
    expect(combineExpressions([null, undefined])).toBeUndefined()
    const single: LogicalExpression = { matchAll: true, negate: false, predicates: [], subTree: [] }
    expect(combineExpressions([single])).toBeUndefined() // empty expressions are ignored
  })

  it('describes filters for chips', () => {
    expect(describeColumnFilter({ kind: 'text', operator: 'startsWith', value: 'B' })).toBe(
      "starts with 'B'",
    )
    expect(describeColumnFilter({ kind: 'range', from: 1 })).toBe('≥ 1')
    expect(describeColumnFilter({ kind: 'choice', values: [1, null] }, (v) => 'x' + v)).toBe(
      'x1, (empty)',
    )
  })
})

// ------------------------------------------------------------------ columns

describe('columnsFromSchema', () => {
  it('maps FUSE field types', () => {
    expect(columnTypeOfField('Int64')).toBe('integer')
    expect(columnTypeOfField('Decimal')).toBe('decimal')
    expect(columnTypeOfField('DateTime')).toBe('datetime')
    expect(columnTypeOfField('Boolean')).toBe('boolean')
    expect(columnTypeOfField('Guid')).toBe('guid')
    expect(columnTypeOfField('TransactionKind')).toBe('text')
  })

  it('identity label first, no system internal fields, labels, known values and lookups', () => {
    const columns = columnsFromSchema(person, {
      schemaRoot,
      lookupLabel: (entity, key) => (entity == 'Country' && key == 49 ? 'Germany' : undefined),
    })
    expect(columns.map((c) => c.key)).toEqual([
      'Name',
      'Id',
      'Age',
      'Active',
      'Kind',
      'CountryId',
      'BirthDate',
    ])
    const byKey = (k: string) => columns.find((c) => c.key == k)!
    expect(byKey('BirthDate').header).toBe('Birth Date')
    expect(byKey('BirthDate').filterKind).toBe('datetime')
    expect(byKey('CountryId').header).toBe('Country')
    // keys are shown without thousands separator
    expect(byKey('Id').formatOptions).toEqual({ useGrouping: false })
    expect(byKey('CountryId').formatOptions).toBeUndefined()
    expect(byKey('CountryId').filterKind).toBe('lookup')
    expect(byKey('CountryId').render!(49, {}, {} as any)).toBe('Germany')
    expect(byKey('Kind').filterKind).toBe('choice')
    expect(byKey('Kind').render!(2, {}, {} as any)).toBe('Supplier')
    expect(byKey('Active').choices).toHaveLength(2)
    // FUSE delivers camelCase properties
    expect(byKey('Name').value!({ name: 'Anna' })).toBe('Anna')
  })

  it('layout: tableFields order and display labels', () => {
    const columns = columnsFromSchema(person, {
      schemaRoot,
      layout: {
        entityName: 'Person',
        tableFields: ['Age', 'Name'],
        fieldLayouts: [{ fieldName: 'Age', displayLabel: 'Years' }],
      } as any,
    })
    expect(columns.map((c) => c.header)).toEqual(['Years', 'Name'])
  })

  it('search fields: identity label and indexed strings, contains with OR', () => {
    expect(searchFieldsOf(person)).toEqual(['Name'])
    const e = searchExpressionOf(person, ' ann ')!
    expect(e.matchAll).toBe(false)
    expect(e.predicates).toEqual([{ fieldName: 'Name', operator: '>=', valueSerialized: '"ann"' }])
    expect(searchExpressionOf(person, '  ')).toBeNull()
  })
})

// ------------------------------------------------------------------ DataSourceTable

const people = [
  {
    id: 1,
    name: 'Anna',
    age: 31,
    active: true,
    kind: 1,
    countryId: 49,
    birthDate: '1995-03-01T00:00:00',
  },
  { id: 2, name: 'Ben', age: 45, active: false, kind: 2, countryId: 33, birthDate: null },
]

function fakeDataSource(extra: Partial<IDataSource> = {}) {
  const getRecords = vi.fn((..._args: any[]): Promise<PaginatedList> =>
    Promise.resolve({ page: people, total: 42 }),
  )
  const ds: IDataSource = {
    dataSourceUid: 'persons',
    entitySchema: person,
    entityFactoryMethod: () => ({}),
    entityInsertMethod: () => Promise.resolve(true),
    entityUpdateMethod: () => Promise.resolve(true),
    entityDeleteMethod: () => Promise.resolve(true),
    extractIdentityFrom: (e: any) => e,
    containsIdentityOf: () => Promise.resolve(true),
    getRecords,
    getRecord: () => Promise.resolve({}),
    getEntityRefs: () => Promise.resolve({ page: [], total: 0 }),
    ...extra,
  } as any
  return { ds, getRecords }
}

const countries = {
  getEntityRefs: vi.fn((..._args: any[]) =>
    Promise.resolve({
      page: [
        { key: 49, label: 'Germany' },
        { key: 33, label: 'France' },
      ],
      total: 2,
    }),
  ),
}
const manager: IDataSourceManagerWidget = {
  getSchemaRoot: () => schemaRoot,
  tryGetDataSource: (name: string) =>
    name == 'Country' ? ({ entitySchema: country, ...countries } as any) : null,
}

describe('DataSourceTable', () => {
  beforeEach(() => {
    localStorage.clear()
    countries.getEntityRefs.mockClear()
  })

  it('loads a page with server paging and resolves lookup labels', async () => {
    const { ds, getRecords } = fakeDataSource()
    render(<DataSourceTable dataSource={ds} dataSourceManager={manager} defaultPageSize={10} />)
    expect(await screen.findByText('Anna')).toBeInTheDocument()
    expect(getRecords).toHaveBeenLastCalledWith(undefined, { pageNumber: 1, pageSize: 10 }, [])
    expect(screen.getByRole('grid', { name: 'Persons' })).toHaveAttribute('aria-rowcount', '43')
    expect(await screen.findByText('Germany')).toBeInTheDocument()
    expect(screen.getByText('Supplier')).toBeInTheDocument()
    // the referenced records were asked by key in one request
    expect(countries.getEntityRefs.mock.calls[0][0]).toMatchObject({
      predicates: [{ fieldName: 'Id', operator: 'in', valueSerialized: '[49,33]' }],
    })
  })

  it('sorting and paging go to the data source with the field names', async () => {
    const { ds, getRecords } = fakeDataSource()
    render(<DataSourceTable dataSource={ds} defaultPageSize={10} />)
    await screen.findByText('Anna')
    fireEvent.click(screen.getByRole('columnheader', { name: /Age/ }))
    await waitFor(() =>
      expect(getRecords).toHaveBeenLastCalledWith(undefined, { pageNumber: 1, pageSize: 10 }, [
        { fieldName: 'Age', descending: false },
      ]),
    )
    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    await waitFor(() =>
      expect(getRecords).toHaveBeenLastCalledWith(undefined, { pageNumber: 2, pageSize: 10 }, [
        { fieldName: 'Age', descending: false },
      ]),
    )
  })

  it('column filter: editor, FUSE expression, chip and removal', async () => {
    const { ds, getRecords } = fakeDataSource()
    render(<DataSourceTable dataSource={ds} schemaRoot={schemaRoot} />)
    await screen.findByText('Anna')
    fireEvent.click(screen.getByRole('button', { name: 'Filter Kind' }))
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Supplier' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    await waitFor(() =>
      expect(getRecords.mock.lastCall![0]).toEqual({
        matchAll: true,
        negate: false,
        predicates: [{ fieldName: 'Kind', operator: '==', valueSerialized: '2' }],
        subTree: [],
      }),
    )
    const chips = screen.getByRole('group', { name: 'Active filters' })
    expect(within(chips).getByText('Supplier')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Kind' }))
    await waitFor(() => expect(getRecords.mock.lastCall![0]).toBeUndefined())
  })

  it('search: filter on the search fields, combined with the fixed filter', async () => {
    const { ds, getRecords } = fakeDataSource()
    const fixed: LogicalExpression = {
      matchAll: true,
      negate: false,
      predicates: [{ fieldName: 'Active', operator: '==', valueSerialized: 'true' }],
      subTree: [],
    }
    render(<DataSourceTable dataSource={ds} filter={fixed} />)
    await screen.findByText('Anna')
    expect(getRecords.mock.lastCall![0]).toEqual(fixed)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Persons' }), {
      target: { value: 'an' },
    })
    await waitFor(() => {
      const e: LogicalExpression = getRecords.mock.lastCall![0] as any
      expect(e.subTree).toHaveLength(2)
      expect(e.subTree[1].predicates[0]).toEqual({
        fieldName: 'Name',
        operator: '>=',
        valueSerialized: '"an"',
      })
    })
  })

  it("search: the backend search is used when supported and nothing else filters ('auto')", async () => {
    const search = vi.fn((..._args: any[]) => Promise.resolve({ page: [people[1]], total: 1 }))
    const { ds } = fakeDataSource({
      getCapabilities: () => Promise.resolve({ supportsSearchExpressions: true }),
      getRecordsBySearchExpression: search,
    })
    render(<DataSourceTable dataSource={ds} />)
    await screen.findByText('Anna')
    await act(() => Promise.resolve())
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ben' } })
    await waitFor(() =>
      expect(search).toHaveBeenCalledWith('ben', { pageNumber: 1, pageSize: 20 }, []),
    )
    await waitFor(() => expect(screen.queryByText('Anna')).toBeNull())
  })

  const advanced: LogicalExpression = {
    matchAll: false,
    negate: false,
    subTree: [],
    predicates: [
      { fieldName: 'Kind', operator: '==', valueSerialized: '2' },
      { fieldName: 'CountryId', operator: '==', valueSerialized: '33' },
    ],
  }
  const second: LogicalExpression = {
    matchAll: true,
    negate: false,
    subTree: [],
    predicates: [{ fieldName: 'Name', operator: '|*', valueSerialized: '"A"' }],
  }

  it('shows the error of the data source', async () => {
    const { ds } = fakeDataSource({
      getRecords: () => Promise.reject(new Error('504 Gateway Timeout')),
    } as any)
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<DataSourceTable dataSource={ds} />)
    expect(await screen.findByText('504 Gateway Timeout')).toBeInTheDocument()
    spy.mockRestore()
  })
  it('advanced filters: each one a chip, combined with AND, removable one by one', async () => {
    const { ds, getRecords } = fakeDataSource()
    render(
      <DataSourceTable
        dataSource={ds}
        dataSourceManager={manager}
        advancedFilter
        defaultAdvancedFilters={[advanced, second]}
        defaultFilters={{ Age: { kind: 'range', from: 18 } }}
      />,
    )
    await screen.findByText('Anna')
    const e: LogicalExpression = getRecords.mock.lastCall![0] as any
    expect(e.matchAll).toBe(true)
    expect(e.subTree[1]).toEqual(advanced)
    expect(e.subTree[2]).toEqual(second)
    // one chip per filter, described with the labels of known values and lookups
    expect(await screen.findByText("Kind is Supplier or Country is France", { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Edit Filter 2/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add filter (2 set)' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove Filter 1' }))
    await waitFor(() => expect((getRecords.mock.lastCall![0] as any).subTree[1]).toEqual(second))
    expect(screen.queryByText("Kind is Supplier", { exact: false })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Remove Filter' }))
    await waitFor(() => expect((getRecords.mock.lastCall![0] as any).predicates[0].fieldName).toBe('Age'))
  })
  it('advanced filters: "Filter" adds a new one, a chip opens its filter for editing', async () => {
    const { ds, getRecords } = fakeDataSource()
    render(
      <DataSourceTable
        dataSource={ds}
        dataSourceManager={manager}
        advancedFilter
        defaultAdvancedFilters={[advanced]}
      />,
    )
    await screen.findByText('Anna')
    // edit the existing filter: the builder shows its conditions
    fireEvent.click(screen.getByRole('button', { name: /Edit Filter/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/Edit filter of/)).toBeInTheDocument()
    expect(within(dialog).getAllByRole('combobox', { name: /Field of condition/ })).toHaveLength(2)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(getRecords.mock.lastCall![0]).toBeFalsy())
    // a new filter: "Add" stays disabled until a condition is complete
    fireEvent.click(screen.getByRole('button', { name: 'Add filter' }))
    const dialog2 = await screen.findByRole('dialog')
    expect(within(dialog2).getByText(/New filter for/)).toBeInTheDocument()
    expect(within(dialog2).getByRole('button', { name: 'Add' })).toBeDisabled()
  })
})
