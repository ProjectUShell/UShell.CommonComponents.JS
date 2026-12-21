import React, { ReactElement } from 'react'

export type MenuItemType = 'Command' | 'Group' | 'Folder'

export class MenuItem {
  label = ''
  type: MenuItemType = 'Command'
  command?: (e: any) => void
  children?: MenuItem[]
  icon?: ReactElement
  id = ''
}

export interface TopBarItem {
  icon: ReactElement
  dropdown?: ReactElement
  command?: (e: any) => void
  id: string
  /** name of the button (tooltip, screen readers); without it the id */
  label?: string
  /** small number or marker on the button, e.g. a count; nothing for 0, '' or an element rendering nothing */
  badge?: React.ReactNode
}

/** the signed-in user, shown as avatar menu in the top bar (with the appearance settings) */
export interface ShellUser {
  signedIn: boolean
  /** shown name; its initials are the avatar */
  name?: string
  /** second line, e.g. the e-mail address or the account id */
  detail?: string
  onSignIn?: () => void
  onSignOut?: () => void
}

export class ShellMenu {
  items: MenuItem[] = []
  subItems?: Map<string, MenuItem[]> = new Map()
  topBarItems?: TopBarItem[] = []
  /** without it the avatar menu shows only the settings */
  user?: ShellUser
}

export function findMenuItem(items: MenuItem[], id: string): MenuItem | undefined {
  for (const item of items) {
    if (item.id.toLocaleLowerCase() === id.toLocaleLowerCase()) {
      return item
    }
    if (item.children) {
      const foundItem = findMenuItem(item.children, id)
      if (foundItem) {
        return foundItem
      }
    }
  }
  return undefined
}

export function getCommandItems(items: MenuItem[]): MenuItem[] {
  const result: MenuItem[] = []
  for (const item of items) {
    if (item.type === 'Command') {
      result.push(item)
    }
    if (item.children) {
      result.push(...getCommandItems(item.children))
    }
  }
  return result
}

export function findParentItem(items: MenuItem[], id: string): MenuItem | undefined {
  for (const item of items) {
    if (
      item.children &&
      item.children.find((i) => i.id.toLocaleLowerCase() === id.toLocaleLowerCase())
    ) {
      return item
    }
    const foundItem = findParentItem(item.children || [], id)
    if (foundItem) {
      return foundItem
    }
  }
  return undefined
}
