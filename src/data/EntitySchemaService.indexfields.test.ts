import { describe, expect, it, vi } from 'vitest'
import { EntitySchemaService } from './EntitySchemaService'

const person: any = {
  name: 'Person',
  fields: [
    { name: 'Id', type: 'int32', required: true },
    { name: 'NationalityId', type: 'int32', required: false },
  ],
  indices: [{ name: 'Id', memberFieldNames: ['Id'] }],
}

describe('EntitySchemaService.getFields', () => {
  it('uses the index when it exists', () => {
    expect(EntitySchemaService.getFields('Id', person).map((f) => f.name)).toEqual(['Id'])
  })
  it('falls back to the field of the same name (FK without index), without error', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(EntitySchemaService.getFields('NationalityId', person).map((f) => f.name)).toEqual([
      'NationalityId',
    ])
    expect(err).not.toHaveBeenCalled()
    err.mockRestore()
  })
  it('returns no fields for unknown names', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(EntitySchemaService.getFields('Nope', person)).toEqual([])
    err.mockRestore()
  })
})
