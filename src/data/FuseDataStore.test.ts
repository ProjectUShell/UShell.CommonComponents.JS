import { afterEach, describe, expect, it, vi } from 'vitest'
import { EntitySchema } from 'fusefx-modeldescription'
import { FuseDataStore, FuseRequestError, SchemaRootLoadError } from './FuseDataStore'

function mockFetch(status: number, body: string) {
  const fetchMock = vi.fn().mockImplementation(() =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      text: () => Promise.resolve(body),
    }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const longSchema = {
  name: 'Item',
  fields: [
    { name: 'Id', type: 'Int64' },
    { name: 'Amount', type: 'double' },
  ],
  indices: [],
} as unknown as EntitySchema

afterEach(() => {
  FuseDataStore.getTokenMethod = null
})

describe('FuseDataStore.safeParseJson', () => {
  const store = new FuseDataStore('http://host/', 'body')

  it('keeps positive and negative int64 values as string', () => {
    const r = store.safeParseJson(
      '{"return":[{"id":9223372036854775807,"amount":1},{"Id":-9223372036854775807,"amount":2}]}',
      longSchema,
    )
    expect(r.return[0].id).toBe('9223372036854775807')
    expect(r.return[1].Id).toBe('-9223372036854775807')
    expect(r.return[0].amount).toBe(1)
  })

  it('returns null for an empty body', () => {
    expect(store.safeParseJson('', longSchema)).toBeNull()
  })
})

describe('FuseDataStore.post', () => {
  it('does not send an Authorization header without token', async () => {
    const fetchMock = mockFetch(200, '{"return":1}')
    FuseDataStore.getTokenMethod = () => null as any
    await new FuseDataStore('http://host/', 'body').post('http://host/X', {})
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()

    FuseDataStore.getTokenMethod = () => 'Bearer null'
    await new FuseDataStore('http://host/', 'body').post('http://host/X', {})
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBeUndefined()
  })

  it('prefers the per-instance token provider over the static one', async () => {
    const fetchMock = mockFetch(200, '{"return":1}')
    FuseDataStore.getTokenMethod = () => 'Bearer global'
    const store = new FuseDataStore('http://host/', 'body')
    store.setTokenProvider((uid) => `Bearer own-${uid}`)
    await store.post('http://host/X', {})
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer own-')

    const store2 = new FuseDataStore(
      'http://host/',
      'body',
      undefined,
      'tsu',
      undefined,
      undefined,
      undefined,
      () => 'Bearer ctor',
    )
    await store2.post('http://host/X', {})
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer ctor')

    await new FuseDataStore('http://host/', 'body').post('http://host/X', {})
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe('Bearer global')
  })

  it("does not mutate the caller's bodyParams", async () => {
    const fetchMock = mockFetch(200, '{"return":1}')
    const store = new FuseDataStore('http://host/', 'body', undefined, undefined, () => ({
      tenant: 'A',
    }))
    const filter = {
      matchAll: true,
      negate: false,
      predicates: [{ fieldName: 'x', operator: '=', valueSerialized: '1' }],
      subTree: [],
    }
    const body = { entityName: 'Item', filter }
    await store.post('http://host/X', body)
    expect(body).toEqual({ entityName: 'Item', filter })
    expect(filter.predicates[0].operator).toBe('=')
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(sent.tenant).toBe('A')
    expect(sent.filter.predicates[0].operator).toBe('==')
  })
})

describe('FuseDataStore.init', () => {
  it('rejects with an Error that keeps the cause', async () => {
    mockFetch(401, '{"fault":"not authorized"}')
    const store = new FuseDataStore('http://host/', 'body')
    const error: any = await store.init().catch((e) => e)
    expect(error).toBeInstanceOf(SchemaRootLoadError)
    expect(error).toBeInstanceOf(Error)
    expect(error.status).toBe(401)
    expect(error.cause).toBeInstanceOf(FuseRequestError)
    expect(error.message).toContain('not authorized')
  })

  it('rejects with an Error when no SchemaRoot is returned', async () => {
    mockFetch(200, '{"return":null}')
    const error: any = await new FuseDataStore('http://host/', 'body').init().catch((e) => e)
    expect(error).toBeInstanceOf(SchemaRootLoadError)
  })

  it('loads the SchemaRoot', async () => {
    mockFetch(200, '{"return":{"entities":[],"relations":[]}}')
    const store = new FuseDataStore('http://host/', 'body')
    await store.init()
    expect(store.getSchemaRoot()).toEqual({ entities: [], relations: [] })
  })
})
