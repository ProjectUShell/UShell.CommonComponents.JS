import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Table, { TableColumn, formatCellValue } from './Table'

const columns: TableColumn[] = [
  { label: 'Name', fieldName: 'Name', fieldType: 'String', key: 'Name', sortable: true },
]

function rowOf(text: string): HTMLElement {
  return screen.getByText(text).closest('tr') as HTMLElement
}

function isSelected(text: string): boolean {
  return rowOf(text).getAttribute('aria-selected') == 'true'
}

describe('Table (C-34 / C-47)', () => {
  it('double click enters the displayed (client sorted) record, not records[i]', () => {
    localStorage.clear()
    const onRecordEnter = vi.fn()
    render(
      <Table
        columns={columns}
        records={[
          { Id: 1, Name: 'Bravo' },
          { Id: 2, Name: 'Alpha' },
        ]}
        onRecordEnter={onRecordEnter}
      />,
    )
    // client side sorting (no onSortingParamsChange): Alpha first
    fireEvent.click(screen.getByText('Name'))
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent('Alpha')

    fireEvent.doubleClick(rows[0])
    expect(onRecordEnter).toHaveBeenCalledWith({ Id: 2, Name: 'Alpha' })
  })

  it('keeps the selection on the same record (by id) when the records change', () => {
    localStorage.clear()
    const onSelectedRecordsChange = vi.fn()
    const a = { Id: 1, Name: 'Alpha' }
    const b = { Id: 2, Name: 'Bravo' }
    const c = { Id: 3, Name: 'Charlie' }
    const { rerender } = render(
      <Table
        columns={columns}
        records={[a, b, c]}
        onSelectedRecordsChange={onSelectedRecordsChange}
      />,
    )
    fireEvent.click(rowOf('Bravo'))
    expect(onSelectedRecordsChange).toHaveBeenLastCalledWith([b])
    expect(isSelected('Bravo')).toBe(true)

    // Alpha deleted: index 1 is now Charlie, but Bravo must stay selected
    rerender(
      <Table
        columns={columns}
        records={[{ ...b }, { ...c }]}
        onSelectedRecordsChange={onSelectedRecordsChange}
      />,
    )
    expect(isSelected('Bravo')).toBe(true)
    expect(isSelected('Charlie')).toBe(false)
  })

  it('takes over a changed selectedRecords prop (e.g. cleared after delete)', () => {
    localStorage.clear()
    const records = [
      { Id: 1, Name: 'Alpha' },
      { Id: 2, Name: 'Bravo' },
    ]
    const { rerender } = render(
      <Table columns={columns} records={records} selectedRecords={[records[1]]} />,
    )
    expect(isSelected('Bravo')).toBe(true)
    rerender(<Table columns={columns} records={records} selectedRecords={[]} />)
    expect(isSelected('Bravo')).toBe(false)
  })

  it('tree mode orders parents before children without mutating the records', () => {
    localStorage.clear()
    const records = [
      Object.freeze({ Id: 2, ParentId: 1, Name: 'Child' }),
      Object.freeze({ Id: 1, ParentId: null, Name: 'Root' }),
    ]
    const onRecordEnter = vi.fn()
    render(
      <Table
        columns={columns}
        records={records}
        onRecordEnter={onRecordEnter}
        isParent={(c, p) => c.ParentId == p.Id}
      />,
    )
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent('Root')
    expect(rows[1]).toHaveTextContent('Child')
    expect(Object.keys(records[0])).toEqual(['Id', 'ParentId', 'Name'])

    fireEvent.doubleClick(rows[1])
    expect(onRecordEnter).toHaveBeenCalledWith(records[0])
  })
})

describe('formatCellValue (C-42)', () => {
  it('formats booleans, dates and empty values', () => {
    expect(formatCellValue(true, 'Boolean')).toBe('Yes')
    expect(formatCellValue(false, 'bool')).toBe('No')
    expect(formatCellValue(null, 'Boolean')).toBe('')
    expect(formatCellValue(null, 'DateTime')).toBe('')
    expect(formatCellValue(undefined, 'Date')).toBe('')
    expect(formatCellValue('not a date', 'DateTime')).toBe('not a date')
    // a pure date is a calendar day (no shift by the UTC offset)
    expect(formatCellValue('2024-03-05', 'DateTime')).toBe(
      new Date(2024, 2, 5).toLocaleDateString('de'),
    )
    expect(formatCellValue(12.5, 'Decimal')).toBe(12.5)
  })
})
