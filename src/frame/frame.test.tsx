import React, { useState } from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NavMenuItem } from '../controls/NavMenu'
import ShellLayout from '../components/shell-layout/_Templates/ShellLayout'
import { ShellMenu } from '../components/shell-layout/ShellMenu'
import AppFrame, { AppFrameProps } from './AppFrame'
import PageTemplatePreview from './PageTemplatePreview'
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

/** the appearance settings: avatar menu -> Appearance (side panel) */
const openAppearance = async (): Promise<HTMLElement> => {
  fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
  fireEvent.click(await screen.findByRole('menuitem', { name: /Appearance/ }))
  return screen.findByRole('dialog', { name: 'Appearance' })
}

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

  it('icon bar: the menu of an area opens over the page', () => {
    render(<Demo template='icon-bar' />)
    expect(screen.queryByRole('navigation', { name: 'Main menu' })).toBeNull()
    const people = nav('Areas').getByRole('button', { name: 'People' })
    expect(people).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(people)
    expect(people).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByRole('region', { name: 'People' })
    expect(document.activeElement).toBe(within(panel).getByRole('button', { name: 'Staff' }))
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('region', { name: 'People' })).toBeNull()
    expect(document.activeElement).toBe(people)

    fireEvent.click(people)
    fireEvent.click(within(screen.getByRole('region')).getByRole('button', { name: 'Absences' }))
    expect(screen.getByRole('main')).toHaveTextContent('Page absences')
    expect(screen.queryByRole('region', { name: 'People' })).toBeNull()
    expect(people).toHaveAttribute('aria-current', 'page')

    fireEvent.click(people)
    fireEvent.mouseDown(screen.getByRole('main'))
    expect(screen.queryByRole('region', { name: 'People' })).toBeNull()
    // an area without menu opens directly; areas without icon show their initials
    fireEvent.click(nav('Areas').getByRole('button', { name: 'Home' }))
    expect(screen.getByRole('main')).toHaveTextContent('Page home')
    expect(nav('Areas').getByRole('button', { name: 'Sales' })).toHaveTextContent('SA')
  })

  it('areas move with the arrow keys', () => {
    render(<Demo template='icon-bar' />)
    const sales = nav('Areas').getByRole('button', { name: 'Sales' })
    expect(sales).toHaveAttribute('tabindex', '0')
    sales.focus()
    fireEvent.keyDown(sales, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(nav('Areas').getByRole('button', { name: 'People' }))
    fireEvent.keyDown(document.activeElement!, { key: 'Home' })
    expect(document.activeElement).toBe(nav('Areas').getByRole('button', { name: 'Home' }))
  })

  it('two columns: areas with labels, their menu next to them', () => {
    render(<Demo template='two-columns' />)
    fireEvent.click(nav('Areas').getByRole('button', { name: /People/ }))
    expect(screen.getByRole('main')).toHaveTextContent('Page staff')
    expect(nav('Main menu').getByRole('button', { name: 'Absences' })).toBeInTheDocument()
    expect(nav('Main menu').queryByRole('button', { name: 'Orders' })).toBeNull()
  })

  it('focus: only the top bar, the menu is a drawer', () => {
    render(<Demo template='focus' />)
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Find a page' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }))
    fireEvent.change(screen.getByLabelText('Filter menu'), { target: { value: 'abs' } })
    fireEvent.click(nav('Main menu').getByRole('button', { name: 'Absences' }))
    expect(screen.getByRole('main', { hidden: true })).toHaveTextContent('Page absences')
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

  it('gives the areas of the shell the icons of the CI description', () => {
    const { container } = render(
      <ShellLayout
        title='Shell'
        shellMenu={shellMenu()}
        ciDescription={{ template: 'icon-bar', templateOptions: { areaIcons: { Extra: 'star' } } }}
      >
        content
      </ShellLayout>,
    )
    const areas = nav('Areas')
    expect(areas.getByRole('button', { name: 'Extra' })).not.toHaveTextContent('EX')
    expect(areas.getByRole('button', { name: 'Extra' }).querySelector('svg')).not.toBeNull()
    expect(areas.getByRole('button', { name: 'Work' })).toHaveTextContent('WO')
    expect(container).toBeTruthy()
  })

  it('lets users choose the template only when the product allows it', async () => {
    const show = (allowTemplateChange?: boolean) =>
      render(
        <ShellLayout
          title='Shell'
          shellMenu={shellMenu()}
          ciDescription={{ template: 'areas', allowTemplateChange }}
        >
          content
        </ShellLayout>,
      )
    show()
    let panel = await openAppearance()
    expect(within(panel).queryByRole('group', { name: 'Page template' })).toBeNull()
    cleanup()

    show(true)
    panel = await openAppearance()
    const choice = within(panel).getByRole('group', { name: 'Page template' })
    expect(within(choice).getByRole('radio', { name: 'Areas' })).toBeChecked()
    fireEvent.click(within(choice).getByRole('radio', { name: 'Menu bar' }))
    expect(document.querySelector('[data-template]')).toHaveAttribute('data-template', 'menu-bar')
    cleanup()

    // the choice is kept, but only as long as the product allows it
    show(true)
    expect(document.querySelector('[data-template]')).toHaveAttribute('data-template', 'menu-bar')
    cleanup()
    show(false)
    expect(document.querySelector('[data-template]')).toHaveAttribute('data-template', 'areas')
  })

  it('draws a picture of a template that nobody can reach', () => {
    const { container } = render(<PageTemplatePreview template='areas' look='vivid' />)
    const picture = container.firstElementChild!
    expect(picture).toHaveAttribute('aria-hidden', 'true')
    expect(picture).toHaveAttribute('data-ushell-look', 'vivid')
    expect(picture.querySelector('[data-template]')).toHaveAttribute('data-template', 'areas')
    expect(picture.querySelector('[inert]')).not.toBeNull()
  })

  it('marks top bar and navigation for the looks', () => {
    render(<Demo template='two-columns' />)
    // lists that open inside a region keep the normal colors
    fireEvent.change(screen.getByRole('combobox', { name: 'Find a page' }), {
      target: { value: 'abs' },
    })
    expect(screen.getByRole('listbox')).toHaveAttribute('data-ushell-scope')
    expect(screen.getByRole('banner')).toHaveAttribute('data-ushell-region', 'topbar')
    for (const name of ['Areas', 'Main menu'])
      expect(
        screen.getByRole('navigation', { name }).closest('[data-ushell-region]'),
      ).toHaveAttribute('data-ushell-region', 'nav')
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

  it('stays as it was without template', async () => {
    render(
      <ShellLayout title='Shell' shellMenu={shellMenu()}>
        content
      </ShellLayout>,
    )
    expect(screen.queryByRole('navigation', { name: 'Areas' })).toBeNull()
    const panel = await openAppearance()
    expect(within(panel).getByRole('group', { name: 'Menu' })).toBeInTheDocument()
  })
})
