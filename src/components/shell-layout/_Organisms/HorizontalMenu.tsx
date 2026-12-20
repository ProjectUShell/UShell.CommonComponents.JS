import React, { useState } from 'react'
import { MenuItem, ShellMenu } from '../ShellMenu'
import { ShellMenuState, activateItem, getItemState } from '../ShellMenuState'
import NavMenu, { NavMenuItem } from '../../../controls/NavMenu'

/**
 * Horizontal shell menu (top bar): commands as buttons, folders and groups as dropdowns.
 * Built on NavMenu (keyboard: Left/Right between entries, Down opens a dropdown).
 */
const HorizontalMenu: React.FC<{
  menuItems: MenuItem[]
  shellMenu: ShellMenu
  shellMenuState: ShellMenuState
}> = ({ menuItems, shellMenu, shellMenuState }) => {
  const [, setRerenderTrigger] = useState(0)

  const itemsById: { [id: string]: MenuItem } = {}
  const expanded: string[] = []
  function toNavItems(items: MenuItem[], depth: number): NavMenuItem[] {
    return items.map((mi) => {
      itemsById[mi.id] = mi
      if (mi.type == 'Folder' && !getItemState(shellMenuState, mi.id).collapsed) {
        expanded.push(mi.id)
      }
      return {
        id: mi.id,
        label: mi.label,
        icon: mi.icon,
        // inside the dropdowns groups are headings; at the top every non-command is a dropdown
        type: mi.type == 'Group' && depth > 0 ? 'group' : 'item',
        selectable: mi.type == 'Command',
        children:
          mi.children && mi.children.length > 0 ? toNavItems(mi.children, depth + 1) : undefined,
      }
    })
  }
  // commands first, then the dropdowns (as before)
  const ordered: MenuItem[] = [
    ...menuItems.filter((mi) => mi.type == 'Command'),
    ...menuItems.filter((mi) => mi.type != 'Command'),
  ]
  const navItems: NavMenuItem[] = toNavItems(ordered, 0)

  return (
    <NavMenu
      aria-label='Main menu'
      orientation='horizontal'
      items={navItems}
      value={shellMenuState.activeItemId || null}
      defaultExpanded={expanded}
      onSelect={(id) => {
        const mi: MenuItem | undefined = itemsById[id]
        if (mi?.type == 'Command') activateItem(mi, shellMenu, shellMenuState)
        setRerenderTrigger((t) => t + 1)
      }}
    ></NavMenu>
  )
}

export default HorizontalMenu
