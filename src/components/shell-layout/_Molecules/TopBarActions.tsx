import React from 'react'
import Popover from '../../../controls/Popover'
import { UShellThemeOptions } from '../../../theming/UShellTheme'
import { PageTemplate } from '../../../frame/pageTemplates'
import { LayoutMode, ColorMode, ShellSettings } from '../ShellSettings'
import { ShellUser, TopBarItem } from '../ShellMenu'
import AppearanceSettings from './AppearanceSettings'
import UserMenu, { TriggerButton } from './UserMenu'

/** small marker on a top bar button (count); nothing for 0, '' or undefined */
const Badge: React.FC<{ value: React.ReactNode }> = ({ value }) =>
  value === undefined || value === null || value === 0 || value === '' ? null : (
    <span
      aria-hidden='true'
      className='pointer-events-none absolute empty:hidden -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] leading-none font-semibold text-primary-fg ring-2 ring-[var(--us-surface)]'
    >
      {value}
    </span>
  )

/** one entry of the application: a button with menu (dropdown), a button (command) or own controls */
const TopBarEntry: React.FC<{ item: TopBarItem }> = ({ item }) => {
  const label: string =
    item.label ?? item.id.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ') // 'UsecaseInstanceDropdown' -> words
  // an element as badge (e.g. a live count) has no text for the name
  const badge: string =
    (typeof item.badge == 'number' && item.badge != 0) ||
    (typeof item.badge == 'string' && item.badge != '')
      ? ` (${item.badge})`
      : ''
  // older entries bring their own <button> as icon: only its content goes into ours
  const icon: React.ReactNode =
    React.isValidElement(item.icon) && item.icon.type == 'button'
      ? (item.icon.props as { children?: React.ReactNode }).children
      : item.icon
  const content = (
    <>
      <span className='flex items-center [&_svg]:size-[18px]'>{icon}</span>
      <Badge value={item.badge} />
    </>
  )
  if (item.dropdown)
    return (
      <Popover
        placement='bottom-end'
        unstyled
        content={(close) => (
          // a click on an entry of the menu closes it
          <div
            className='max-h-[70vh] min-w-56 overflow-auto rounded-panel border border-border bg-surface-raised text-fg shadow-overlay'
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('button, a, [role="menuitem"]')) close()
            }}
          >
            {item.dropdown}
          </div>
        )}
      >
        <TriggerButton label={label + badge} id={item.id}>
          {content}
        </TriggerButton>
      </Popover>
    )
  if (item.command)
    return (
      <TriggerButton label={label + badge} id={item.id} onClick={item.command}>
        {content}
      </TriggerButton>
    )
  // own controls (e.g. the application scope selectors)
  return (
    <div id={item.id} className='flex items-center'>
      {item.icon}
    </div>
  )
}

/**
 * Right side of the top bar: the entries of the application, then the avatar menu with dark mode,
 * appearance settings and signing in or out.
 */
const TopBarActions: React.FC<{
  /** without it the user cannot choose between vertical and horizontal */
  setLayoutMode?: (layoutMode: LayoutMode) => void
  setColorMode: (colorMode: ColorMode) => void
  shellSettings: ShellSettings
  updateShellSettings?: (changes: Partial<ShellSettings>) => void
  allowThemeCustomizing?: boolean
  effectiveTheme?: UShellThemeOptions
  topBarElements?: TopBarItem[]
  template?: PageTemplate
  /** users may choose the page template */
  setTemplate?: (template: PageTemplate) => void
  /** the signed-in user (avatar menu) */
  user?: ShellUser
}> = ({
  setLayoutMode,
  setColorMode,
  shellSettings,
  updateShellSettings,
  allowThemeCustomizing = true,
  effectiveTheme,
  topBarElements,
  template,
  setTemplate,
  user,
}) => {
  const hasAppearance: boolean =
    !!setLayoutMode || !!setTemplate || (!!updateShellSettings && allowThemeCustomizing)
  return (
    <div className='flex items-center gap-1 py-1'>
      {topBarElements?.map((e: TopBarItem, index: number) => (
        <TopBarEntry key={e.id || index} item={e} />
      ))}
      <UserMenu
        user={user}
        colorMode={shellSettings.colorMode}
        setColorMode={setColorMode}
        appearance={
          hasAppearance ? (
            <AppearanceSettings
              shellSettings={shellSettings}
              setColorMode={setColorMode}
              setLayoutMode={setLayoutMode}
              updateShellSettings={updateShellSettings}
              allowThemeCustomizing={allowThemeCustomizing}
              effectiveTheme={effectiveTheme}
              template={template}
              setTemplate={setTemplate}
            />
          ) : undefined
        }
      />
    </div>
  )
}

export default TopBarActions
