import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import Tabs from './Tabs'
import NavMenu, { NavMenuItem } from './NavMenu'
import Accordion from './Accordion'
import Breadcrumb from './Breadcrumb'
import SearchInput from './SearchInput'
import Pagination, { pageList } from './Pagination'
import VerticalMenuMolecule from '../_Molecules/VerticalMenu'
import { MenuItem, MenuState } from '../_Molecules/Menu'

describe('Tabs', () => {
  const items = [
    { id: 'a', label: 'General', content: <div>general content</div> },
    { id: 'b', label: 'Contracts', badge: 3, content: () => <div>contracts content</div> },
    { id: 'c', label: 'Locked', disabled: true, content: <div>locked</div> },
    { id: 'd', label: 'History', closable: true, content: <div>history</div> },
  ]

  it('switches with click and arrow keys, skips disabled tabs, roving tabindex', () => {
    const onChange = vi.fn()
    render(<Tabs items={items} onChange={onChange} aria-label='Employee' />)
    expect(screen.getByRole('tablist')).toHaveAccessibleName('Employee')
    const general = screen.getByRole('tab', { name: 'General' })
    expect(general).toHaveAttribute('aria-selected', 'true')
    expect(general).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('general content')

    fireEvent.keyDown(general, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: /Contracts/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('contracts content')
    fireEvent.keyDown(screen.getByRole('tab', { name: /Contracts/ }), { key: 'ArrowRight' })
    // 'Locked' is disabled
    expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(screen.getByRole('tab', { name: 'History' }), { key: 'Home' })
    expect(general).toHaveAttribute('aria-selected', 'true')
    expect(onChange.mock.calls.map((c) => c[0])).toEqual(['b', 'd', 'a'])
  })

  it('closes with the close button and the Delete key', () => {
    const onClose = vi.fn()
    render(<Tabs items={items} defaultValue='d' onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Close History' }))
    fireEvent.keyDown(screen.getByRole('tab', { name: 'History' }), { key: 'Delete' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('NavMenu', () => {
  const items: NavMenuItem[] = [
    {
      id: 'hr',
      type: 'group',
      label: 'Human resources',
      children: [
        { id: 'employees', label: 'Employees' },
        {
          id: 'payroll',
          label: 'Payroll',
          children: [
            { id: 'runs', label: 'Payroll runs' },
            { id: 'slips', label: 'Payslips' },
          ],
        },
      ],
    },
    { id: 'settings', label: 'Settings' },
  ]

  it('marks the current item, expands folders and navigates with the keyboard', () => {
    const onSelect = vi.fn()
    render(<NavMenu items={items} defaultValue='employees' onSelect={onSelect} aria-label='Main' />)
    expect(screen.getByRole('navigation')).toHaveAccessibleName('Main')
    expect(screen.getByText('Human resources')).toBeInTheDocument()
    const employees = screen.getByRole('button', { name: 'Employees' })
    expect(employees).toHaveAttribute('aria-current', 'page')
    expect(employees).toHaveAttribute('tabindex', '0')

    const payroll = screen.getByRole('button', { name: 'Payroll' })
    expect(payroll).toHaveAttribute('aria-expanded', 'false')
    fireEvent.keyDown(employees, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(payroll)
    fireEvent.keyDown(payroll, { key: 'ArrowRight' })
    expect(payroll).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(payroll, { key: 'ArrowRight' })
    const runs = screen.getByRole('button', { name: 'Payroll runs' })
    expect(document.activeElement).toBe(runs)
    fireEvent.keyDown(runs, { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(payroll)

    fireEvent.click(runs)
    expect(onSelect).toHaveBeenCalledWith('runs', expect.objectContaining({ id: 'runs' }))
    expect(runs).toHaveAttribute('aria-current', 'page')
  })

  it('horizontal: dropdown with the children', () => {
    const onSelect = vi.fn()
    render(<NavMenu orientation='horizontal' items={items} onSelect={onSelect} />)
    fireEvent.click(screen.getByRole('button', { name: /Human resources/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Employees' }))
    expect(onSelect).toHaveBeenCalledWith('employees', expect.anything())
    expect(screen.queryByRole('button', { name: 'Employees' })).toBeNull()
  })

  it('legacy VerticalMenu: MenuState holds the current item and collapsed folders', () => {
    const cmd = (id: string): MenuItem =>
      ({ id, label: id, type: 'Command', selectable: true, command: vi.fn() }) as any
    const folder: MenuItem = {
      id: 'F',
      label: 'Folder',
      type: 'Folder',
      selectable: false,
      children: [cmd('X')],
    } as any
    let state: MenuState = { activeItemId: '', menuItemStateById: {} } as any
    const Host = () => {
      const [ms, setMs] = useState(state)
      state = ms
      return <VerticalMenuMolecule menuItems={[folder]} menuState={ms} onMenuStateChanged={setMs} />
    }
    render(<Host />)
    // folders are open by default (as before)
    fireEvent.click(screen.getByRole('button', { name: 'X' }))
    expect(state.activeItemId).toBe('X')
    expect((folder.children![0] as any).command).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Folder' }))
    expect(state.menuItemStateById['F'].collapsed).toBe(true)
    expect(screen.queryByRole('button', { name: 'X' })).toBeNull()
  })
})

describe('Accordion', () => {
  it('toggles sections, single and multiple, keyboard between headings', () => {
    const onChange = vi.fn()
    render(
      <Accordion
        onChange={onChange}
        items={[
          { id: 'a', title: 'Address', content: 'address form' },
          { id: 'b', title: 'Bank', content: 'bank form' },
        ]}
      />,
    )
    const address = screen.getByRole('button', { name: 'Address' })
    expect(address).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(address)
    expect(screen.getByRole('region', { name: 'Address' })).toHaveTextContent('address form')
    fireEvent.click(screen.getByRole('button', { name: 'Bank' }))
    expect(onChange).toHaveBeenLastCalledWith(['b'])
    expect(screen.queryByText('address form')).toBeNull()
    fireEvent.keyDown(address, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Bank' }))
  })

  it('legacy props: label, multipleOpenAllowed opens all, onItemToggled', () => {
    const toggled = vi.fn()
    render(
      <Accordion
        multipleOpenAllowed
        onItemToggled={toggled}
        items={[
          { id: 'a', label: 'One', content: <span>c1</span> },
          { id: 'b', label: 'Two', content: <span>c2</span> },
        ]}
      />,
    )
    expect(screen.getByText('c1')).toBeInTheDocument()
    expect(screen.getByText('c2')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'One' }))
    expect(toggled).toHaveBeenCalledWith('a', false)
  })
})

describe('Breadcrumb, SearchInput, Pagination', () => {
  it('Breadcrumb: last item is current, long paths collapse', () => {
    const back = vi.fn()
    render(
      <Breadcrumb
        maxItems={3}
        items={[
          { label: 'Home', onClick: back },
          { label: 'HR' },
          { label: 'Employees' },
          { label: 'Anna Müller' },
        ]}
      />,
    )
    expect(screen.getByText('Anna Müller')).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByText('HR')).toBeNull()
    expect(screen.getByRole('button', { name: /2 more levels/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Home' }))
    expect(back).toHaveBeenCalled()
  })

  it('SearchInput: debounced, Enter immediately, Escape clears', () => {
    vi.useFakeTimers()
    try {
      const onSearch = vi.fn()
      render(<SearchInput onSearch={onSearch} debounceMs={300} />)
      const input = screen.getByRole('searchbox')
      fireEvent.change(input, { target: { value: 'ann' } })
      expect(onSearch).not.toHaveBeenCalled()
      act(() => {
        vi.advanceTimersByTime(310)
      })
      expect(onSearch).toHaveBeenLastCalledWith('ann')
      fireEvent.change(input, { target: { value: 'anna' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(onSearch).toHaveBeenLastCalledWith('anna')
      fireEvent.keyDown(input, { key: 'Escape' })
      expect(onSearch).toHaveBeenLastCalledWith('')
      expect(input).toHaveValue('')
    } finally {
      vi.useRealTimers()
    }
  })

  it('Pagination: page list, range, navigation', () => {
    expect(pageList(1, 3)).toEqual([1, 2, 3])
    expect(pageList(6, 20)).toEqual([1, 'gap', 5, 6, 7, 'gap', 20])
    expect(pageList(2, 20)).toEqual([1, 2, 3, 'gap', 20])
    const onPage = vi.fn()
    render(<Pagination page={2} total={1250} pageSize={50} onPageChange={onPage} locale='en' />)
    expect(screen.getByText('51–100 of 1,250')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    fireEvent.click(screen.getByRole('button', { name: 'Page 25' }))
    expect(onPage.mock.calls).toEqual([[3], [25]])
  })
})
