import React from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import InputField from './InputField'

describe('InputField with unit (F-13)', () => {
  it('shows the value of a decimal field with a unit', () => {
    render(
      <InputField
        label='Salary'
        inputType='decimal'
        unit='EUR'
        numberDecimals={2}
        initialValue={4250.5}
        onValueChange={() => {}}
      />,
    )
    const input = screen.getByLabelText('Salary') as HTMLInputElement
    expect(input.value).toBe('4250.5')
    expect(input.step).toBe('0.01')
  })

  it('keeps typed values and passes them on', () => {
    let last: any
    render(
      <InputField
        label='Salary'
        inputType='decimal'
        unit='EUR'
        initialValue={null}
        onValueChange={(v) => (last = v)}
      />,
    )
    const input = screen.getByLabelText('Salary') as HTMLInputElement
    expect(input.step).toBe('any')
    fireEvent.change(input, { target: { value: '12.75' } })
    expect(input.value).toBe('12.75')
    expect(last).toBe('12.75')
  })
})
