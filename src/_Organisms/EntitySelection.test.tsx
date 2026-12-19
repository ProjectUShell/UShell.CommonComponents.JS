import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

// the table is not part of this test: it reports the selection via onSelectedRecordsChange
vi.mock('../components/guifad/_Organisms/EntityTable', () => ({
  default: (props: any) => (
    <button onClick={() => props.onSelectedRecordsChange([{ id: 1 }])}>select row</button>
  ),
}))

import EntitySelection from './EntitySelection'

describe('EntitySelection (C-69)', () => {
  it('only selects when a record is selected', () => {
    const onRecordSelected = vi.fn()
    render(
      <EntitySelection
        dataSource={{ entitySchema: {} } as any}
        onRecordSelected={onRecordSelected}
      />,
    )
    const selectButton = screen.getByText('Select')
    expect(selectButton).toBeDisabled()
    fireEvent.click(selectButton)
    expect(onRecordSelected).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('select row'))
    expect(screen.getByText('Select')).not.toBeDisabled()
    fireEvent.click(screen.getByText('Select'))
    expect(onRecordSelected).toHaveBeenCalledWith({ id: 1 })
  })
})
