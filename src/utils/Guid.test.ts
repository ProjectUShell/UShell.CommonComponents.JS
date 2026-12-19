import { afterEach, describe, expect, it, vi } from 'vitest'
import { newGuid } from './Guid'

const v4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

afterEach(() => vi.unstubAllGlobals())

describe('newGuid', () => {
  it('creates v4 guids', () => {
    expect(newGuid()).toMatch(v4)
    expect(newGuid()).not.toBe(newGuid())
  })

  it('works outside secure contexts (no crypto.randomUUID)', () => {
    vi.stubGlobal('isSecureContext', false)
    const randomUUID = vi.spyOn(crypto, 'randomUUID')
    expect(newGuid()).toMatch(v4)
    expect(randomUUID).not.toHaveBeenCalled()
  })
})
