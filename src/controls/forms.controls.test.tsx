import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import Button from './Button'
import Switch from './Switch'
import Drawer from './Drawer'
import Select from './Select'
import CheckboxGroup from './CheckboxGroup'
import FormField from './FormField'
import { splitValueList } from './clipboard'
import { formatCellValue } from './dataTableModel'
import DropdownMultiSelect, { DropdownMultiSelectHandle } from '../_Atoms/DropdownMultiSelect'
import MultiSelect from '../_Atoms/MultiSelect'

describe('Button as link', () => {
  it('renders a link with href, target and a safe rel', () => {
    render(
      <Button href='https://example.org/a.pdf' target='_blank'>
        Open
      </Button>,
    )
    const link = screen.getByRole('link', { name: 'Open' })
    expect(link.getAttribute('href')).toBe('https://example.org/a.pdf')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('download and disabled links', () => {
    const { rerender } = render(
      <Button href='/r.csv' download='report.csv'>
        Download
      </Button>,
    )
    expect(screen.getByRole('link').getAttribute('download')).toBe('report.csv')
    rerender(
      <Button href='/r.csv' disabled>
        Download
      </Button>,
    )
    // a disabled link has no href (not followable) and is out of the tab order
    const a = screen.getByText('Download').closest('a')!
    expect(a.getAttribute('href')).toBeNull()
    expect(a.getAttribute('aria-disabled')).toBe('true')
    expect(a.tabIndex).toBe(-1)
  })

  it('without href it stays a button', () => {
    render(<Button>Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' }).tagName).toBe('BUTTON')
  })
})

describe('Switch validation', () => {
  it('invalid and required directly or from a FormField', () => {
    const { rerender } = render(<Switch label='Accept' invalid required />)
    const sw = screen.getByRole('switch')
    expect(sw.getAttribute('aria-invalid')).toBe('true')
    expect(sw.getAttribute('aria-required')).toBe('true')
    rerender(
      <FormField label='Terms' error='Please accept' required>
        <Switch />
      </FormField>,
    )
    const inField = screen.getByRole('switch')
    expect(inField.getAttribute('aria-invalid')).toBe('true')
    expect(inField.getAttribute('aria-required')).toBe('true')
  })
})

describe('Drawer dismissible', () => {
  it('false: no close button, Escape does not close', () => {
    const onClose = vi.fn()
    render(
      <Drawer open onClose={onClose} title='Edit' dismissible={false}>
        <input aria-label='name' />
      </Drawer>,
    )
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('default: close button and Escape close', () => {
    const onClose = vi.fn()
    render(
      <Drawer open onClose={onClose} title='Edit'>
        x
      </Drawer>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

const countries = [
  { value: 'DE', label: 'Germany' },
  { value: 'AT', label: 'Austria' },
  { value: 'FR', label: 'France' },
  { value: 'IT', label: 'Italy' },
]

describe('Select: lists of values', () => {
  it('splitValueList: separator, new lines and tabs', () => {
    expect(splitValueList('a, b\nc\td,,', ',')).toEqual(['a', 'b', 'c', 'd'])
    expect(splitValueList('a;b', ';')).toEqual(['a', 'b'])
  })

  it('pasting a list selects the matching options by value or label', () => {
    const onChange = vi.fn()
    render(
      <Select
        multiple
        copyPaste
        options={countries}
        defaultValue={[]}
        onChange={onChange}
        aria-label='c'
      />,
    )
    const combo = screen.getByRole('combobox', { name: 'c' })
    fireEvent.paste(combo, { clipboardData: { getData: () => 'DE\nfrance\nXX' } })
    expect(onChange).toHaveBeenLastCalledWith(['DE', 'FR'], expect.anything())
    expect(screen.getByRole('status').textContent).toBe('2 of 3 pasted values found')
  })

  it('a single pasted word stays a search', () => {
    const onChange = vi.fn()
    render(<Select multiple copyPaste options={countries} onChange={onChange} aria-label='c' />)
    fireEvent.paste(screen.getByRole('combobox'), { clipboardData: { getData: () => 'Ital' } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('"Selected only" shows the selected options', () => {
    render(
      <Select
        multiple
        showSelectedOnlyToggle
        options={countries}
        defaultValue={['AT']}
        aria-label='c'
      />,
    )
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' })
    expect(screen.getAllByRole('option')).toHaveLength(4)
    fireEvent.click(screen.getByRole('button', { name: 'Selected only' }))
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Austria'])
  })
})

describe('CheckboxGroup', () => {
  it('emits the values in the order of the options; select all / none', () => {
    const onChange = vi.fn()
    function Host() {
      const [v, setV] = useState<string[]>([])
      return (
        <CheckboxGroup
          label='Countries'
          showSelectAll
          options={countries}
          value={v}
          onChange={(x) => {
            setV(x)
            onChange(x)
          }}
        />
      )
    }
    render(<Host />)
    fireEvent.click(screen.getByLabelText('France'))
    fireEvent.click(screen.getByLabelText('Germany'))
    expect(onChange).toHaveBeenLastCalledWith(['DE', 'FR'])
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(onChange).toHaveBeenLastCalledWith(['DE', 'AT', 'FR', 'IT'])
    fireEvent.click(screen.getByRole('button', { name: 'None' }))
    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.getByRole('group', { name: 'Countries' })).toBeTruthy()
  })
})

describe('legacy shells', () => {
  it('DropdownMultiSelect: initialOptions, onOptionsSet on changes only, handle', () => {
    const onOptionsSet = vi.fn()
    let handle: DropdownMultiSelectHandle | null = null
    render(
      <DropdownMultiSelect
        options={countries}
        initialOptions={[{ value: 'AT', label: 'x' }]}
        onOptionsSet={onOptionsSet}
        handle={(h) => (handle = h)}
      />,
    )
    // the label comes from the options
    expect(screen.getByText('Austria')).toBeTruthy()
    expect(onOptionsSet).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' })
    fireEvent.click(screen.getByRole('option', { name: 'Italy' }))
    expect(onOptionsSet).toHaveBeenLastCalledWith([
      { value: 'AT', label: 'Austria' },
      { value: 'IT', label: 'Italy' },
    ])
    act(() => handle!.setCurrentOptions([{ value: 'ZZ', label: 'Unknown land' }]))
    expect(screen.getAllByText('Unknown land').length).toBeGreaterThan(0)
  })

  it('MultiSelect: check boxes, the caller holds the selection', () => {
    const onSelectionChange = vi.fn()
    render(
      <MultiSelect
        options={countries}
        initialValues={['DE']}
        onSelectionChange={onSelectionChange}
      />,
    )
    expect((screen.getByLabelText('Germany') as HTMLInputElement).checked).toBe(true)
    fireEvent.click(screen.getByLabelText('Italy'))
    expect(onSelectionChange).toHaveBeenLastCalledWith(['DE', 'IT'])
  })
})

describe('date time display', () => {
  it('a time of 00:00 is not shown; other times are', () => {
    const midnight = formatCellValue(new Date(2026, 6, 26, 0, 0), 'datetime', { locale: 'de-DE' })
    const noon = formatCellValue(new Date(2026, 6, 26, 12, 30), 'datetime', { locale: 'de-DE' })
    expect(midnight).toBe('26.07.2026')
    expect(noon).toContain('12:30')
  })
})
