import React from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import VerticalMenu from './VerticalMenu'
import { MenuItem, ShellMenu } from '../ShellMenu'
import { ShellMenuState } from '../ShellMenuState'
import VerticalMenuMolecule from '../../../_Molecules/VerticalMenu'
import { MenuState } from '../../../_Molecules/Menu'

function menuItem(id: string, type: 'Command' | 'Folder' | 'Group', children?: MenuItem[]) {
  const mi = new MenuItem()
  mi.id = id
  mi.label = id
  mi.type = type
  mi.children = children
  return mi
}

describe('shell-layout VerticalMenu (C-62)', () => {
  beforeEach(() => localStorage.clear())

  it('renders folders and groups without children', () => {
    const items = [menuItem('EmptyFolder', 'Folder'), menuItem('EmptyGroup', 'Group')]
    render(
      <VerticalMenu
        shellMenu={new ShellMenu()}
        menuItems={items}
        shellMenuState={new ShellMenuState()}
      />,
    )
    expect(screen.getByText('EmptyFolder')).toBeInTheDocument()
    expect(screen.getByText('EmptyGroup')).toBeInTheDocument()
  })

  it('shows matching children of collapsed folders while a filter is set', () => {
    const items = [
      menuItem('Reports', 'Folder', [menuItem('Sales', 'Command'), menuItem('Stock', 'Command')]),
    ]
    const state = new ShellMenuState()
    state.menuItemStateById['Reports'] = { collapsed: true }

    const { rerender } = render(
      <VerticalMenu shellMenu={new ShellMenu()} menuItems={items} shellMenuState={state} />,
    )
    expect(screen.queryByText('Sales')).not.toBeInTheDocument()

    rerender(
      <VerticalMenu
        shellMenu={new ShellMenu()}
        menuItems={items}
        shellMenuState={state}
        filter='sal'
      />,
    )
    expect(screen.getByText('Sales')).toBeInTheDocument()
    expect(screen.queryByText('Stock')).not.toBeInTheDocument()
    // the stored collapse state is not changed by filtering
    expect(state.menuItemStateById['Reports'].collapsed).toBe(true)
  })
})

describe('_Molecules VerticalMenu (C-62)', () => {
  it('renders and toggles folders without children', () => {
    const folder: any = { id: 'F', label: 'Folder without children', type: 'Folder' }
    const menuState: MenuState = { menuItemStateById: {}, activeItemId: '' } as any
    let changed: MenuState | null = null
    render(
      <VerticalMenuMolecule
        menuItems={[folder]}
        menuState={menuState}
        onMenuStateChanged={(ms) => (changed = ms)}
      />,
    )
    fireEvent.click(screen.getByText('Folder without children'))
    expect(changed).not.toBeNull()
  })
})
