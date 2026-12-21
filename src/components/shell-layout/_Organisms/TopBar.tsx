import React from 'react'
import Icon from '../../../icons/Icon'
import TopBarActions from '../_Molecules/TopBarActions'
import { UShellThemeOptions } from '../../../theming/UShellTheme'
import { LayoutMode, ColorMode, ShellSettings } from '../ShellSettings'
import { ShellUser, TopBarItem } from '../ShellMenu'
import TopBarTabs from '../_Molecules/TopBarTabs'

export class TopBarTab {
  label: string = ''
  action: () => void = () => {}
}

const TopBar: React.FC<{
  layoutMode: LayoutMode
  setLayoutMode: (layoutMode: LayoutMode) => void
  setColorMode: (colorMode: ColorMode) => void
  shellSettings: ShellSettings
  /** changes several shell settings at once (look, density, primary color, ...) */
  updateShellSettings?: (changes: Partial<ShellSettings>) => void
  /** false hides the look/color/density settings (the product prescribes them) */
  allowThemeCustomizing?: boolean
  /** look/density/primary color currently in effect (product default or user choice) */
  effectiveTheme?: UShellThemeOptions
  toggleSidebarOpen: () => void
  title: JSX.Element | string
  topBarElements?: TopBarItem[]
  tabItems?: TopBarTab[]
  initialActiveTabIndex: number
  /** the signed-in user (avatar menu) */
  user?: ShellUser
}> = ({
  layoutMode,
  setLayoutMode,
  setColorMode,
  toggleSidebarOpen,
  topBarElements,
  title,
  shellSettings,
  updateShellSettings,
  allowThemeCustomizing = true,
  effectiveTheme,
  tabItems,
  initialActiveTabIndex,
  user,
}) => {
  return (
    <header
      style={{ borderBottomWidth: shellSettings.colorMode == ColorMode.Dark ? '1px' : '1px' }}
      className='bg-topbar dark:bg-topbarDark static top-0 flex flex-col z-30 px-6 
        text-textone dark:text-textonedark shadow-topbarshadow1 border-topbarBorder dark:border-topbarBorderDark '
    >
      <div className='flex justify-between items-center py-1'>
        <div className='flex gap-1 items-center content-center py-2'>
          {layoutMode == LayoutMode.Vertical && (
            <button className='ml-4' onClick={() => toggleSidebarOpen()}>
              <Icon name='menu' size={24} />
            </button>
          )}
          <h1>{title}</h1>
          {tabItems && (
            <div className='-my-3 px-4 pl-8'>
              <TopBarTabs
                tabItems={tabItems}
                initialActiveTabIndex={initialActiveTabIndex}
              ></TopBarTabs>
            </div>
          )}
        </div>

        <div className='Search'></div>

        <TopBarActions
          setLayoutMode={setLayoutMode}
          setColorMode={setColorMode}
          shellSettings={shellSettings}
          updateShellSettings={updateShellSettings}
          allowThemeCustomizing={allowThemeCustomizing}
          effectiveTheme={effectiveTheme}
          topBarElements={topBarElements}
          user={user}
        ></TopBarActions>
      </div>
    </header>
  )
}

export default TopBar
