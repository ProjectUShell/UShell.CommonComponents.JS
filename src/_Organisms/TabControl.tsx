import React, { useEffect, useRef, useState } from 'react'
import XMark from '../components/shell-layout/_Icons/XMark'
import { Logger } from '../[Move2Logging]/Logger'

export class TabItem {
  id: string = ''
  tag: any | undefined
  title: string | React.JSX.Element = ''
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

const TabHeader: React.FC<{
  children: any
  styleType: number
  isActive: boolean
  classNameActive: string
  classNameInactive: string
  classNameHoverBg: string
}> = ({ children, styleType, isActive, classNameActive, classNameInactive, classNameHoverBg }) => {
  if (isActive) {
    if (styleType == 0) {
      return (
        <a
          className={`inline-block min-w-20 py-3 px-2 rounded-t-lg cursor-pointer select-none whitespace-nowrap
            font-bold border-b-4 border-blue-400`}
        >
          {children}
        </a>
      )
    } else {
      return (
        <a
          className={`inline-block min-w-20 py-2 px-1 rounded-t-lg cursor-pointer select-none whitespace-nowrap 
          ${classNameActive}`}
        >
          <div className='p-1'>{children}</div>
        </a>
      )
    }
  } else {
    if (styleType == 0) {
      return (
        <a
          className={`inline-block min-w-20 py-3 px-2 rounded-t-lg cursor-pointer select-none whitespace-nowrap
            hover:border-b-2 border-menuBorder dark:border-menuBorderDark`}
        >
          {children}
        </a>
      )
    } else {
      return (
        <a
          className={`inline-block min-w-20 py-2 px-1 rounded-t-lg cursor-pointer select-none whitespace-nowrap 
            ${classNameInactive}  `}
        >
          <div className={`${classNameHoverBg} rounded-md p-1`}>{children}</div>
        </a>
      )
    }
  }
}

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
  classNameActiveBg,
  classNameInactiveBg,
  classNameHoverBg,
  styleType = 0,
}) => {
  // the active tab is tracked by id: an index would point to the wrong tab after closing an earlier tab
  const [activeTabId, setActiveTabId] = useState<string | undefined>(
    tabItems[initialActiveTabIndex]?.id,
  )
  const lastActiveIndex = useRef<number>(initialActiveTabIndex)

  useEffect(() => {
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
    if (activeTabIndex >= 0) lastActiveIndex.current = activeTabIndex
    if (activeTab && activeTab.id !== activeTabId) setActiveTabId(activeTab.id)
  })

  return (
    <div
      className={`USHell_TabContainer h-full flex flex-col w-full overflow-hidden border-0 border-red-400
     ${classNameContainerBg || 'bg-menu dark:bg-menuDark'} `}
    >
      <ul
        className={`UShell_TabBar flex flex-wrap text-sm font-medium text-center
           border-transparent  -mb-px ${classNameInactiveBg || ''}
          ${styleType == 0 ? 'border-b-0' : ''}`}
      >
        {tabItems.map((ti, index) => (
          <li key={ti.id} className={`me-1 px-2 ${styleType == 0 ? classNameHoverBg : ''}`}>
            <div
              onClick={() => {
                lastActiveIndex.current = index
                setActiveTabId(ti.id)
                onTabChange(ti, index)
              }}
            >
              <TabHeader
                isActive={index == activeTabIndex}
                styleType={styleType}
                classNameActive={classNameActiveBg || ''}
                classNameInactive={classNameInactiveBg || ''}
                classNameHoverBg={classNameHoverBg || ''}
              >
                <p>{ti.title}</p>
              </TabHeader>
            </div>
            {ti.canClose && (
              <button
                type='button'
                aria-label={typeof ti.title === 'string' ? `Close ${ti.title}` : 'Close tab'}
                className='hover:bg-backgroundtwo dark:hover:bg-backgroundtwodark'
                onClick={(e) => onTabClose(ti)}
              >
                <XMark size={4}></XMark>
              </button>
            )}
          </li>
        ))}
        {/* <div className="border-b border-bg6 dark:border-bg3dark w-full"></div> */}
      </ul>
      <div className='h-full flex flex-col mt-0 border-0 border-blue-400 overflow-hidden'>
        {activeTab?.renderMethod && (
          <React.Fragment key={activeTab.id}>{activeTab.renderMethod()}</React.Fragment>
        )}
      </div>
    </div>
  )
}

export default TabControl
