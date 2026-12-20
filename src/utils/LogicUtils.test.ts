import { describe, expect, it } from 'vitest'
import { EntitySchema } from 'fusefx-modeldescription'
import {
  applyFilter,
  buildEqualsFilter,
  buildIsInFilter,
  getFirstEqualsFilterValue,
  getSelectedValues,
} from './LogicUtils'
import { FieldOperators, LegacyEqualOperator } from '../data/FieldOperators'

const schema = {
  name: 'Person',
  fields: [
    { name: 'Id', type: 'int32' },
    { name: 'Name', type: 'string' },
    { name: 'Age', type: 'int32' },
  ],
  indices: [],
} as unknown as EntitySchema

const people = [
  { Id: 1, Name: 'Anna', Age: 30 },
  { Id: 2, Name: 'Ben', Age: 40 },
  { Id: 3, Name: 'Carla', Age: 50 },
]

describe('filter building (backend contract of FUSE-fx)', () => {
  it('builds equals filters with the FUSE operator "==" (F-01)', () => {
    const filter = buildEqualsFilter('Id', 2)
    expect(filter.predicates[0]).toEqual({ fieldName: 'Id', operator: '==', valueSerialized: '2' })
    expect(FieldOperators.Equal).toBe('==')
  })

  it('builds "in" filters with a serialized array', () => {
    const filter = buildIsInFilter('Id', [1, 3])
    expect(filter.predicates[0]).toEqual({
      fieldName: 'Id',
      operator: 'in',
      valueSerialized: '[1,3]',
    })
    expect(getSelectedValues(filter, 'Id')).toEqual([1, 3])
  })

  it('reads the value of an equals filter, also with the legacy operator "="', () => {
    expect(getFirstEqualsFilterValue(buildEqualsFilter('Name', 'Ben'), 'Name')).toBe('Ben')
    const legacy = { ...buildEqualsFilter('Name', 'Ben') }
    legacy.predicates = [{ ...legacy.predicates[0], operator: LegacyEqualOperator }]
    expect(getFirstEqualsFilterValue(legacy, 'Name')).toBe('Ben')
  })
})

describe('applyFilter (local data sources)', () => {
  it('filters by equals and "in"', () => {
    expect(applyFilter(people, buildEqualsFilter('Name', 'Ben'), schema).map((p) => p.Id)).toEqual([
      2,
    ])
    expect(applyFilter(people, buildIsInFilter('Id', [1, 3]), schema).map((p) => p.Id)).toEqual([
      1, 3,
    ])
  })

  it('combines predicates with matchAll = false as OR', () => {
    const filter = {
      matchAll: false,
      negate: false,
      subTree: [],
      predicates: [
        ...buildEqualsFilter('Id', 1).predicates,
        ...buildEqualsFilter('Id', 3).predicates,
      ],
    }
    expect(applyFilter(people, filter, schema).map((p) => p.Id)).toEqual([1, 3])
  })

  it('compares numbers with >= and <=', () => {
    const filter = {
      matchAll: true,
      negate: false,
      subTree: [],
      predicates: [
        { fieldName: 'Age', operator: FieldOperators.GreaterOrEqual, valueSerialized: '40' },
        { fieldName: 'Age', operator: FieldOperators.LessOrEqual, valueSerialized: '45' },
      ],
    }
    expect(applyFilter(people, filter, schema).map((p) => p.Id)).toEqual([2])
  })

  it('returns an empty list for missing records', () => {
    expect(applyFilter(undefined as any, buildEqualsFilter('Id', 1), schema)).toEqual([])
  })
})

describe('client filter: ordered operators (numbers and dates)', () => {
  const events = [
    { Id: 1, At: '2026-01-10T08:00:00', Amount: 5 },
    { Id: 2, At: '2026-02-01T00:00:00', Amount: 50 },
    { Id: 3, At: null, Amount: null },
  ]
  const eventSchema = {
    name: 'Event',
    fields: [
      { name: 'Id', type: 'Int32' },
      { name: 'At', type: 'DateTime' },
      { name: 'Amount', type: 'Decimal' },
    ],
    indices: [],
  } as unknown as EntitySchema
  const where = (fieldName: string, operator: string, value: any) =>
    applyFilter(
      events,
      {
        matchAll: true,
        negate: false,
        subTree: [],
        predicates: [{ fieldName, operator, valueSerialized: JSON.stringify(value) }],
      },
      eventSchema,
    ).map((e) => e.Id)

  it('< and > restrict (they were ignored before)', () => {
    expect(where('Amount', '<', 10)).toEqual([1])
    expect(where('Amount', '>', 10)).toEqual([2])
  })

  it('dates are compared as dates, empty values never match', () => {
    expect(where('At', '>=', '2026-01-15')).toEqual([2])
    expect(where('At', '<', '2026-01-11')).toEqual([1])
    expect(where('At', '<=', '2026-03-01')).toEqual([1, 2])
    expect(where('At', '==', null)).toEqual([3])
  })
})
