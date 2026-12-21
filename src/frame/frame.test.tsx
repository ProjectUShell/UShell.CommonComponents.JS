import React, { useState } from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NavMenuItem } from '../controls/NavMenu'
import ShellLayout from '../components/shell-layout/_Templates/ShellLayout'
import { ShellMenu } from '../components/shell-layout/ShellMenu'
import AppFrame, { AppFrameProps } from './AppFrame'
import { filterMenu, pagesNextTo, pagesOf, pathTo } from './menuModel'

const menu: NavMenuItem[] = [
  { id: 'home', label: 'Home' },
  {
    id: 'crm',
    label: 'Sales',
    children: [
      { id: 'customers', label: 'Customers' },
      { id: 'orders', label: 'Orders' },
      {
        id: 'more',
        label: 'Evaluate',
        type: 'group',
        children: [{ id: 'reports', label: 'Reports' }],
      },
      { id: 'setup', label: 'Setup', children: [{ id: 'units', label: 'Units' }] },
    ],
  },
  {
    id: 'hr',
    label: 'People',
    children: [
      { id: 'staff', label: 'Staff' },
      { id: 'absences', label: 'Absences' },
      { id: 'locked', label: 'Locked', disabled: true },
    ],
  },
]

const Demo: React.FC<Partial<AppFrameProps> & { start?: string }> = ({ start, ...props }) => {
  const [page, setPage] = useState<string | null>(start ?? 'customers')
  return (
    <AppFrame
      title='Demo'
      menu={menu}
      value={page}
      {...props}
      onSelect={(id, item) => {
        props.onSelect?.(id, item)
        setPage(id)
      }}
    >
      Page {page}
    </AppFrame>
  )
}

const nav = (name: string) => within(screen.getByRole('navigation', { name }))

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('menu model', () => {
  it('knows path, pages and neighbours', () => {
    expect(pathTo(menu, 'units').map((i) => i.id)).toEqual(['crm', 'setup', 'units'])
    expect(pathTo(menu, 'x')).toEqual([])
    expect(pagesOf(menu).map((p) => p.item.id)).toEqual([
      'home',
      'customers',
      'orders',
      'reports',
      'units',
      'staff',
      'absences',
    ])
    expect(pagesNextTo(menu, 'reports').map((i) => i.id)).toEqual([
      'customers',
      'orders',
      'reports',
    ])
    expect(pagesNextTo(menu, null)).toEqual([])
  })

  it('filters and keeps the folders', () => {
    expect(pagesOf(filterMenu(menu, 'unit')).map((p) => p.item.id)).toEqual(['units'])
    expect(pagesOf(filterMenu(menu, 'people')).map((p) => p.item.id)).toEqual(['staff', 'absences'])
  })
})

describe('AppFrame', () => {
  it('classic: whole menu on the left, filter, closing', () => {
    const onSelect = vi.fn()
    render(<Demo onSelect={onSelect} />)
    fireEvent.click(nav('Main menu').getByRole('button', { name: 'Staff' }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('main')).toHaveTextContent('Page staff')

    fireEvent.click(nav('Main menu').getByRole('button', { name: 'Sales' }))
    expect(nav('Main menu').queryByRole('button', { name: 'Orders' })).toBeNull()
    fireEvent.change(screen.getByLabelText('Filter menu'), { target: { value: 'ord' } })
    expect(nav('Main menu').getByRole('button', { name: 'Orders' })).toBeInTheDocument()
    expect(nav('Main menu').queryByRole('button', { name: 'Staff' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Close the menu' }))
    expect(screen.queryByRole('navigation', { name: 'Main menu' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Open the menu' })).toBeInTheDocument()
  })

  it('menu bar: menus at the top, nothing on the left', () => {
    render(<Demo template='menu-bar' />)
    expect(screen.queryByRole('button', { name: 'Close the menu' })).toBeNull()
    fireEvent.click(nav('Main menu').getByRole('button', { name: 'People' }))
    fireEvent.click(screen.getByRole('button', { name: 'Absences' }))
    expect(screen.getByRole('main')).toHaveTextContent('Page absences')
  })

  it('areas: shows the menu of the area and returns to its last page', () => {
    render(<Demo template='areas' />)
    expect(nav('Areas').getByRole('button', { name: 'Sales' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(nav('Main menu').queryByRole('button', { name: 'Staff' })).toBeNull()
    fireEvent.click(nav('Main menu').getByRole('button', { name: 'Orders' }))
    fireEvent.click(nav('Areas').getByRole('button', { name: 'People' }))
    expect(screen.getByRole('main')).toHaveTextContent('Page staff')
    fireEvent.click(nav('Areas').getByRole('button', { name: 'Sales' }))
    expect(screen.getByRole('main')).toHaveTextContent('Page orders')
    // a page without menu is an area as well
    fireEvent.click(nav('Areas').getByRole('button', { name: 'Home' }))
    expect(screen.getByRole('main')).toHaveTextContent('Page home')
    expect(screen.queryByRole('navigation', { name: 'Main menu' })).toBeNull()
  })

  it('areas: a page outside of the menu shows the whole menu', () => {
    render(<Demo template='areas' start='login' />)
    expect(nav('Main menu').getByRole('button', { name: 'Staff' })).toBeInTheDocument()
  })

  it('finds pages with the keyboard', () => {
    render(<Demo template='menu-bar' />)
    const field = screen.getByRole('combobox', { name: 'Find a page' })
    fireEvent.change(field, { target: { value: 'sales' } })
    expect(screen.getAllByRole('option')).toHaveLength(4)
    fireEvent.keyDown(field, { key: 'ArrowDown' })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(screen.getByRole('main')).toHaveTextContent('Page orders')
    fireEvent.change(field, { target: { value: 'xyz' } })
    expect(screen.getByText('No page found')).toBeInTheDocument()
  })

  it('options: breadcrumb, pages of the folder, footer, no search', () => {
    render(
      <Demo
        template='menu-bar'
        options={{
          breadcrumb: true,
          pageNavigation: true,
          menuSearch: false,
          footer: '© Example, [Imprint](https://example.com)',
        }}
      />,
    )
    expect(nav('Breadcrumb').getByText('Sales')).toBeInTheDocument()
    fireEvent.click(nav('Pages of this folder').getByRole('button', { name: 'Reports' }))
    expect(screen.getByRole('main')).toHaveTextContent('Page reports')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Example')
    expect(screen.getByRole('link', { name: 'Imprint' })).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('narrow: the menu is a drawer in every template', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private changed: () => void) {}
        observe(e: HTMLElement) {
          Object.defineProperty(e, 'clientWidth', { configurable: true, value: 400 })
          this.changed()
        }
        disconnect() {}
      },
    )
    render(<Demo template='areas' />)
    expect(screen.queryByRole('navigation')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }))
    fireEvent.click(nav('Main menu').getByRole('button', { name: 'Staff' }))
    expect(screen.getByRole('main', { hidden: true })).toHaveTextContent('Page staff')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('unknown templates of a newer version are classic', () => {
    render(<Demo template={'other' as any} />)
    expect(screen.getByLabelText('Filter menu')).toBeInTheDocument()
  })
})

describe('ShellLayout with template', () => {
  const command = vi.fn()
  const item = (id: string) => ({
    id,
    label: id,
    type: 'Command' as const,
    command: () => command(id),
  })
  const shellMenu = (): ShellMenu => ({
    items: [{ id: 'Work', label: 'Work', type: 'Folder', children: [item('one'), item('two')] }],
    subItems: new Map([['Extra', [item('three'), item('four')]]]),
  })
  beforeEach(() => command.mockClear())

  it('starts each command once, also in the former tabs of the top bar', () => {
    render(
      <ShellLayout title='Shell' shellMenu={shellMenu()} ciDescription={{ template: 'areas' }}>
        content
      </ShellLayout>,
    )
    command.mockClear()
    fireEvent.click(nav('Main menu').getByRole('button', { name: 'two' }))
    expect(command.mock.calls).toEqual([['two']])
    fireEvent.click(nav('Areas').getByRole('button', { name: 'Extra' }))
    expect(command.mock.calls).toEqual([['two'], ['three']])
    fireEvent.click(nav('Main menu').getByRole('button', { name: 'four' }))
    fireEvent.click(nav('Areas').getByRole('button', { name: 'Work' }))
    expect(command.mock.calls.slice(2)).toEqual([['four'], ['two']])
  })

  it('remembers closed folders and hides the choice of the orientation', () => {
    const show = () =>
      render(
        <ShellLayout title='Shell' shellMenu={shellMenu()} ciDescription={{ template: 'classic' }}>
          content
        </ShellLayout>,
      )
    show()
    fireEvent.click(nav('Main menu').getByRole('button', { name: 'Work' }))
    expect(nav('Main menu').queryByRole('button', { name: 'one' })).toBeNull()
    fireEvent.click(screen.getByLabelText('Settings'))
    expect(screen.queryByText('Layout Mode')).toBeNull()
    cleanup()
    show()
    expect(nav('Main menu').queryByRole('button', { name: 'one' })).toBeNull()
  })

  it('stays as it was without template', () => {
    render(
      <ShellLayout title='Shell' shellMenu={shellMenu()}>
        content
      </ShellLayout>,
    )
    expect(screen.queryByRole('navigation', { name: 'Areas' })).toBeNull()
    fireEvent.click(screen.getByLabelText('Settings'))
    expect(screen.getByText('Layout Mode')).toBeInTheDocument()
  })
})
