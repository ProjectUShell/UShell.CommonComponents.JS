import React, { useEffect, useRef, useState } from 'react'
import Tabs from '../controls/Tabs'

export class TabItem {
  id: string = ''
  tag: any | undefined
  title: string | React.JSX.Element = ''
  icon?: React.ReactNode
  canClose: boolean = true
  renderMethod?: () => JSX.Element
}

export const TabControl1: React.FC<{
  tabItems: TabItem[]
  onTabClose: (tab: TabItem) => void
  classNameContainerBg?: string
  classNameActiveBg?: string
  classNameInactiveBg?: string
  classNameHoverBg?: string
  styleType?: number
}> = ({
  tabItems,
  onTabClose,
  classNameContainerBg,
  styleType = 0,
  classNameInactiveBg = '',
  classNameActiveBg,
  classNameHoverBg,
}) => {
  const [activeTabIndex, setActiveTabIndex] = useState(0)
  return (
    <TabControl
      initialActiveTabIndex={activeTabIndex}
      onTabChange={(t, i) => setActiveTabIndex(i)}
      onTabClose={onTabClose}
      tabItems={tabItems}
      classNameContainerBg={classNameContainerBg}
      styleType={styleType}
      classNameActiveBg={classNameActiveBg}
      classNameInactiveBg={classNameInactiveBg}
      classNameHoverBg={classNameHoverBg}
    ></TabControl>
  )
}

/**
 * @deprecated use `Tabs` (items, value/onChange, onClose, variant). Thin shell with the props of the
 * former TabControl: styleType 0 = line, otherwise pill; the colour class props are ignored except
 * `classNameContainerBg`. The active tab is tracked by id (closing an earlier tab keeps it).
 */
const TabControl: React.FC<{
  tabItems: TabItem[]
  initialActiveTabIndex: number
  onTabClose: (tab: TabItem) => void
  onTabChange: (tab: TabItem, idx: number) => void
  classNameContainerBg?: string
  classNameActiveBg?: string
  classNameInactiveBg?: string
  classNameHoverBg?: string
  styleType?: number
}> = ({
  tabItems,
  initialActiveTabIndex,
  onTabClose,
  onTabChange,
  classNameContainerBg,
  styleType = 0,
}) => {
  // the active tab is tracked by id: an index would point to the wrong tab after closing an earlier tab
  const [activeTabId, setActiveTabId] = useState<string | undefined>(
    tabItems[initialActiveTabIndex]?.id,
  )
  const lastActiveIndex = useRef<number>(initialActiveTabIndex)

  const indexChanged = useRef(false)
  useEffect(() => {
    indexChanged.current = true
    lastActiveIndex.current = initialActiveTabIndex
    setActiveTabId(tabItems[initialActiveTabIndex]?.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialActiveTabIndex])

  let activeTabIndex: number = tabItems.findIndex((ti) => ti.id === activeTabId)
  if (activeTabIndex < 0 && tabItems.length > 0) {
    // active tab was closed (or not known yet): keep the position, clamped to the existing tabs
    activeTabIndex = Math.min(Math.max(lastActiveIndex.current, 0), tabItems.length - 1)
  }
  const activeTab: TabItem | undefined = activeTabIndex >= 0 ? tabItems[activeTabIndex] : undefined

  useEffect(() => {
    // the caller names a tab (e.g. after closing the active one): it wins over the kept position
    if (indexChanged.current) {
      indexChanged.current = false
      return
    }
    if (activeTabIndex >= 0) lastActiveIndex.current = activeTabIndex
    if (activeTab && activeTab.id !== activeTabId) setActiveTabId(activeTab.id)
  })

  return (
    <Tabs
      className={`USHell_TabContainer w-full overflow-hidden ${classNameContainerBg ?? ''}`}
      fill
      variant={styleType == 0 ? 'line' : 'pill'}
      value={activeTab?.id}
      onChange={(id) => {
        const index: number = tabItems.findIndex((t) => t.id === id)
        if (index < 0) return
        lastActiveIndex.current = index
        setActiveTabId(id)
        onTabChange(tabItems[index], index)
      }}
      onClose={(id) => {
        const t: TabItem | undefined = tabItems.find((x) => x.id === id)
        if (t) onTabClose(t)
      }}
      listClassName='UShell_TabBar px-1'
      panelClassName='flex h-full flex-col overflow-hidden'
      items={tabItems.map((ti) => ({
        id: ti.id,
        label: ti.title,
        icon: ti.icon,
        closable: ti.canClose,
        content: ti.renderMethod ? () => ti.renderMethod!() : undefined,
      }))}
    ></Tabs>
  )
}

export default TabControl
