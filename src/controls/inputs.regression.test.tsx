import React from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import TextInput from './TextInput'
import DateInput from './DateInput'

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
