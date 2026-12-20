import React, { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import DataTable from './DataTable'
import {
  DataTableColumn,
  arrangeColumns,
  childrenFromFlatList,
  compareValues,
  flattenRows,
  formatCellValue,
  moveColumn,
  nextSorting,
  rootsOfFlatList,
  sortRecords,
} from './dataTableModel'

interface Person {
  id: number
  name: string
  age: number | null
  city?: { name: string }
  active: boolean
  parentId?: number
}

const people: Person[] = [
  { id: 1, name: 'Clara', age: 41, city: { name: 'Berlin' }, active: true },
  { id: 2, name: 'anton', age: 29, city: { name: 'Hamburg' }, active: false },
  { id: 3, name: 'Bert', age: null, city: { name: 'Köln' }, active: true },
  { id: 4, name: 'Dora', age: 35, active: false },
]

const columns: DataTableColumn<Person>[] = [
  { key: 'name', header: 'Name' },
  { key: 'age', header: 'Age', type: 'integer' },
  { key: 'city', field: 'city.name', header: 'City' },
  { key: 'active', header: 'Active', type: 'boolean' },
]

const bodyNames = (): string[] =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('gridcell')[0].textContent ?? '')

describe('dataTableModel', () => {
  it('formats values by type', () => {
    expect(formatCellValue(1234.5, 'decimal', { locale: 'en-US' })).toBe('1,234.50')
    expect(formatCellValue(1234.5, 'integer', { locale: 'de-DE' })).toBe('1.235')
    expect(formatCellValue(9.5, 'currency', { locale: 'de-DE' })).toBe('9,50\u00a0€')
    expect(formatCellValue(0.256, 'percent', { locale: 'en-US' })).toBe('25.6%')
    expect(formatCellValue('2026-03-04T00:00:00', 'date', { locale: 'en-US' })).toBe('Mar 4, 2026')
    expect(formatCellValue(true, 'boolean')).toBe('Yes')
    expect(formatCellValue(null, 'text')).toBe('')
    expect(formatCellValue({ label: 'Germany' })).toBe('Germany')
    expect(formatCellValue('not a number', 'decimal')).toBe('not a number')
  })

  it('compares numbers, dates and texts; empty values last', () => {
    expect(compareValues(2, 10, 'number')).toBeLessThan(0)
    expect(compareValues('item 2', 'item 10')).toBeLessThan(0)
    expect(compareValues('2026-01-02', '2025-12-31', 'date')).toBeGreaterThan(0)
    expect(compareValues(null, 1, 'number')).toBeGreaterThan(0)
    expect(compareValues('a', 'B')).toBeLessThan(0)
  })

  it('sorts by several columns and keeps empty values at the end in both directions', () => {
    const asc = sortRecords(people, [{ key: 'age', descending: false }], columns)
    expect(asc.map((p) => p.name)).toEqual(['anton', 'Dora', 'Clara', 'Bert'])
    const desc = sortRecords(people, [{ key: 'age', descending: true }], columns)
    expect(desc.map((p) => p.name)).toEqual(['Clara', 'Dora', 'anton', 'Bert'])
    const multi = sortRecords(
      people,
      [
        { key: 'active', descending: false },
        { key: 'name', descending: true },
      ],
      columns,
    )
    expect(multi.map((p) => p.name)).toEqual(['Clara', 'Bert', 'Dora', 'anton'])
  })

  it('cycles the sorting of a column and adds columns with Shift', () => {
    let s = nextSorting([], 'name', false)
    expect(s).toEqual([{ key: 'name', descending: false }])
    s = nextSorting(s, 'name', false)
    expect(s).toEqual([{ key: 'name', descending: true }])
    expect(nextSorting(s, 'name', false)).toEqual([])
    s = nextSorting(s, 'age', true)
    expect(s).toEqual([
      { key: 'name', descending: true },
      { key: 'age', descending: false },
    ])
    expect(nextSorting(s, 'age', false)).toEqual([{ key: 'age', descending: true }])
  })

  it('arranges columns: order, pinned first, hidden removed; moves columns', () => {
    const cols: DataTableColumn[] = [
      { key: 'a', header: 'A' },
      { key: 'b', header: 'B' },
      { key: 'c', header: 'C', pinned: true },
    ]
    expect(arrangeColumns(cols, ['b', 'a'], new Set()).map((c) => c.key)).toEqual(['c', 'b', 'a'])
    expect(arrangeColumns(cols, undefined, new Set(['b'])).map((c) => c.key)).toEqual(['c', 'a'])
    expect(moveColumn(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b'])
  })

  it('builds trees from flat lists and flattens the expanded rows', () => {
    const flat: Person[] = [
      { id: 1, name: 'root', age: 1, active: true },
      { id: 2, name: 'child', age: 1, active: true, parentId: 1 },
      { id: 3, name: 'grandchild', age: 1, active: true, parentId: 2 },
    ]
    const getChildren = childrenFromFlatList(
      flat,
      (p) => p.id,
      (p) => p.parentId,
    )
    const roots = rootsOfFlatList(
      flat,
      (p) => p.id,
      (p) => p.parentId,
    )
    expect(roots.map((r) => r.name)).toEqual(['root'])
    const collapsed = flattenRows(roots, (p) => p.id, getChildren, new Set())
    expect(collapsed.map((r) => [r.record.name, r.hasChildren])).toEqual([['root', true]])
    const open = flattenRows(roots, (p) => p.id, getChildren, new Set([1, 2]))
    expect(open.map((r) => [r.record.name, r.depth])).toEqual([
      ['root', 0],
      ['child', 1],
      ['grandchild', 2],
    ])
  })
})

describe('DataTable', () => {
  beforeEach(() => localStorage.clear())

  it('renders headers, paths and formatted values', () => {
    render(<DataTable aria-label='People' records={people} columns={columns} locale='en-US' />)
    const grid = screen.getByRole('grid', { name: 'People' })
    expect(
      within(grid)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Name', 'Age', 'City', 'Active'])
    expect(screen.getByText('Berlin')).toBeInTheDocument()
    expect(screen.getAllByText('Yes')).toHaveLength(2)
  })

  it('sorts on header click (asc, desc, off) and shows aria-sort', () => {
    const onSort = vi.fn()
    render(<DataTable records={people} columns={columns} onSortingChange={onSort} />)
    const header = screen.getByRole('columnheader', { name: /Name/ })
    fireEvent.click(header)
    expect(header).toHaveAttribute('aria-sort', 'ascending')
    expect(bodyNames()).toEqual(['anton', 'Bert', 'Clara', 'Dora'])
    fireEvent.click(header)
    expect(header).toHaveAttribute('aria-sort', 'descending')
    expect(bodyNames()).toEqual(['Dora', 'Clara', 'Bert', 'anton'])
    fireEvent.click(header)
    expect(header).toHaveAttribute('aria-sort', 'none')
    expect(onSort).toHaveBeenLastCalledWith([])
  })

  it('manual sorting only reports the state (server sorting)', () => {
    const onSort = vi.fn()
    render(<DataTable records={people} columns={columns} manualSorting onSortingChange={onSort} />)
    fireEvent.click(screen.getByRole('columnheader', { name: /Name/ }))
    expect(onSort).toHaveBeenCalledWith([{ key: 'name', descending: false }])
    expect(bodyNames()).toEqual(['Clara', 'anton', 'Bert', 'Dora'])
  })

  it('pages on the client and with a total on the server', () => {
    const { unmount } = render(
      <DataTable
        records={people}
        columns={columns}
        defaultPageSize={2}
        pageSizeOptions={[2, 10]}
      />,
    )
    expect(bodyNames()).toEqual(['Clara', 'anton'])
    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    expect(bodyNames()).toEqual(['Bert', 'Dora'])
    unmount()

    const onPaging = vi.fn()
    render(
      <DataTable
        records={people.slice(0, 2)}
        total={40}
        columns={columns}
        paging={{ page: 1, pageSize: 2 }}
        onPagingChange={onPaging}
        pageSizeOptions={[2, 10]}
      />,
    )
    expect(bodyNames()).toEqual(['Clara', 'anton'])
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', '41')
    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    expect(onPaging).toHaveBeenCalledWith({ page: 2, pageSize: 2 })
  })

  it('multiple selection: checkboxes, select all on the page, Ctrl/Shift click', () => {
    const onSel = vi.fn()
    render(
      <DataTable
        records={people}
        columns={columns}
        selectionMode='multiple'
        onSelectionChange={onSel}
      />,
    )
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select row' })[1])
    expect(onSel).toHaveBeenLastCalledWith([2], [people[1]])
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all rows on this page' }))
    expect(onSel.mock.lastCall![0]).toEqual([2, 1, 3, 4])
    const rows = screen.getAllByRole('row').slice(1)
    fireEvent.click(within(rows[0]).getByText('Clara'))
    expect(onSel).toHaveBeenLastCalledWith([1], [people[0]])
    fireEvent.click(within(rows[2]).getByText('Bert'), { shiftKey: true })
    expect(onSel.mock.lastCall![0]).toEqual([1, 2, 3])
    fireEvent.click(within(rows[3]).getByText('Dora'), { ctrlKey: true })
    expect(onSel.mock.lastCall![0]).toEqual([1, 2, 3, 4])
    expect(rows[3]).toHaveAttribute('aria-selected', 'true')
  })

  it('keyboard: arrows move the focus, Space selects, Enter opens', () => {
    const onOpen = vi.fn()
    const onSel = vi.fn()
    render(
      <DataTable
        records={people}
        columns={columns}
        selectionMode='single'
        onSelectionChange={onSel}
        onRowOpen={onOpen}
      />,
    )
    const first = screen.getByRole('gridcell', { name: 'Clara' })
    expect(first).toHaveAttribute('tabindex', '0')
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    const second = screen.getByRole('gridcell', { name: 'anton' })
    expect(second).toHaveFocus()
    expect(second).toHaveAttribute('tabindex', '0')
    expect(first).toHaveAttribute('tabindex', '-1')
    fireEvent.keyDown(second, { key: 'ArrowRight' })
    expect(screen.getByRole('gridcell', { name: '29' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: ' ' })
    expect(onSel).toHaveBeenLastCalledWith([2], [people[1]])
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
    expect(onOpen).toHaveBeenCalledWith(people[1])
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' })
    const ageHeader = screen.getByRole('columnheader', { name: /Age/ })
    expect(ageHeader).toHaveFocus()
    fireEvent.keyDown(ageHeader, { key: 'Enter' })
    expect(ageHeader).toHaveAttribute('aria-sort', 'ascending')
  })

  it('header keys: Alt+arrows resize, Alt+Shift+arrows move the column', () => {
    render(<DataTable records={people} columns={columns} storageKey='test.table' />)
    const age = screen.getByRole('columnheader', { name: /Age/ })
    age.focus()
    fireEvent.keyDown(age, { key: 'ArrowRight', altKey: true })
    const stored = JSON.parse(localStorage.getItem('test.table')!)
    expect(stored.widths.age).toBe(136) // jsdom measures 0 -> 120 + 16
    fireEvent.keyDown(age, { key: 'ArrowLeft', altKey: true, shiftKey: true })
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Age',
      'Name',
      'City',
      'Active',
    ])
    expect(JSON.parse(localStorage.getItem('test.table')!).order[0]).toBe('age')
  })

  it('tree: chevrons and ArrowRight / ArrowLeft expand and collapse', () => {
    const flat: Person[] = [
      { id: 1, name: 'Group', age: 1, active: true },
      { id: 2, name: 'Member', age: 2, active: true, parentId: 1 },
    ]
    render(
      <DataTable
        records={rootsOfFlatList(
          flat,
          (p) => p.id,
          (p) => p.parentId,
        )}
        getChildren={childrenFromFlatList(
          flat,
          (p) => p.id,
          (p) => p.parentId,
        )}
        columns={columns}
      />,
    )
    expect(screen.getByRole('treegrid')).toBeInTheDocument()
    expect(screen.queryByText('Member')).toBeNull()
    const cell = screen.getByRole('gridcell', { name: /Group/ })
    cell.focus()
    fireEvent.keyDown(cell, { key: 'ArrowRight' })
    expect(screen.getByText('Member')).toBeInTheDocument()
    expect(screen.getByText('Member').closest('tr')).toHaveAttribute('aria-level', '2')
    fireEvent.keyDown(cell, { key: 'ArrowLeft' })
    expect(screen.queryByText('Member')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Expand' }))
    expect(screen.getByText('Member')).toBeInTheDocument()
  })

  it('expandable details, row actions and footer', () => {
    const onDelete = vi.fn()
    render(
      <DataTable
        records={people.slice(0, 2)}
        columns={[
          ...columns,
          {
            key: 'sum',
            header: 'Sum',
            value: (p) => p.age,
            type: 'integer',
            footer: (rs) => rs.length,
          },
        ]}
        renderExpanded={(p) => <div>Details of {p.name}</div>}
        isExpandable={(p) => p.id == 1}
        rowActions={(p) => [{ label: 'Delete', danger: true, onClick: () => onDelete(p) }]}
      />,
    )
    expect(screen.getAllByRole('button', { name: 'Expand' })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Expand' }))
    expect(screen.getByText('Details of Clara')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Row actions' })[1])
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }))
    expect(onDelete).toHaveBeenCalledWith(people[1])
    const footer = screen.getAllByRole('row').pop()!
    expect(footer.textContent).toContain('2')
  })

  it('column chooser hides columns and the choice is stored', () => {
    render(<DataTable records={people} columns={columns} columnChooser storageKey='test.chooser' />)
    fireEvent.click(screen.getByRole('button', { name: 'Choose columns' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'City' }))
    expect(screen.queryByRole('columnheader', { name: 'City' })).toBeNull()
    expect(JSON.parse(localStorage.getItem('test.chooser')!).hidden).toEqual(['city'])
  })

  it('filter button in the header opens its panel', () => {
    const Filtered = () => {
      const [active, setActive] = useState(false)
      return (
        <DataTable
          records={people}
          columns={columns.map((c) =>
            c.key == 'city'
              ? {
                  ...c,
                  filter: {
                    active,
                    render: (close) => (
                      <button
                        onClick={() => {
                          setActive(true)
                          close()
                        }}
                      >
                        only Berlin
                      </button>
                    ),
                  },
                }
              : c,
          )}
        />
      )
    }
    render(<Filtered />)
    const button = screen.getByRole('button', { name: 'Filter City' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(button)
    fireEvent.click(screen.getByRole('button', { name: 'only Berlin' }))
    expect(screen.getByRole('button', { name: 'Filter City' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // the click on the filter button does not sort
    expect(screen.getByRole('columnheader', { name: /City/ })).toHaveAttribute('aria-sort', 'none')
  })

  it('empty, error and loading states', () => {
    const { rerender } = render(<DataTable records={[]} columns={columns} emptyTitle='No people' />)
    expect(screen.getByText('No people')).toBeInTheDocument()
    rerender(<DataTable records={[]} columns={columns} error='Server not reachable' />)
    expect(screen.getByText('Could not load the records')).toBeInTheDocument()
    expect(screen.getByText('Server not reachable')).toBeInTheDocument()
    rerender(<DataTable records={[]} columns={columns} loading />)
    expect(screen.getByRole('grid')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('No records')).toBeNull()
  })
})

describe('DataTable selectionStyle="row" (GuiFAD lists)', () => {
  function Controlled({ onChange }: { onChange: (ids: any[]) => void }) {
    const [ids, setIds] = useState<any[]>([])
    return (
      <DataTable<Person>
        aria-label='People'
        records={people}
        columns={columns}
        getRowId={(p) => p.id}
        selectionMode='multiple'
        selectionStyle='row'
        selectedIds={ids}
        activeId={ids.length == 1 ? ids[0] : null}
        activeStyle='strong'
        onSelectionChange={(next) => {
          setIds(next)
          onChange(next)
        }}
      />
    )
  }
  const row = (name: string) => screen.getByText(name).closest('tr')!

  it('has no checkboxes; click selects, Ctrl adds, Shift selects a range', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    fireEvent.click(row('Clara'))
    expect(onChange).toHaveBeenLastCalledWith([1])
    fireEvent.click(row('Bert'), { ctrlKey: true })
    expect(onChange).toHaveBeenLastCalledWith([1, 3])
    fireEvent.click(row('Dora'), { shiftKey: true })
    expect(onChange.mock.calls[onChange.mock.calls.length - 1][0].sort()).toEqual([3, 4])
  })

  it('the current row is highlighted strongly, selected rows without current subtly', () => {
    render(<Controlled onChange={() => {}} />)
    fireEvent.click(row('Clara'))
    expect(row('Clara')).toHaveAttribute('aria-current', 'true')
    expect(row('Clara').className).toContain('bg-primary')
    fireEvent.click(row('Bert'), { ctrlKey: true })
    expect(row('Clara')).not.toHaveAttribute('aria-current')
    expect(row('Clara').className).toContain('bg-selected')
    expect(row('Bert').className).toContain('bg-selected')
  })

  it('arrow keys select the next row', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    fireEvent.click(row('Clara'))
    const cell = row('Clara').querySelector('td')!
    fireEvent.keyDown(cell, { key: 'ArrowDown' })
    expect(onChange).toHaveBeenLastCalledWith([2])
  })
})
