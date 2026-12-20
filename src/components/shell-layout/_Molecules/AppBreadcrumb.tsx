import React, { useEffect, useMemo, useState } from 'react'
import { findMenuItem, findParentItem, MenuItem } from '../ShellMenu'
import { ShellMenuState, shellMenuStateChangedEventName } from '../ShellMenuState'
import Breadcrumb from '../../../controls/Breadcrumb'

class AppBreadcrumbItem {
  label = ''
  id = ''
  onClick: (e: any) => void = () => {}
}

function buildBreadcrumbItems(
  menuItems: MenuItem[],
  shellMenuState: ShellMenuState,
): AppBreadcrumbItem[] {
  const result: AppBreadcrumbItem[] = []
  let currentItem: MenuItem | undefined = findMenuItem(menuItems, shellMenuState.activeItemId)
  while (currentItem) {
    const newAppBreadcrumbItem = new AppBreadcrumbItem()
    newAppBreadcrumbItem.label = currentItem.label
    newAppBreadcrumbItem.id = currentItem.id
    newAppBreadcrumbItem.onClick = () => {
      // shellMenuState.activateItem(currentItem)
    }
    result.unshift(newAppBreadcrumbItem)
    currentItem = findParentItem(menuItems, currentItem.id)
  }
  result.unshift({ id: 'root', label: shellMenuState.id || 'Home', onClick: () => {} })
  return result
}

const AppBreadcrumb: React.FC<{ shellMenuState: ShellMenuState; menuItems: MenuItem[] }> = ({
  shellMenuState,
  menuItems,
}) => {
  // the menu state object is mutated on navigation (activateItem) without re-rendering this
  // component: re-render when a menu state was saved and depend on the values, not only the object
  const [, setChangeCounter] = useState(0)
  useEffect(() => {
    const onChanged = () => setChangeCounter((c) => c + 1)
    window.addEventListener(shellMenuStateChangedEventName, onChanged)
    return () => window.removeEventListener(shellMenuStateChangedEventName, onChanged)
  }, [])

  const activeItemId: string = shellMenuState.activeItemId
  const breadcrumbItems: AppBreadcrumbItem[] = useMemo(
    () => buildBreadcrumbItems(menuItems, shellMenuState),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [menuItems, shellMenuState, activeItemId, shellMenuState.id],
  )

  return (
    <div className='flex w-full items-center border-b border-border bg-surface px-4 py-1'>
      <Breadcrumb
        items={breadcrumbItems.map((bi) => ({ id: bi.id, label: bi.label }))}
      ></Breadcrumb>
    </div>
  )
}

export default AppBreadcrumb
