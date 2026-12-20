import React from 'react'
import { MenuItem, MenuState, toNavMenuItems } from './Menu'
import NavMenu from '../controls/NavMenu'

/**
 * @deprecated use `<NavMenu orientation='horizontal'>`. Shell with the props of the former
 * HorizontalMenu: commands as buttons, items with children as dropdowns.
 */
const HorizontalMenu: React.FC<{
  menuItems: MenuItem[]
  menuState: MenuState
  onMenuStateChanged: (ms: MenuState) => void
}> = ({ menuItems, menuState, onMenuStateChanged }) => (
  <NavMenu
    orientation='horizontal'
    items={toNavMenuItems(menuItems)}
    value={menuState.activeItemId || null}
    onSelect={(id, item) => {
      if (item.selectable !== false && !item.children) menuState.activeItemId = id
      onMenuStateChanged({ ...menuState })
    }}
  ></NavMenu>
)

export default HorizontalMenu
