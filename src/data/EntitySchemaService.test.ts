import { describe, expect, it } from 'vitest'
import { EntitySchema } from 'fusefx-modeldescription'
import { EntitySchemaService } from './EntitySchemaService'

function schemaWith(fields: any[], keyField = 'Id'): EntitySchema {
  return {
    name: 'Item',
    namePlural: 'Items',
    primaryKeyIndexName: 'PK',
    fields,
    indices: [{ name: 'PK', unique: true, memberFieldNames: [keyField] }],
  } as unknown as EntitySchema
}

describe('EntitySchemaService.createNewEntity', () => {
  it('leaves a numeric primary key empty (assigned by the backend)', () => {
    const entity = EntitySchemaService.createNewEntity(
      schemaWith([
        { name: 'Id', type: 'int32', required: true },
        { name: 'Title', type: 'string', required: true },
      ]),
    )
    expect('Id' in entity).toBe(false)
    expect(entity.Title).toBe('')
  })

  it('generates a uuid for a guid primary key', () => {
    const entity = EntitySchemaService.createNewEntity(
      schemaWith([{ name: 'Uid', type: 'Guid', required: true }], 'Uid'),
    )
    expect(entity.Uid).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('uses type defaults for required fields and null for optional ones', () => {
    const entity = EntitySchemaService.createNewEntity(
      schemaWith([
        { name: 'Id', type: 'int32', required: true },
        { name: 'Count', type: 'int32', required: true },
        { name: 'Done', type: 'bool', required: true },
        { name: 'Notes', type: 'string', required: false },
      ]),
    )
    expect(entity).toEqual({ Count: 0, Done: false, Notes: null })
  })

  it('parses declared default values to the field type', () => {
    const entity = EntitySchemaService.createNewEntity(
      schemaWith([
        { name: 'Id', type: 'int32', required: true },
        { name: 'Priority', type: 'int32', required: true, defaultValue: '2' },
        { name: 'Active', type: 'bool', required: true, defaultValue: 'true' },
      ]),
    )
    expect(entity).toEqual({ Priority: 2, Active: true })
  })
})
