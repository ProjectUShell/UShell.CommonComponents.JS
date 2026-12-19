import { describe, expect, it, vi } from 'vitest'
import { EntitySchema, FieldSchema, SchemaRoot } from 'fusefx-modeldescription'
import { EntitySchemaService } from './EntitySchemaService'
import { LocalWidgetHost } from './LocalWidgetHost'

describe('EntitySchemaService.convertToString (datetime)', () => {
  it('keeps the date part of ISO strings (no UTC shift)', () => {
    expect(EntitySchemaService.convertToString('DateTime', '2024-03-05T00:00:00+02:00')).toBe(
      '2024-03-05',
    )
    expect(EntitySchemaService.convertToString('datetime', '2024-03-05')).toBe('2024-03-05')
  })

  it('formats Date objects with the local date', () => {
    expect(EntitySchemaService.convertToString('datetime', new Date(2024, 2, 5, 0, 30))).toBe(
      '2024-03-05',
    )
    expect(EntitySchemaService.convertToString('datetime', 'nonsense')).toBe('')
  })
})

describe('EntitySchemaService.parseToFieldType (int64)', () => {
  it('keeps int64 values as string, so they can be serialized', () => {
    const v = EntitySchemaService.parseToFieldType('Int64', '9223372036854775807')
    expect(v).toBe('9223372036854775807')
    expect(EntitySchemaService.parseToFieldType('long', -5)).toBe('-5')
    expect(() => JSON.stringify({ v })).not.toThrow()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(EntitySchemaService.parseToFieldType('long', 'abc')).toBeNull()
  })

  it('createNewEntity with an int64 default value is serializable', () => {
    const schema = {
      name: 'X',
      primaryKeyIndexName: 'PK',
      fields: [
        { name: 'Id', type: 'int32' },
        { name: 'Big', type: 'int64', defaultValue: '42' },
      ],
      indices: [{ name: 'PK', memberFieldNames: ['Id'] }],
    } as unknown as EntitySchema
    expect(JSON.stringify(EntitySchemaService.createNewEntity(schema))).toContain('"Big":"42"')
  })
})

describe('EntitySchemaService.getErrors', () => {
  it('reports an empty required number', () => {
    for (const t of ['int32', 'Int64', 'double', 'Single', 'decimal']) {
      expect(EntitySchemaService.getErrors('', true, t)).toBe('Field is required')
      expect(EntitySchemaService.getErrors(null, true, t)).toBe('Field is required')
      expect(EntitySchemaService.getErrors('', false, t)).toBeNull()
    }
  })

  it('accepts 0 for a required number', () => {
    expect(EntitySchemaService.getErrors(0, true, 'int32')).toBeNull()
    expect(EntitySchemaService.getErrors('0', true, 'double')).toBeNull()
  })

  it('checks ranges case-insensitive and also for required fields', () => {
    expect(EntitySchemaService.getErrors(40000, false, 'Int16')).toContain('32,767')
    expect(EntitySchemaService.getErrors(40000, true, 'int16')).toContain('32,767')
    expect(EntitySchemaService.getErrors('3000000000', false, 'Int32')).toContain('2,147,483,647')
    expect(EntitySchemaService.getErrors('9223372036854775808', false, 'Int64')).toContain(
      '9,223,372,036,854,775,807',
    )
    expect(EntitySchemaService.getErrors('1.5', false, 'Int32')).toBe('Value must be an integer')
    expect(EntitySchemaService.getErrors('1.5', true, 'double')).toBeNull()
  })

  it('does not log', () => {
    const log = vi.spyOn(console, 'log')
    EntitySchemaService.getErrors(undefined, true, 'int32')
    expect(log).not.toHaveBeenCalled()
  })
})

describe('EntitySchemaService.clone (copy label)', () => {
  it('numbers the copies', () => {
    expect(EntitySchemaService.getCopyLabel('Alpha')).toBe('Alpha - copy')
    expect(EntitySchemaService.getCopyLabel('Alpha - copy')).toBe('Alpha - copy (2)')
    expect(EntitySchemaService.getCopyLabel('Alpha - copy (2)')).toBe('Alpha - copy (3)')
    expect(EntitySchemaService.getCopyLabel('A long name - copy (9)')).toBe(
      'A long name - copy (10)',
    )
  })

  it('handles a null label', () => {
    const schema = {
      name: 'X',
      primaryKeyIndexName: 'PK',
      fields: [
        { name: 'Id', type: 'int32' },
        { name: 'Name', type: 'string', identityLabel: true },
      ],
      indices: [{ name: 'PK', memberFieldNames: ['Id'] }],
    } as unknown as EntitySchema
    expect(EntitySchemaService.clone({ id: 3, name: null }, schema)).toEqual({ id: 0, name: null })
    expect(EntitySchemaService.clone({ id: 3, name: 'Alpha' }, schema)).toEqual({
      id: 0,
      name: 'Alpha - copy',
    })
  })
})

describe('unguarded JSON.parse (C-21)', () => {
  const field = { name: 'State', type: 'string', knownValueRangeName: 'States' } as FieldSchema

  it('getKnownValues accepts plain string values', () => {
    const root = {
      knownValueRanges: [
        {
          name: 'States',
          knownValues: [
            { valueSerialized: '"open"', label: 'Open' },
            { valueSerialized: 'closed', label: 'Closed' },
          ],
        },
      ],
    } as unknown as SchemaRoot
    expect(EntitySchemaService.getKnownValues(field, root)).toEqual([
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
    ])
  })

  it('getKnownValues tolerates a schema root without knownValueRanges', () => {
    expect(EntitySchemaService.getKnownValues(field, {} as SchemaRoot)).toBeUndefined()
  })

  it('LocalWidgetHost ignores corrupt persisted state', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem('UShell_CommonComponents_u1', '{broken')
    const host = new LocalWidgetHost({} as any)
    expect(host.getUsecaseState('u1')).toBeNull()
    localStorage.removeItem('UShell_CommonComponents_u1')
  })
})
