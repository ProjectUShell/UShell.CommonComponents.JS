import React, { useMemo, useReducer } from 'react'
import AppFrame from '../../../frame/AppFrame'
import { folderIds } from '../../../frame/menuModel'
import { PageTemplate, PageTemplateOptions } from '../../../frame/pageTemplates'
import { NavMenuItem } from '../../../controls/NavMenu'
import Icon from '../../../icons/Icon'
import { findMenuItem, MenuItem, ShellMenu } from '../ShellMenu'
import {
  activateItem,
  getItemState,
  loadShellMenuStates,
  saveShellMenuState,
  setActiveShellMenuState,
  ShellMenuState,
} from '../ShellMenuState'

function toNavItems(items: MenuItem[]): NavMenuItem[] {
  return items.map((mi) => ({
    id: mi.id,
    label: mi.label,
    icon: mi.icon,
    type: mi.type == 'Group' ? 'group' : 'item',
    selectable: mi.type == 'Command',
    children: mi.children && mi.children.length > 0 ? toNavItems(mi.children) : undefined,
  }))
}

/** the shell menu in one of the page templates (AppFrame) */
const TemplateShellLayout: React.FC<{
  template: PageTemplate
  options?: PageTemplateOptions
  title: React.ReactNode
  actions: React.ReactNode
  shellMenu: ShellMenu
  /** state of the menu shown at the moment */
  shellMenuState: ShellMenuState
  /** another menu of `subItems` was opened, its page is the active one there */
  onMenuChange: (key: string) => void
  children?: React.ReactNode
}> = ({ template, options, title, actions, shellMenu, shellMenuState, onMenuChange, children }) => {
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const subMenus: [string, MenuItem[]][] = Array.from(shellMenu.subItems ?? [])
  const menu: NavMenuItem[] = useMemo(
    () => [
      ...toNavItems(shellMenu.items),
      // the tabs of the former top bar are areas like the others
      ...Array.from(shellMenu.subItems ?? []).map(([key, items]) => ({
        id: 'menu:' + key,
        label: key,
        selectable: false,
        children: toNavItems(items),
      })),
    ],
    [shellMenu],
  )
  const icons: { [area: string]: string } = options?.areaIcons ?? {}
  const shownMenu: NavMenuItem[] = useMemo(
    () =>
      menu.map((area) =>
        icons[area.label as string] && !area.icon
          ? { ...area, icon: <Icon name={icons[area.label as string]} size={18} /> }
          : area,
      ),
    [menu, JSON.stringify(icons)],
  )

  const select = (id: string) => {
    const main: MenuItem | undefined = findMenuItem(shellMenu.items, id)
    const key: string = main
      ? ''
      : (subMenus.find(([, items]) => findMenuItem(items, id))?.[0] ?? '')
    const item: MenuItem | undefined = main ?? findMenuItem(shellMenu.subItems?.get(key) ?? [], id)
    if (!item) return
    if (key.toLowerCase() == shellMenuState.id.toLowerCase()) {
      activateItem(item, shellMenu, shellMenuState)
      rerender()
      return
    }
    // the layout activates the active entry of a menu when it changes to it
    const state: ShellMenuState =
      loadShellMenuStates().find((s) => s.id.toLowerCase() == key.toLowerCase()) ??
      Object.assign(new ShellMenuState(), { id: key })
    state.activeItemId = item.id
    saveShellMenuState(state, true)
    setActiveShellMenuState(key)
    onMenuChange(key)
  }

  return (
    <AppFrame
      template={template}
      options={options}
      title={title}
      actions={actions}
      menu={shownMenu}
      value={shellMenuState.activeItemId || null}
      onSelect={select}
      collapsed={folderIds(menu).filter(
        (id) => shellMenuState.menuItemStateById[id]?.collapsed === true,
      )}
      onCollapsedChange={(collapsed) => {
        folderIds(menu).forEach((id) => {
          getItemState(shellMenuState, id).collapsed = collapsed.includes(id)
        })
        saveShellMenuState(shellMenuState, false)
        rerender()
      }}
      // widgets scroll themselves
      scroll={false}
    >
      {children}
    </AppFrame>
  )
}

export default TemplateShellLayout
