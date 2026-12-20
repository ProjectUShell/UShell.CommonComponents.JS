import React from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import TextInput from './TextInput'
import DateInput, { toDateTimeInputValue } from './DateInput'

describe('input regressions (found while documenting)', () => {
  it('TextInput: the clear button follows the text also without value', () => {
    render(<TextInput clearable aria-label='Name' />)
    const input = screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement
    expect(screen.queryByRole('button')).toBeNull()
    fireEvent.change(input, { target: { value: 'Anna' } })
    const clear = screen.getByRole('button')
    fireEvent.click(clear)
    expect(input.value).toBe('')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('DateInput: Date objects for month and datetime-local in local time', () => {
    const d = new Date(2026, 10, 5, 23, 30) // 5 Nov 2026 23:30 local
    const { container, rerender } = render(<DateInput type='month' value={d} aria-label='M' />)
    expect((container.querySelector('input') as HTMLInputElement).value).toBe('2026-11')
    rerender(<DateInput type='datetime-local' value={d} aria-label='M' />)
    expect((container.querySelector('input') as HTMLInputElement).value).toBe('2026-11-05T23:30')
  })
})

describe('width of control frames', () => {
  it('a width in className replaces the default full width', async () => {
    const { withOwnWidth, hasWidthClassName } = await import('./controlStyles')
    expect(hasWidthClassName('w-56')).toBe(true)
    expect(hasWidthClassName('min-w-0 flex-1')).toBe(true)
    expect(hasWidthClassName('mt-2')).toBe(false)
    expect(withOwnWidth('flex w-full min-w-0', 'w-56')).toBe('flex min-w-0')
    expect(withOwnWidth('flex w-full min-w-0', 'mt-2')).toBe('flex w-full min-w-0')
    const { container } = render(<TextInput aria-label='Search' className='w-56' />)
    const frame = container.firstElementChild as HTMLElement
    expect(frame.className).toContain('w-56')
    expect(frame.className.split(' ')).not.toContain('w-full')
  })
})

describe('DateInput datetime-local values from servers', () => {
  it('accepts .NET strings: 7 fraction digits, seconds, zone', () => {
    expect(toDateTimeInputValue('2026-12-20T21:23:11.1234567')).toBe('2026-12-20T21:23:11')
    expect(toDateTimeInputValue('2026-12-20T21:23:00')).toBe('2026-12-20T21:23')
    expect(toDateTimeInputValue('2026-12-20')).toBe('2026-12-20T00:00')
    expect(toDateTimeInputValue('2026-12-20T21:23:11.12+01:00')).toBe(
      toDateTimeInputValue(new Date('2026-12-20T21:23:11.12+01:00')),
    )
    expect(toDateTimeInputValue('2026-12-20T21:23:11', 'month')).toBe('2026-12')
    expect(toDateTimeInputValue('nonsense')).toBeUndefined()
    expect(toDateTimeInputValue(null)).toBeUndefined()
  })

  it('shows a value with zone in the input (was empty)', () => {
    render(<DateInput aria-label='Last logon' type='datetime-local' value='2026-12-20T21:23:11.1234567Z' />)
    expect((screen.getByLabelText('Last logon') as HTMLInputElement).value).not.toBe('')
  })
})
