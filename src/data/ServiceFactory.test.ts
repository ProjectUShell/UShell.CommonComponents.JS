import { describe, expect, it, vi } from 'vitest'
import { createServiceProxy } from './ServiceFactory'

interface IDemoService {
  getSummary(args?: object): Promise<any>
}

function mockFetch(response: Partial<Response> | null) {
  const fetchMock = vi
    .fn()
    .mockImplementation(() =>
      response ? Promise.resolve(response) : Promise.reject(new Error('offline')),
    )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('createServiceProxy (UJMW client)', () => {
  it('posts to {baseUrl}/{Method} with headers and merged body', async () => {
    const fetchMock = mockFetch({
      ok: true,
      json: () => Promise.resolve({ return: 42, fault: null }),
    } as any)
    const service = createServiceProxy<IDemoService>(
      'http://host/api/v1/todo/',
      () => ({ Authorization: 'token' }),
      () => ({ _: { Tenant: 'A' } }),
    )

    const answer = await service.getSummary({ filter: 'open' })

    expect(answer).toEqual({ return: 42, fault: null })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('http://host/api/v1/todo/GetSummary')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ Authorization: 'token', 'Content-Type': 'application/json' })
    expect(JSON.parse(init.body)).toEqual({ _: { Tenant: 'A' }, filter: 'open' })
  })

  it('turns network errors into a fault', async () => {
    mockFetch(null)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const answer = await createServiceProxy<IDemoService>('http://host/api').getSummary()
    expect(answer).toEqual({ return: null, fault: 'Network error' })
  })

  it('turns http errors into a fault', async () => {
    mockFetch({ ok: false, statusText: 'Unauthorized' } as any)
    const answer = await createServiceProxy<IDemoService>('http://host/api').getSummary()
    expect(answer).toEqual({ return: null, fault: 'Unauthorized' })
  })
})

describe('createServiceProxy (robustness)', () => {
  it('is not thenable, so it can be awaited / returned from async functions', async () => {
    const fetchMock = mockFetch({ ok: true, text: () => Promise.resolve('{}') } as any)
    const service = createServiceProxy<IDemoService>('http://host/api')
    expect((service as any).then).toBeUndefined()
    expect((service as any).toJSON).toBeUndefined()
    expect((service as any)[Symbol.toPrimitive]).toBeUndefined()
    const awaited = await Promise.resolve(service)
    expect(awaited).toBe(service)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('turns an empty body into a fault', async () => {
    mockFetch({ ok: true, status: 200, text: () => Promise.resolve('') } as any)
    const answer = await createServiceProxy<IDemoService>('http://host/api').getSummary()
    expect(answer.return).toBeNull()
    expect(answer.fault).toBeTruthy()
  })

  it('turns 204 No Content into a fault', async () => {
    mockFetch({ ok: true, status: 204, text: () => Promise.resolve('') } as any)
    const answer = await createServiceProxy<IDemoService>('http://host/api').getSummary()
    expect(answer.fault).toBeTruthy()
  })

  it('turns a non-JSON body into a fault', async () => {
    mockFetch({ ok: true, status: 200, text: () => Promise.resolve('<html>') } as any)
    const answer = await createServiceProxy<IDemoService>('http://host/api').getSummary()
    expect(answer).toEqual({ return: null, fault: 'Invalid response (no JSON)' })
  })

  it('parses the UJMW envelope from the body text', async () => {
    mockFetch({
      ok: true,
      status: 200,
      text: () => Promise.resolve('{"return":1,"fault":null}'),
    } as any)
    const answer = await createServiceProxy<IDemoService>('http://host/api').getSummary()
    expect(answer).toEqual({ return: 1, fault: null })
  })
})
