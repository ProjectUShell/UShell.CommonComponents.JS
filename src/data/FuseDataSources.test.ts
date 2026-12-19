import { describe, expect, it, vi } from 'vitest'
import { EntitySchema } from 'fusefx-modeldescription'
import { FuseDataStore } from './FuseDataStore'
import { FuseDataSourceBody } from './FuseDataSourceBody'
import { FuseDataSourceMethod } from './FuseDataSourceMethod'
import { FuseDataSourceRoute } from './FuseDataSourceRoute'
import { areKeysEqual, getPagingArgs } from './FuseDataSourceHelpers'

const schema = {
  name: 'Item',
  namePlural: 'Items',
  primaryKeyIndexName: 'PK',
  fields: [
    { name: 'Id', type: 'int32' },
    { name: 'Name', type: 'string' },
  ],
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
} as unknown as EntitySchema

/** a FuseDataStore whose post() answers by the last url segment */
function createStore(answers: { [method: string]: any }) {
  const store = new FuseDataStore('http://host/', 'body')
  const post = vi.fn().mockImplementation((url: string, body: any) => {
    const method = Object.keys(answers).find((m) => url.endsWith(m))
    if (!method) return Promise.reject(new Error('unexpected ' + url))
    return Promise.resolve(answers[method])
  })
  store.post = post as any
  return { store, post }
}

const variants = [
  {
    name: 'body',
    create: (s: FuseDataStore) => new FuseDataSourceBody('http://host/', schema, s),
    refs: 'GetEntityRefs',
    count: 'Count',
    del: 'TryDeleteEntities',
    list: 'GetEntities',
  },
  {
    name: 'route',
    create: (s: FuseDataStore) => new FuseDataSourceRoute('http://host/', schema, s),
    refs: 'Item/GetEntityRefs',
    count: 'Item/Count',
    del: 'Item/TryDeleteEntities',
    list: 'Item/GetEntities',
  },
  {
    name: 'method',
    create: (s: FuseDataStore) => new FuseDataSourceMethod('http://host/', schema, s),
    refs: 'GetItemRefs',
    count: 'GetItemCount',
    del: 'TryDeleteItemList',
    list: 'GetItemList',
  },
]

describe.each(variants)('FuseDataSource ($name)', (v) => {
  it('getEntityRefs uses the count and the page size as limit', async () => {
    const { store, post } = createStore({
      [v.refs]: { return: [{ key: 3, label: 'c' }] },
      [v.count]: { return: 23 },
    })
    const result = await v.create(store).getEntityRefs(undefined, { pageNumber: 3, pageSize: 10 })
    expect(result).toEqual({ page: [{ key: 3, label: 'c' }], total: 23 })
    const refsBody = post.mock.calls.find((c) => c[0].endsWith(v.refs))![1]
    expect(refsBody.limit).toBe(10)
    expect(refsBody.skip).toBe(20)
  })

  it('getEntityRefs without paging sends no limit and counts the answer', async () => {
    const { store, post } = createStore({
      [v.refs]: { return: [{ key: 1 }, { key: 2 }] },
    })
    const result = await v.create(store).getEntityRefs()
    expect(result.total).toBe(2)
    const refsBody = post.mock.calls[0][1]
    expect('limit' in refsBody).toBe(false)
    expect(post.mock.calls.some((c) => c[0].endsWith(v.count))).toBe(false)
  })

  it('entityDeleteMethod resolves true only if all keys were deleted', async () => {
    const ds = v.create(createStore({ [v.del]: { return: [1, 2] } }).store)
    await expect(ds.entityDeleteMethod([{ id: 1 }, { Id: 2 }])).resolves.toBe(true)
    const ds2 = v.create(createStore({ [v.del]: { return: [1] } }).store)
    await expect(ds2.entityDeleteMethod([{ id: 1 }, { id: 2 }])).resolves.toBe(false)
  })

  it('entityDeleteMethod throws on fault', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const ds = v.create(createStore({ [v.del]: { return: null, fault: 'locked' } }).store)
    await expect(ds.entityDeleteMethod([{ id: 1 }])).rejects.toBe('locked')
  })

  it('getRecord loads by primary key', async () => {
    const { store, post } = createStore({
      [v.list]: { return: [{ id: 5, name: 'e' }] },
      [v.count]: { return: 1 },
    })
    await expect(v.create(store).getRecord(5 as any)).resolves.toEqual({ id: 5, name: 'e' })
    expect(post.mock.calls[0][1].filter.predicates[0]).toMatchObject({
      fieldName: 'Id',
      valueSerialized: '5',
    })
  })
})

describe('FuseDataSourceHelpers', () => {
  it('getPagingArgs', () => {
    expect(getPagingArgs(undefined)).toEqual({})
    expect(getPagingArgs({ pageNumber: 2, pageSize: 25 })).toEqual({ limit: 25, skip: 25 })
  })

  it('areKeysEqual compares int64 strings, guid case and composite key names', () => {
    expect(areKeysEqual(5, '5')).toBe(true)
    expect(areKeysEqual('ABC-d', 'abc-D')).toBe(true)
    expect(areKeysEqual({ key1: 1, key2: 'a' }, { Key1: 1, Key2: 'a' })).toBe(true)
    expect(areKeysEqual({ key1: 1, key2: 'a' }, { key1: 1, key2: 'b' })).toBe(false)
  })
})
