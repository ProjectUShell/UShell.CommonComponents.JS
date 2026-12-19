import React from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { IDataSource } from 'ushell-modulebase'
import EntityFormInner, { convertNumberInput } from './EntityFormInner'

describe('convertNumberInput (C-12)', () => {
  it('keeps decimals of float / decimal / double / single fields', () => {
    expect(convertNumberInput('Decimal', '12.5')).toBe(12.5)
    expect(convertNumberInput('Double', '0.25')).toBe(0.25)
    expect(convertNumberInput('Single', 3.75)).toBe(3.75)
    expect(convertNumberInput('Float', '-1.5')).toBe(-1.5)
  })

  it('never returns NaN: empty and invalid input is null', () => {
    expect(convertNumberInput('Int32', '')).toBeNull()
    expect(convertNumberInput('Decimal', null)).toBeNull()
    expect(convertNumberInput('Decimal', undefined)).toBeNull()
    expect(convertNumberInput('Int32', 'abc')).toBeNull()
    expect(convertNumberInput('Int32', Number.NaN)).toBeNull()
  })

  it('keeps Int64 values beyond the safe integer range as string', () => {
    expect(convertNumberInput('Int64', '9007199254740993')).toBe('9007199254740993')
    expect(convertNumberInput('Int64', '42')).toBe(42)
    expect(convertNumberInput('Int32', '42')).toBe(42)
  })
})

describe('EntityFormInner number fields (C-12)', () => {
  it('passes 12.5 (not 12) to the entity', () => {
    const dataSource = {
      dataSourceUid: 'Item',
      entitySchema: {
        name: 'Item',
        primaryKeyIndexName: 'PK',
        indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
        fields: [
          { name: 'Id', type: 'Int32', required: true, dbGeneratedIdentity: true },
          { name: 'Price', type: 'Decimal', required: false, setabilityFlags: 7 },
        ],
      },
    } as unknown as IDataSource
    const entity: any = { Id: 1, Price: 10 }
    let changed: any = null
    render(
      <EntityFormInner
        dataSource={dataSource}
        entity={entity}
        dirty={true}
        onChange={(e) => (changed = { ...e })}
        uow={{}}
        persistUow={() => {}}
      />,
    )
    const input = screen.getByDisplayValue('10') as HTMLInputElement
    fireEvent.change(input, { target: { value: '12.5' } })
    expect(changed.Price).toBe(12.5)
    fireEvent.change(input, { target: { value: '' } })
    expect(changed.Price).toBeNull()
  })
})
