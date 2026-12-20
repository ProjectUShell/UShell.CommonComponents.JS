import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import Button from './Button'
import TextInput from './TextInput'
import NumberInput, { formatLocaleNumber, parseLocaleNumber } from './NumberInput'
import Checkbox from './Checkbox'
import Switch from './Switch'
import RadioGroup from './RadioGroup'
import Select from './Select'
import FormField from './FormField'
import Tooltip from './Tooltip'
import MenuButton from './MenuButton'
import SplitButton from './SplitButton'
import DateInput from './DateInput'

describe('Button', () => {
  it('is type=button by default and fires onClick', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    const b = screen.getByRole('button', { name: 'Save' })
    expect(b).toHaveAttribute('type', 'button')
    fireEvent.click(b)
    expect(onClick).toHaveBeenCalledTimes(1)
  })
  it('is disabled and busy while loading', () => {
    render(<Button loading>Save</Button>)
    const b = screen.getByRole('button', { name: /Save/ })
    expect(b).toBeDisabled()
    expect(b).toHaveAttribute('aria-busy', 'true')
  })
})

describe('FormField', () => {
  it('connects label, description and error with the control', () => {
    render(
      <FormField label='IBAN' description='Without spaces' error='Invalid IBAN' required>
        <TextInput value='' onChange={() => {}} />
      </FormField>,
    )
    const input = screen.getByLabelText(/IBAN/)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toBeRequired()
    const describedBy: string = input.getAttribute('aria-describedby') ?? ''
    expect(describedBy.split(' ').map((id) => document.getElementById(id)?.textContent)).toEqual([
      'Without spaces',
      'Invalid IBAN',
    ])
  })
})

describe('TextInput', () => {
  it('reports the text and can be cleared', () => {
    const Host = () => {
      const [v, setV] = useState('abc')
      return <TextInput aria-label='name' value={v} onChange={setV} clearable />
    }
    render(<Host />)
    const input = screen.getByLabelText('name')
    fireEvent.change(input, { target: { value: 'abcd' } })
    expect(input).toHaveValue('abcd')
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(input).toHaveValue('')
  })
})

describe('NumberInput', () => {
  it('parses numbers as typed in the locale', () => {
    expect(parseLocaleNumber('1.234,5', 'de-DE')).toBe(1234.5)
    expect(parseLocaleNumber('1,5', 'de-DE')).toBe(1.5)
    expect(parseLocaleNumber('1.5', 'de-DE')).toBe(1.5)
    expect(parseLocaleNumber('1.234', 'de-DE')).toBe(1234)
    expect(parseLocaleNumber('1,234.5', 'en-US')).toBe(1234.5)
    expect(parseLocaleNumber('', 'en-US')).toBeNull()
    expect(Number.isNaN(parseLocaleNumber('12a', 'en-US'))).toBe(true)
  })
  it('formats with fixed decimals', () => {
    expect(formatLocaleNumber(1234.5, { locale: 'de-DE', decimals: 2 })).toBe('1.234,50')
    expect(formatLocaleNumber(null)).toBe('')
  })
  it('shows the formatted value, steps with the arrow keys and respects max', () => {
    const onChange = vi.fn()
    render(
      <NumberInput
        aria-label='amount'
        defaultValue={9}
        max={10}
        locale='en-US'
        onChange={onChange}
      />,
    )
    const input = screen.getByLabelText('amount')
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(onChange).toHaveBeenLastCalledWith(10)
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(onChange).toHaveBeenLastCalledWith(10)
  })
  it('commits null when emptied', () => {
    const onChange = vi.fn()
    render(<NumberInput aria-label='amount' value={5} onChange={onChange} />)
    const input = screen.getByLabelText('amount')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '' } })
    expect(onChange).toHaveBeenLastCalledWith(null)
  })
})

describe('DateInput', () => {
  it('shows ISO strings and Dates as local date and reports null when emptied', () => {
    const onChange = vi.fn()
    render(<DateInput aria-label='date' value='2024-03-05T00:00:00Z' onChange={onChange} />)
    const input = screen.getByLabelText('date')
    expect(input).toHaveValue('2024-03-05')
    fireEvent.change(input, { target: { value: '' } })
    expect(onChange).toHaveBeenLastCalledWith(null)
  })
})

describe('Checkbox, Switch, RadioGroup', () => {
  it('Checkbox toggles via its label and supports indeterminate', () => {
    const onChange = vi.fn()
    const { rerender } = render(<Checkbox label='Active' checked={false} onChange={onChange} />)
    fireEvent.click(screen.getByText('Active'))
    expect(onChange).toHaveBeenCalledWith(true, expect.anything())
    rerender(<Checkbox label='Active' checked={false} indeterminate onChange={onChange} />)
    expect((screen.getByRole('checkbox') as HTMLInputElement).indeterminate).toBe(true)
  })
  it('Switch has role switch and toggles', () => {
    render(<Switch label='Dark mode' />)
    const s = screen.getByRole('switch', { name: 'Dark mode' })
    expect(s).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(s)
    expect(s).toHaveAttribute('aria-checked', 'true')
  })
  it('RadioGroup selects one option', () => {
    const onChange = vi.fn()
    render(
      <RadioGroup
        label='Interval'
        options={[
          { value: 'm', label: 'Monthly' },
          { value: 'y', label: 'Yearly' },
        ]}
        defaultValue='m'
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Interval' })).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Yearly'))
    expect(onChange).toHaveBeenCalledWith('y')
    expect(screen.getByLabelText('Yearly')).toBeChecked()
  })
})

const countries = [
  { value: 'de', label: 'Germany' },
  { value: 'at', label: 'Austria' },
  { value: 'ch', label: 'Switzerland', disabled: true },
  { value: 'fr', label: 'France' },
]

describe('Select', () => {
  it('opens with the keyboard, skips disabled options and selects with Enter', () => {
    const onChange = vi.fn()
    render(<Select aria-label='country' options={countries} onChange={onChange} />)
    const combo = screen.getByRole('combobox', { name: 'country' })
    fireEvent.keyDown(combo, { key: 'ArrowDown' })
    expect(combo).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('option')).toHaveLength(4)
    fireEvent.keyDown(combo, { key: 'ArrowDown' }) // Austria
    fireEvent.keyDown(combo, { key: 'ArrowDown' }) // Switzerland is disabled -> France
    fireEvent.keyDown(combo, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('fr', countries[3])
    expect(combo).toHaveValue('France')
    expect(combo).toHaveAttribute('aria-expanded', 'false')
  })
  it('filters by the search text and closes on Escape', () => {
    render(<Select aria-label='country' options={countries} searchable />)
    const combo = screen.getByRole('combobox', { name: 'country' })
    fireEvent.change(combo, { target: { value: 'fra' } })
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['France'])
    fireEvent.keyDown(combo, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
  it('multiple: toggles values, removes the last with Backspace and selects all', () => {
    const Host = () => {
      const [v, setV] = useState<string[]>(['de'])
      return (
        <>
          <Select
            aria-label='countries'
            multiple
            showSelectAll
            options={countries}
            value={v}
            onChange={setV}
          />
          <output data-testid='v'>{v.join(',')}</output>
        </>
      )
    }
    render(<Host />)
    const combo = screen.getByRole('combobox', { name: 'countries' })
    fireEvent.keyDown(combo, { key: 'ArrowDown' })
    fireEvent.click(screen.getByRole('option', { name: 'Austria' }))
    expect(screen.getByTestId('v')).toHaveTextContent('de,at')
    fireEvent.keyDown(combo, { key: 'Backspace' })
    expect(screen.getByTestId('v')).toHaveTextContent('de')
    fireEvent.click(screen.getByText('Select all'))
    expect(screen.getByTestId('v')).toHaveTextContent('de,at,fr')
  })
  it('compares object values by content', () => {
    render(
      <Select aria-label='obj' options={[{ value: { id: 1 }, label: 'One' }]} value={{ id: 1 }} />,
    )
    expect(screen.getByRole('combobox', { name: 'obj' })).toHaveValue('One')
  })
})

describe('Tooltip', () => {
  it('shows the content on keyboard focus of the trigger', async () => {
    render(
      <Tooltip content='Export as CSV'>
        <button>Export</button>
      </Tooltip>,
    )
    await act(async () => {
      screen.getByRole('button', { name: 'Export' }).focus()
    })
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Export as CSV')
  })
  it('still supports the legacy id-based use', async () => {
    vi.useFakeTimers()
    render(
      <>
        <button id='SaveBtn'>Save</button>
        <Tooltip targetId='SaveBtn'>Saves the record</Tooltip>
      </>,
    )
    fireEvent.mouseOver(screen.getByRole('button', { name: 'Save' }))
    await act(async () => {
      vi.advanceTimersByTime(600)
    })
    expect(screen.getByText('Saves the record')).toBeInTheDocument()
    vi.useRealTimers()
  })
})

describe('MenuButton and SplitButton', () => {
  it('MenuButton opens a menu and runs the item', async () => {
    const onCsv = vi.fn()
    render(
      <MenuButton label='Export' items={[{ label: 'CSV', onClick: onCsv }, { label: 'Excel' }]} />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Export/ }))
    const item = await screen.findByRole('menuitem', { name: 'CSV' })
    fireEvent.click(item)
    expect(onCsv).toHaveBeenCalled()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
  it('SplitButton runs the main action and offers the others', async () => {
    const save = vi.fn()
    const saveClose = vi.fn()
    render(
      <SplitButton
        label='Save'
        onClick={save}
        items={[{ label: 'Save and close', onClick: saveClose }]}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(save).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Save and close' }))
    expect(saveClose).toHaveBeenCalled()
  })
})
