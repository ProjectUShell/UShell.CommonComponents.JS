import { describe, expect, it } from 'vitest'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { getParentFilter, setParentId } from './DataSourceService'
import { applyFilter } from '../utils/LogicUtils'

const parentSchema = {
  name: 'Order',
  namePlural: 'Orders',
  primaryKeyIndexName: 'PK_Order',
  fields: [{ name: 'Id', type: 'int32' }],
  indices: [{ name: 'PK_Order', unique: true, memberFieldNames: ['Id'] }],
} as unknown as EntitySchema

function childSchema(withFkIndex: boolean): EntitySchema {
  return {
    name: 'OrderItem',
    namePlural: 'OrderItems',
    primaryKeyIndexName: 'PK_OrderItem',
    fields: [
      { name: 'Id', type: 'int32' },
      { name: 'OrderId', type: 'int32' },
    ],
    indices: [
      { name: 'PK_OrderItem', unique: true, memberFieldNames: ['Id'] },
      ...(withFkIndex ? [{ name: 'FK_Order', unique: false, memberFieldNames: ['OrderId'] }] : []),
    ],
  } as unknown as EntitySchema
}

function schemaRoot(foreignKeyIndexName: string, child: EntitySchema): SchemaRoot {
  return {
    entities: [parentSchema, child],
    relations: [
      {
        name: 'Items',
        primaryEntityName: 'Order',
        foreignEntityName: 'OrderItem',
        foreignKeyIndexName,
        foreignNavigationName: 'Order',
      },
    ],
  } as unknown as SchemaRoot
}

const children = [
  { id: 1, orderId: 0 },
  { id: 2, orderId: 7 },
  { id: 3, orderId: 7 },
]

describe('getParentFilter', () => {
  it('resolves the foreign key index to its member field', () => {
    const child = childSchema(true)
    const filter = getParentFilter(schemaRoot('FK_Order', child), parentSchema, child, { id: 7 })!
    expect(filter.predicates).toEqual([
      { operator: '==', fieldName: 'OrderId', valueSerialized: '7' },
    ])
    expect(applyFilter(children, filter, child).map((c) => c.id)).toEqual([2, 3])
  })

  it('falls back to the index name as field name when no such index exists', () => {
    const child = childSchema(false)
    const filter = getParentFilter(schemaRoot('OrderId', child), parentSchema, child, { Id: 7 })!
    expect(filter.predicates[0].fieldName).toBe('OrderId')
  })

  it('treats key 0 as a valid key', () => {
    const child = childSchema(true)
    const filter = getParentFilter(schemaRoot('FK_Order', child), parentSchema, child, { id: 0 })!
    expect(applyFilter(children, filter, child).map((c) => c.id)).toEqual([1])
  })

  it('matches nothing when the parent has no key', () => {
    const child = childSchema(true)
    const filter = getParentFilter(schemaRoot('FK_Order', child), parentSchema, child, {})!
    expect(filter).not.toBeNull()
    expect(filter.negate).toBe(true)
    expect(applyFilter(children, filter, child)).toEqual([])
  })

  it('returns null when there is no relation', () => {
    const child = childSchema(true)
    const root = { entities: [], relations: [] } as unknown as SchemaRoot
    expect(getParentFilter(root, parentSchema, child, { id: 1 })).toBeNull()
  })
})

describe('setParentId', () => {
  it('sets the member field of the foreign key index', () => {
    const child = childSchema(true)
    const record: any = {}
    setParentId(record, schemaRoot('FK_Order', child), parentSchema, child, { id: 7 })
    expect(record).toEqual({ OrderId: 7 })
  })

  it('sets the navigation property when the child has no foreign key field', () => {
    const child = childSchema(false)
    const record: any = {}
    const parent = { id: 7 }
    setParentId(record, schemaRoot('FK_Unknown', child), parentSchema, child, parent)
    expect(record).toEqual({ Order: parent })
  })
})
