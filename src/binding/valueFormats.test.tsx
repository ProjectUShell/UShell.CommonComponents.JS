import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { EntitySchema } from 'fusefx-modeldescription'
import DataSourceForm from './DataSourceForm'
import { columnsFromSchema } from './schemaColumns'
import { fieldsFromSchema, validateFieldValue } from './schemaFields'

const field = (name: string, type: string, extra: any = {}) => ({
  name,
  type,
  maxLength: 0,
  summary: '',
  required: false,
  defaultValue: null,
  dbGeneratedIdentity: false,
  setabilityFlags: 7,
  contentConcern: null,
  identityLabel: false,
  filterable: 0,
  systemInternal: false,
  knownValueRangeName: null,
  ...extra,
})

const contract: EntitySchema = {
  name: 'Contract',
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
  fields: [
    field('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
    field('Iban', 'String'),
    field('Amount', 'Decimal'),
    field('Currency', 'String'),
    field('Rate', 'Decimal'),
    field('WorkTime', 'Int32'),
    field('ValidFrom', 'DateTime', { required: true }),
    field('ValidTo', 'DateTime'),
    field('PayMonth', 'DateTime'),
  ],
} as any

const layout: any = {
  entityName: 'Contract',
  fieldLayouts: [
    { fieldName: 'Iban', displayLabel: 'IBAN', valueFormat: 'iban' },
    {
      fieldName: 'Amount',
      valueFormat: 'currency',
      currencyField: 'Currency',
      currencies: ['EUR', 'CHF'],
    },
    { fieldName: 'Rate', valueFormat: 'percentFraction', numberMax: 1 },
    { fieldName: 'WorkTime', valueFormat: 'duration' },
    {
      fieldName: 'ValidFrom',
      displayLabel: 'Valid',
      valueFormat: 'period',
      periodEndField: 'ValidTo',
      showTimePortion: false,
    },
    { fieldName: 'PayMonth', valueFormat: 'month' },
  ],
}

const record = {
  id: 1,
  iban: 'DE89370400440532013000',
  amount: 100,
  currency: 'EUR',
  rate: 0.19,
  workTime: 450,
  validFrom: '2026-01-01T00:00:00',
  validTo: null,
  payMonth: '2026-03-01T00:00:00',
}

const names = (fields: any[]) => fields.filter((f) => !f.hidden).map((f) => f.name)

describe('value formats of the layout', () => {
  it('combines two fields - not in the mass edit and not when only one can be changed', () => {
    const fields = fieldsFromSchema(contract, { layout })
    expect(names(fields)).not.toContain('ValidTo')
    expect(names(fields)).not.toContain('Currency')
    expect(names(fieldsFromSchema(contract, { layout, combineFields: false }))).toContain('ValidTo')
    const fixedStart: EntitySchema = {
      ...contract,
      fields: contract.fields.map((f) =>
        f.name == 'ValidFrom' ? { ...f, setabilityFlags: 1 } : f,
      ),
    } as any
    expect(names(fieldsFromSchema(fixedStart, { layout }))).toContain('ValidTo')
  })

  it('ignores formats that do not fit to the data type or do not exist', () => {
    const f = (l: any) =>
      fieldsFromSchema(contract, { layout: { ...layout, fieldLayouts: [l] } }).find(
        (x) => x.name == l.fieldName,
      )!.valueFormat
    expect(f({ fieldName: 'Amount', valueFormat: 'iban' })).toBeUndefined()
    expect(f({ fieldName: 'Iban', valueFormat: 'unknown' })).toBeUndefined()
    expect(f({ fieldName: 'Iban', valueFormat: 'iban' })).toBe('iban')
  })

  it('validation: blocks by default, warn lets a wrong IBAN pass', () => {
    const iban = fieldsFromSchema(contract, { layout }).find((x) => x.name == 'Iban')!
    expect(validateFieldValue(iban, 'DE00')).toMatch(/22 characters/)
    expect(validateFieldValue({ ...iban, valueFormatCheck: 'warn' }, 'DE00')).toBeNull()
    const rate = fieldsFromSchema(contract, { layout }).find((x) => x.name == 'Rate')!
    expect(validateFieldValue(rate, 1.2)).toMatch(/^Enter at most 100/)
    expect(validateFieldValue(rate, NaN)).toBe('Enter a number')
  })

  it('tables show the formatted text', () => {
    const cell = (name: string) =>
      String(
        columnsFromSchema(contract, { layout }).find((c) => c.key == name)!.render!(
          (record as any)[name[0].toLowerCase() + name.substring(1)],
          record,
          {} as any,
        ),
      )
    expect(cell('Iban')).toBe('DE89 3704 0044 0532 0130 00')
    expect(cell('Amount')).toMatch(/100[.,]00/)
    expect(cell('Amount')).toMatch(/€|EUR/)
    expect(cell('Rate')).toMatch(/^19\s?%$/)
    expect(cell('WorkTime')).toBe('7:30 h')
    expect(cell('PayMonth')).toMatch(/2026/)
    expect(columnsFromSchema(contract, { layout }).find((c) => c.key == 'ValidTo')).toBeTruthy()
  })

  it('form: a wrong value prevents saving, the combined fields are saved separately', async () => {
    const update = vi.fn(async (e: any) => e)
    const dataSource: any = {
      dataSourceUid: 'x',
      entitySchema: contract,
      entityUpdateMethod: update,
      entityInsertMethod: vi.fn(),
      getRecords: vi.fn(),
    }
    render(<DataSourceForm dataSource={dataSource} record={record} layout={layout} />)
    const iban = await screen.findByRole('textbox', { name: 'IBAN' })
    expect(iban).toHaveValue('DE89 3704 0044 0532 0130 00')
    const change = (el: HTMLElement, value: string) => {
      fireEvent.focus(el)
      fireEvent.change(el, { target: { value } })
      fireEvent.blur(el)
    }
    change(iban, 'DE89 3704')
    // the text appears once, not by the form and the input
    expect(screen.getAllByText(/has 22 characters/)).toHaveLength(1)
    const time = screen.getByRole('textbox', { name: 'Work Time' })
    change(time, 'abc')
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2025-12-31' } })
    fireEvent.blur(screen.getByLabelText('To'))
    expect(screen.getByText('The end is before the start')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(update).not.toHaveBeenCalled()

    change(iban, 'GB29 NWBK 6016 1331 9268 19')
    change(time, '8')
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-31' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Currency' }), {
      target: { value: 'CHF' },
    })
    change(screen.getByRole('textbox', { name: 'Pay Month' }), '4/2026')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0][0]).toMatchObject({
      iban: 'GB29NWBK60161331926819',
      amount: 100,
      currency: 'CHF',
      workTime: 480,
      validFrom: '2026-01-01',
      validTo: '2026-12-31',
      payMonth: '2026-04-01',
    })
  })
})
