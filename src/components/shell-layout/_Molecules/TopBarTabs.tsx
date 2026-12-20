import React from 'react'
import { TopBarTab } from '../_Organisms/TopBar'
import TabControl from '../../../_Organisms/TabControl'

const TopBarTabs: React.FC<{ tabItems: TopBarTab[]; initialActiveTabIndex: number }> = ({
  tabItems,
  initialActiveTabIndex,
}) => {
  return (
    <TabControl
      initialActiveTabIndex={initialActiveTabIndex}
      onTabChange={(t, i) => {
        t.tag.action()
      }}
      onTabClose={() => {}}
      tabItems={tabItems.map((t) => {
        return { label: t.label, canClose: false, id: t.label, tag: t, title: t.label }
      })}
      styleType={1}
    ></TabControl>
  )
}

export default TopBarTabs
