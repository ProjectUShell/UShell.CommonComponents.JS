import React, { useState } from 'react'
import VerticalMenu from './VerticalMenu'
import HorizontalMenu from './HorizontalMenu'
import { NavMenuItem } from '../controls/NavMenu'

type MenuDirection = 'Vertical' | 'Horizontal'

export type MenuItemType = 'Command' | 'Folder' | 'Group' | 'SubMenu'
export class MenuItem {
  label = ''
  type: MenuItemType = 'Command'
  selectable: boolean = true
  command?: (e: any) => void
  children?: MenuItem[]
  icon?: React.JSX.Element
  id = ''
}

export interface MenuItemState {
  collapsed: boolean
}

export class MenuState {
  menuItemStateById: { [id: string]: MenuItemState } = {}
  activeItemId = ''
}

/**
 * Maps the legacy MenuItem tree onto NavMenu items: Command = item, Folder / SubMenu = expandable
 * item (SubMenus are no longer flyouts), Group = group heading.
 */
export function toNavMenuItems(items: MenuItem[]): NavMenuItem[] {
  return items.map((mi) => ({
    id: mi.id,
    label: mi.label,
    icon: mi.icon,
    type: mi.type == 'Group' ? 'group' : 'item',
    selectable: mi.selectable,
    onClick: mi.command ? () => mi.command!(null) : undefined,
    children: mi.children && mi.children.length > 0 ? toNavMenuItems(mi.children) : undefined,
  }))
}

/** ids of the folders that are not collapsed in a legacy MenuState (folders are open by default) */
export function expandedIdsOf(
  items: MenuItem[],
  menuState: MenuState,
  result: string[] = [],
): string[] {
  for (const mi of items) {
    if (
      (mi.type == 'Folder' || mi.type == 'SubMenu') &&
      !menuState.menuItemStateById[mi.id]?.collapsed
    ) {
      result.push(mi.id)
    }
    if (mi.children) expandedIdsOf(mi.children, menuState, result)
  }
  return result
}

/** writes NavMenu's expanded ids back into a legacy MenuState */
export function applyExpandedIds(items: MenuItem[], menuState: MenuState, expanded: string[]) {
  for (const mi of items) {
    if (mi.type == 'Folder' || mi.type == 'SubMenu') {
      getItemState(menuState, mi.id).collapsed = !expanded.includes(mi.id)
    }
    if (mi.children) applyExpandedIds(mi.children, menuState, expanded)
  }
}

export function activateItem(item: MenuItem, shellMenuState?: MenuState) {
  if (item.command) {
    item.command(null)
  }
}

export function getItemState(menuState: MenuState, itemId: string): MenuItemState {
  const itemState: MenuItemState | null | undefined = menuState.menuItemStateById[itemId]
  if (itemState) {
    return itemState
  }
  const newItemState = { collapsed: false }
  menuState.menuItemStateById[itemId] = newItemState
  return newItemState
}

/** @deprecated use `NavMenu` (keeps its own state) */
export const Menu1: React.FC<{
  menuItems: MenuItem[]
  direction: MenuDirection
  styleType?: number
}> = ({ menuItems, direction, styleType = 0 }) => {
  const [menuState, setMenuState] = useState<MenuState>({ activeItemId: '', menuItemStateById: {} })
  switch (direction) {
    case 'Vertical':
      return (
        <VerticalMenu
          menuItems={menuItems}
          menuState={menuState}
          onMenuStateChanged={(ms) => setMenuState(ms)}
          styleType={styleType}
        ></VerticalMenu>
      )
    case 'Horizontal':
      return (
        <HorizontalMenu
          menuItems={menuItems}
          menuState={menuState}
          onMenuStateChanged={(ms) => setMenuState(ms)}
        ></HorizontalMenu>
      )
  }
  return <div>Menu</div>
}

/** @deprecated use `NavMenu` (value/onSelect, expanded/onExpandedChange) */
const Menu: React.FC<{
  menuItems: MenuItem[]
  menuState: MenuState
  direction: MenuDirection
  onMenuStateChanged?: (ms: MenuState) => void
}> = ({ menuItems, menuState, direction, onMenuStateChanged }) => {
  switch (direction) {
    case 'Vertical':
      return (
        <VerticalMenu
          menuItems={menuItems}
          menuState={menuState}
          onMenuStateChanged={onMenuStateChanged || (() => {})}
        ></VerticalMenu>
      )
    case 'Horizontal':
      return (
        <HorizontalMenu
          menuItems={menuItems}
          menuState={menuState}
          onMenuStateChanged={onMenuStateChanged || (() => {})}
        ></HorizontalMenu>
      )
  }
  return <div>Menu</div>
}

export default Menu
