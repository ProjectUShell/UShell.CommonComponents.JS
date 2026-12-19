import { describe, expect, it } from 'vitest'
import { toDateInputValue } from './InputField'

describe('toDateInputValue (C-11)', () => {
  it('takes the date part of ISO strings as it is (no UTC shift)', () => {
    expect(toDateInputValue('2024-03-05')).toBe('2024-03-05')
    expect(toDateInputValue('2024-03-05T00:00:00+02:00')).toBe('2024-03-05')
    expect(toDateInputValue('2024-03-05T23:30:00')).toBe('2024-03-05')
  })

  it('reads Date objects with the local getters', () => {
    // local midnight: toISOString() would give the previous day east of UTC
    expect(toDateInputValue(new Date(2024, 2, 5))).toBe('2024-03-05')
    expect(toDateInputValue(new Date(2024, 2, 5, 23, 59))).toBe('2024-03-05')
  })

  it('returns undefined for empty and invalid values instead of throwing', () => {
    expect(toDateInputValue(null)).toBeUndefined()
    expect(toDateInputValue('')).toBeUndefined()
    expect(toDateInputValue('no date')).toBeUndefined()
    expect(toDateInputValue(new Date('invalid'))).toBeUndefined()
  })
})
