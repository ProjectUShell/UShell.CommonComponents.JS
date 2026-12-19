import { describe, expect, it } from 'vitest'
import { getFirstEqualsFilterValue, getSelectedValues } from './LogicUtils'

function filterWith(operator: string, valueSerialized: string): any {
  return {
    matchAll: true,
    negate: false,
    subTree: [],
    predicates: [{ fieldName: 'State', operator, valueSerialized }],
  }
}

describe('LogicUtils filter value parsing', () => {
  it('getSelectedValues tolerates values that are not JSON', () => {
    expect(getSelectedValues(filterWith('in', '["a","b"]'), 'State')).toEqual(['a', 'b'])
    expect(getSelectedValues(filterWith('in', 'a'), 'State')).toEqual(['a'])
    expect(getSelectedValues(filterWith('in', ''), 'State')).toEqual([])
  })

  it('getFirstEqualsFilterValue tolerates values that are not JSON', () => {
    expect(getFirstEqualsFilterValue(filterWith('==', '"open"'), 'State')).toBe('open')
    expect(getFirstEqualsFilterValue(filterWith('==', 'open'), 'State')).toBe('open')
  })
})
