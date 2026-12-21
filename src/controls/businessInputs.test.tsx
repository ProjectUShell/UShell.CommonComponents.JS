import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import {
  addMonths,
  currencyDecimals,
  defaultPeriodPresets,
  formatIban,
  formatMinutes,
  formatMoney,
  formatMonth,
  formatPercent,
  formatTaxId,
  formatTime,
  fromPercent,
  parseMinutes,
  parseMonth,
  parseTime,
  toPercent,
  validateIban,
  validatePeriod,
  validateTaxId,
} from './businessValues'
import CurrencyInput from './CurrencyInput'
import DurationInput from './DurationInput'
import FormField from './FormField'
import IbanInput from './IbanInput'
import MonthInput from './MonthInput'
import PercentInput from './PercentInput'
import PeriodInput from './PeriodInput'
import TaxIdInput from './TaxIdInput'
import TimeInput from './TimeInput'

const spaces = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ')

describe('business values', () => {
  it('IBAN: country, length, check digits', () => {
    const valid = [
      'DE89370400440532013000',
      'de89 3704 0044 0532 0130 00',
      'GB29NWBK60161331926819',
      'FR1420041010050500013M02606',
      'NO9386011117947',
      'CH9300762011623852957',
      '',
    ]
    valid.forEach((v) => expect([v, validateIban(v)]).toEqual([v, null]))
    expect(validateIban('DE88370400440532013000')).toMatch(/typing errors/)
    // two digits swapped
    expect(validateIban('DE89370400440532013003')).toMatch(/typing errors/)
    expect(validateIban('DE8937040044053201300')).toBe('An IBAN of DE has 22 characters (now 21)')
    expect(validateIban('US89370400440532013000')).toMatch(/country code US/)
    expect(validateIban('37040044')).toMatch(/starts with a country code/)
    expect(formatIban('DE89370400440532013000')).toBe('DE89 3704 0044 0532 0130 00')
  })

  it('tax ID: structure and check digit; VAT ID: country and format', () => {
    ;['86095742719', '47 036 892 816', '65929970489'].forEach((v) =>
      expect([v, validateTaxId(v)]).toEqual([v, null]),
    )
    expect(validateTaxId('86095742718')).toMatch(/typing errors/)
    expect(validateTaxId('12345678901')).toMatch(/typing errors/)
    expect(validateTaxId('8609574271')).toBe('A tax ID has 11 digits (now 10)')
    expect(validateTaxId('8609574271A')).toMatch(/digits only/)
    expect(formatTaxId('86095742719')).toBe('86 095 742 719')
    ;['DE123456789', 'ATU12345678', 'NL123456789B01', 'EL123456789'].forEach((v) =>
      expect([v, validateTaxId(v, 'vatId')]).toEqual([v, null]),
    )
    expect(validateTaxId('DE12345', 'vatId')).toMatch(/format of a VAT ID of DE/)
    expect(validateTaxId('GR123456789', 'vatId')).toMatch(/EL/)
    expect(validateTaxId('US123', 'vatId')).toMatch(/US is not/)
    expect(validateTaxId('123456789', 'vatId')).toMatch(/starts with the country/)
    expect(formatTaxId('DE123456789', 'vatId')).toBe('DE 123456789')
  })

  it('months', () => {
    const y = new Date().getFullYear()
    const cases: { [text: string]: string | null } = {
      '12/2026': '2026-12',
      '3.26': '2026-03',
      '122026': '2026-12',
      '2026-12': '2026-12',
      '2026-12-01T00:00:00': '2026-12',
      'Dez. 2026': '2026-12',
      'März 26': '2026-03',
      'mar 2026': '2026-03',
      December: `${y}-12`,
      '7': `${y}-07`,
      '13/2026': null,
      hello: null,
      ju: null,
    }
    Object.keys(cases).forEach((t) => expect([t, parseMonth(t, 'de')]).toEqual([t, cases[t]]))
    expect(formatMonth('2026-12', 'de')).toBe('Dezember 2026')
    expect([addMonths('2026-12', 1), addMonths('2026-01', -1), addMonths('2026-05', -17)]).toEqual([
      '2027-01',
      '2025-12',
      '2024-12',
    ])
  })

  it('times and durations', () => {
    const times: { [text: string]: string | null } = {
      '830': '08:30',
      '1745': '17:45',
      '8': '08:00',
      '8.30': '08:30',
      '08:30:15': '08:30',
      '8:30 pm': '20:30',
      '12 am': '00:00',
      '8 Uhr': '08:00',
      '24:00': null,
      '8:75': null,
      '99': null,
      abc: null,
    }
    Object.keys(times).forEach((t) => expect([t, parseTime(t)]).toEqual([t, times[t]]))
    expect(formatTime('08:30', 'de')).toBe('08:30')
    expect(spaces(formatTime('20:30', 'en-US'))).toBe('8:30 PM')
    const durations: { [text: string]: number | null } = {
      '7:30': 450,
      '7,5': 450,
      '7.5': 450,
      '450m': 450,
      '450 min': 450,
      '7h 30m': 450,
      '7h': 420,
      '8': 480,
      ':45': 45,
      '38:30': 2310,
      '-1:15': -75,
      '': null,
      '7:75': NaN,
      abc: NaN,
    }
    Object.keys(durations).forEach((t) => expect([t, parseMinutes(t)]).toEqual([t, durations[t]]))
    expect([2310, -75, 0, null, NaN].map(formatMinutes)).toEqual(['38:30', '-1:15', '0:00', '', ''])
  })

  it('amounts and percent', () => {
    expect(['EUR', 'JPY', 'KWD', '??', null].map(currencyDecimals)).toEqual([2, 0, 3, 2, 2])
    expect(spaces(formatMoney(1250.5, 'EUR', 'de'))).toBe('1.250,50 €')
    expect(formatMoney(1250.5, null, 'de')).toBe('1.250,50')
    expect(formatMoney(1, 'no code', 'de')).toBe('1,00 no code')
    expect([toPercent(0.07, 'fraction'), fromPercent(7, 'fraction'), toPercent(19)]).toEqual([
      7, 0.07, 19,
    ])
    expect(spaces(formatPercent(7.5, { locale: 'de' }))).toBe('7,5 %')
    expect(spaces(formatPercent(0.075, { locale: 'de', storedAs: 'fraction' }))).toBe('7,5 %')
  })

  it('periods', () => {
    const p = (from: string | null, to: string | null) => ({ from, to })
    expect(validatePeriod(p('2026-01-01', '2026-01-01'))).toBeNull()
    expect(validatePeriod(p('2026-01-02', '2026-01-01'))).toBe('The end is before the start')
    expect(validatePeriod(p('2026-01-01', null))).toBeNull()
    expect(validatePeriod(p('2026-01-01', null), { openEnd: false })).toBe('Enter the end')
    expect(validatePeriod(p(null, '2026-01-01'))).toBe('Enter the start')
    expect(validatePeriod(p(null, null), { openEnd: false })).toBeNull()
    const presets = Object.fromEntries(
      defaultPeriodPresets(new Date(2026, 1, 15)).map((x) => [x.label, x.period]),
    )
    expect(presets['This month']).toEqual(p('2026-02-01', '2026-02-28'))
    expect(presets['Last quarter']).toEqual(p('2025-10-01', '2025-12-31'))
    expect(presets['Last year']).toEqual(p('2025-01-01', '2025-12-31'))
  })
})

const box = (name?: string) => screen.getByRole('textbox', name ? { name } : undefined)
const type = (el: HTMLElement, value: string) => {
  fireEvent.focus(el)
  fireEvent.change(el, { target: { value } })
}
const leave = (el: HTMLElement) => fireEvent.blur(el)

/** controlled input in a FormField, like in a form */
function Field(props: { control: any; start?: any; onValue?: (v: any) => void; [p: string]: any }) {
  const { control: Control, start = null, onValue, error, ...rest } = props
  const [value, setValue] = useState(start)
  return (
    <FormField label='Field' error={error}>
      <Control
        {...rest}
        value={value}
        onChange={(v: any) => {
          setValue(v)
          onValue?.(v)
        }}
      />
      <button onClick={() => setValue(start)}>reset</button>
    </FormField>
  )
}

describe('business inputs', () => {
  it('IBAN: groups, compact value, error in the FormField only after leaving', () => {
    const onValue = vi.fn()
    render(<Field control={IbanInput} onValue={onValue} />)
    type(box('Field'), 'de89 3704 0044 0532 0130 01')
    expect(onValue).toHaveBeenLastCalledWith('DE89370400440532013001')
    expect(screen.queryByText(/typing errors/)).toBeNull()
    leave(box())
    expect(box()).toHaveValue('DE89 3704 0044 0532 0130 01')
    expect(box()).toHaveAttribute('aria-invalid', 'true')
    expect(box()).toHaveAccessibleDescription(/typing errors/)
    // the error disappears as soon as the value is correct
    type(box(), 'DE89370400440532013000')
    expect(screen.queryByText(/typing errors/)).toBeNull()
    expect(box()).not.toHaveAttribute('aria-invalid')
  })

  it('validation warn and off; an own error of the FormField wins', () => {
    const { rerender } = render(<Field control={IbanInput} start='DE00' validation='warn' />)
    expect(box()).toHaveAccessibleDescription(/has 22 characters/)
    expect(box()).not.toHaveAttribute('aria-invalid')
    rerender(<Field control={IbanInput} start='DE00' validation='off' />)
    expect(screen.queryByText(/22 characters/)).toBeNull()
    rerender(<Field control={IbanInput} start='DE00' error='Own text' />)
    expect(screen.getByText('Own text')).toBeInTheDocument()
    expect(screen.queryByText(/22 characters/)).toBeNull()
  })

  it('a text that cannot be read stays visible and is reported', () => {
    const onValue = vi.fn()
    render(<Field control={DurationInput} start={450} onValue={onValue} />)
    expect(box()).toHaveValue('7:30')
    type(box(), 'abc')
    leave(box())
    expect(onValue).toHaveBeenLastCalledWith(NaN)
    expect(box()).toHaveValue('abc')
    expect(screen.getByText(/Enter a duration/)).toBeInTheDocument()
    fireEvent.focus(box())
    expect(box()).toHaveValue('abc')
    leave(box())
    fireEvent.click(screen.getByText('reset'))
    expect(box()).toHaveValue('7:30')
    expect(screen.queryByText(/Enter a duration/)).toBeNull()
  })

  it('duration and time: typing, arrows, limits', () => {
    const onValue = vi.fn()
    const { unmount } = render(
      <Field control={DurationInput} start={null} max={600} onValue={onValue} />,
    )
    type(box(), '7,5')
    expect(onValue).toHaveBeenLastCalledWith(450)
    fireEvent.keyDown(box(), { key: 'ArrowUp' })
    expect(box()).toHaveValue('7:45')
    type(box(), '11')
    leave(box())
    expect(screen.getByText('Enter at most 10:00')).toBeInTheDocument()
    unmount()
    render(<Field control={TimeInput} start='08:30:00' locale='de' min='06:00' onValue={onValue} />)
    expect(box()).toHaveValue('08:30')
    type(box(), '1745')
    expect(onValue).toHaveBeenLastCalledWith('17:45')
    leave(box())
    expect(box()).toHaveValue('17:45')
    type(box(), '5')
    leave(box())
    expect(screen.getByText('Enter at least 06:00')).toBeInTheDocument()
    type(box(), 'soon')
    leave(box())
    expect(box()).toHaveValue('soon')
  })

  it('month: typing, buttons, limits', () => {
    const onValue = vi.fn()
    render(
      <Field control={MonthInput} start='2026-11' locale='de' max='2026-12' onValue={onValue} />,
    )
    expect(box()).toHaveValue('November 2026')
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }))
    expect(onValue).toHaveBeenLastCalledWith('2026-12')
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
    type(box(), '1/27')
    leave(box())
    expect(box()).toHaveValue('Januar 2027')
    expect(screen.getByText('Enter at most Dezember 2026')).toBeInTheDocument()
  })

  it('currency: decimals of the currency, selection, rounding', () => {
    const onValue = vi.fn()
    const Money = () => {
      const [currency, setCurrency] = useState('EUR')
      return (
        <Field
          control={CurrencyInput}
          start={1250.5}
          locale='de'
          currency={currency}
          currencies={['EUR', 'JPY']}
          onCurrencyChange={setCurrency}
          onValue={onValue}
        />
      )
    }
    render(<Money />)
    expect(box()).toHaveValue('1.250,50')
    type(box(), '10,555')
    leave(box())
    expect(onValue.mock.lastCall![0]).toBeCloseTo(10.56, 1)
    type(box(), '10,6')
    fireEvent.change(screen.getByRole('combobox', { name: 'Currency' }), {
      target: { value: 'JPY' },
    })
    expect(onValue).toHaveBeenLastCalledWith(11)
    leave(box())
    expect(box()).toHaveValue('11')
  })

  it('percent: typed in percent, stored as fraction', () => {
    const onValue = vi.fn()
    render(
      <Field
        control={PercentInput}
        start={0.07}
        storedAs='fraction'
        max={1}
        locale='de'
        onValue={onValue}
      />,
    )
    expect(box()).toHaveValue('7')
    type(box(), '19 %')
    expect(onValue).toHaveBeenLastCalledWith(0.19)
    fireEvent.keyDown(box(), { key: 'ArrowUp' })
    expect(onValue).toHaveBeenLastCalledWith(0.2)
    type(box(), '120')
    leave(box())
    expect(screen.getByText('Enter at most 100 %')).toBeInTheDocument()
  })

  it('period: both days, order, quick selection', () => {
    const onValue = vi.fn()
    render(
      <Field control={PeriodInput} start={{ from: '2026-05-01', to: null }} onValue={onValue} />,
    )
    const to = screen.getByLabelText('To')
    fireEvent.change(to, { target: { value: '2026-04-30' } })
    expect(screen.queryByText(/before the start/)).toBeNull()
    leave(to)
    expect(screen.getByText('The end is before the start')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Quick selection' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'This year' }))
    const y = new Date().getFullYear()
    expect(onValue).toHaveBeenLastCalledWith({ from: `${y}-01-01`, to: `${y}-12-31` })
    expect(screen.queryByText(/before the start/)).toBeNull()
  })

  it('uncontrolled, read only and disabled', () => {
    const onChange = vi.fn()
    render(<TaxIdInput defaultValue='DE123456789' kind='vatId' onChange={onChange} />)
    expect(box()).toHaveValue('DE 123456789')
    type(box(), 'DE 99')
    leave(box())
    expect(box()).toHaveValue('DE 99')
    expect(onChange).toHaveBeenLastCalledWith('DE99')
    render(<IbanInput aria-label='ro' value='DE00' readOnly />)
    // old wrong data that cannot be changed is not the error of the user
    expect(box('ro')).not.toHaveAttribute('aria-invalid')
    render(<MonthInput aria-label='dis' value='2026-01' disabled />)
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
  })
})
