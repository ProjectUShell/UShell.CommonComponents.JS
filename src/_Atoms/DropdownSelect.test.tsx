import React from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import DropdownSelect from './DropdownSelect'

const options = [
  { label: 'Germany', value: 1 },
  { label: 'Austria', value: 2 },
]

describe('DropdownSelect', () => {
  it('shows the label of the initial option', () => {
    render(<DropdownSelect options={options} initialOption={options[1]} />)
    expect(screen.getByDisplayValue('Austria')).toBeInTheDocument()
  })

  it('takes over an initial option that arrives later (lookup loaded asynchronously, F-08)', () => {
    const { rerender } = render(<DropdownSelect options={options} initialOption={null} />)
    expect(screen.queryByDisplayValue('Austria')).not.toBeInTheDocument()

    rerender(<DropdownSelect options={options} initialOption={options[1]} />)
    expect(screen.getByDisplayValue('Austria')).toBeInTheDocument()
  })
})
