import React from 'react'
import { applyExpandedIds, expandedIdsOf, MenuItem, MenuState, toNavMenuItems } from './Menu'
import NavMenu from '../controls/NavMenu'

/**
 * @deprecated use `NavMenu`. Shell with the props of the former VerticalMenu: the MenuState holds
 * the current item (activeItemId) and the collapsed folders; colour class props are ignored.
 */
const VerticalMenu: React.FC<{
  menuItems: MenuItem[]
  menuState: MenuState
  className?: string
  menuItemHoverClassName?: string
  onMenuStateChanged: (ms: MenuState) => void
  styleType?: number
}> = ({ menuItems, menuState, onMenuStateChanged, className }) => (
  <NavMenu
    className={`h-full overflow-auto p-1 ${className ?? ''}`}
    items={toNavMenuItems(menuItems)}
    value={menuState.activeItemId || null}
    expanded={expandedIdsOf(menuItems, menuState)}
    onExpandedChange={(ids) => {
      applyExpandedIds(menuItems, menuState, ids)
      onMenuStateChanged({ ...menuState })
    }}
    onSelect={(id, item) => {
      if (item.selectable !== false && (item.selectable || !item.children)) {
        menuState.activeItemId = id
      }
      onMenuStateChanged({ ...menuState })
    }}
  ></NavMenu>
)

export default VerticalMenu
