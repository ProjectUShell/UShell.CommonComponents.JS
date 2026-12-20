import React, { useState } from 'react'
import { MenuItem, ShellMenu } from '../ShellMenu'
import { ShellMenuState, activateItem, getItemState, toggleFolderCollapse } from '../ShellMenuState'
import NavMenu, { NavMenuItem } from '../../../controls/NavMenu'

const VerticalMenu: React.FC<{
  shellMenu: ShellMenu
  menuItems: MenuItem[]
  shellMenuState: ShellMenuState
  className?: string
  menuItemHoverClassName?: string
  filter?: string
}> = ({ shellMenu, menuItems, shellMenuState, className, menuItemHoverClassName, filter }) => {
  const [, setRerenderTrigger] = useState(0)
  // const [shellMenuState] = useState<ShellMenuState>(loadShellMenuState())

  function triggerRerender() {
    setRerenderTrigger((t) => t + 1)
  }

  const filterActive: boolean = !!filter && filter.trim() !== ''

  function getFilteredItems(items: MenuItem[]): MenuItem[] {
    const result: MenuItem[] = []
    if (!filterActive) {
      return items
    }
    const lowerFilter: string = filter!.trim().toLowerCase()
    items.forEach((mi) => {
      const filteredSubItems: MenuItem[] = mi.children ? getFilteredItems(mi.children) : []
      if (filteredSubItems.length > 0) {
        const newMi: MenuItem = { ...mi, children: filteredSubItems }
        result.push(newMi)
      } else {
        if ((mi.label || '').toLowerCase().indexOf(lowerFilter) >= 0) {
          result.push(mi)
        }
      }
    })
    return result
  }

  const visibleItems: MenuItem[] = getFilteredItems(menuItems)

  function isCollapsed(itemId: string): boolean {
    return !filterActive && getItemState(shellMenuState, itemId).collapsed
  }

  /** folders that are open: not collapsed in the shell menu state (or all while filtering) */
  function expandedIds(items: MenuItem[], result: string[] = []): string[] {
    for (const mi of items) {
      if (mi.type == 'Folder' && !isCollapsed(mi.id)) result.push(mi.id)
      if (mi.children) expandedIds(mi.children, result)
    }
    return result
  }

  const itemsById: { [id: string]: MenuItem } = {}
  function toNavItems(items: MenuItem[]): NavMenuItem[] {
    return items.map((mi) => {
      itemsById[mi.id] = mi
      return {
        id: mi.id,
        label: mi.label,
        icon: mi.icon,
        type: mi.type == 'Group' ? 'group' : 'item',
        selectable: mi.type == 'Command',
        children: mi.children && mi.children.length > 0 ? toNavItems(mi.children) : undefined,
      }
    })
  }
  const navItems: NavMenuItem[] = toNavItems(visibleItems)
  const expanded: string[] = expandedIds(visibleItems)

  return (
    <div className={`mx-2 ${className ?? ''}`}>
      <NavMenu
        aria-label='Main menu'
        items={navItems}
        value={shellMenuState.activeItemId || null}
        expanded={expanded}
        onExpandedChange={(next) => {
          if (filterActive) return // filtering shows everything, the stored state stays unchanged
          const changed: string[] = [
            ...expanded.filter((id) => !next.includes(id)),
            ...next.filter((id) => !expanded.includes(id)),
          ]
          Promise.all(changed.map((id) => toggleFolderCollapse(shellMenuState, id))).then(() =>
            triggerRerender(),
          )
        }}
        onSelect={(id) => {
          const mi: MenuItem | undefined = itemsById[id]
          if (mi?.type == 'Command') activateItem(mi, shellMenu, shellMenuState)
          triggerRerender()
        }}
      ></NavMenu>
    </div>
  )
}

export default VerticalMenu
