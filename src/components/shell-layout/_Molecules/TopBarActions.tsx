import React from 'react'
import SettingsDropdown from './SettingsDropdown'
import { UShellThemeOptions } from '../../../theming/UShellTheme'
import { PageTemplate } from '../../../frame/pageTemplates'
import { LayoutMode, ColorMode, ShellSettings } from '../ShellSettings'
import { TopBarItem } from '../ShellMenu'
import Dropdown from '../../../_Atoms/Dropdown'

/** right side of the top bar: the entries of the application and the settings */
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
}) => {
  const [dropdownOpen, setDropdownOpen] = React.useState(
    topBarElements ? topBarElements.map(() => false) : [],
  )
  const [settingsOpen, setSettingsOpen] = React.useState(false)

  return (
    <div className='flex items-center gap-1 justify-between py-1'>
      {topBarElements &&
        topBarElements!.map((e: TopBarItem, index: number) => (
          <div className='items-center flex flex-row' key={index} id={e.id}>
            {/* the dropdown is rendered next to the button (not inside it): its content may contain buttons */}
            <button
              type='button'
              className='p-2 font-normal h-auto rounded-sm 
                hover:bg-hover'
              aria-haspopup={e.dropdown ? 'true' : undefined}
              aria-expanded={e.dropdown ? !!dropdownOpen[index] : undefined}
              onClick={
                e.dropdown
                  ? () => {
                      const newDropdownOpen = [...dropdownOpen]
                      newDropdownOpen[index] = !dropdownOpen[index]
                      setDropdownOpen(newDropdownOpen)
                    }
                  : e.command
              }
            >
              <div className='flex items-center'>{e.icon}</div>
            </button>
            {e.dropdown && dropdownOpen[index] && (
              <Dropdown
                refId={e.id}
                setIsOpen={() => {
                  const newDropdownOpen = [...dropdownOpen]
                  newDropdownOpen[index] = false
                  setDropdownOpen(newDropdownOpen)
                }}
              >
                {/* a click inside the dropdown closes it (as before, when the click bubbled to the button) */}
                <div
                  onClick={() => {
                    const newDropdownOpen = [...dropdownOpen]
                    newDropdownOpen[index] = false
                    setDropdownOpen(newDropdownOpen)
                  }}
                >
                  {e.dropdown}
                </div>
              </Dropdown>
            )}
          </div>
        ))}
      <div className='items-center flex flex-row'>
        <SettingsDropdown
          shellSettings={shellSettings}
          setLayoutMode={setLayoutMode}
          setColorMode={setColorMode}
          updateShellSettings={updateShellSettings}
          allowThemeCustomizing={allowThemeCustomizing}
          effectiveTheme={effectiveTheme}
          template={template}
          setTemplate={setTemplate}
          setIsOpen={(o) => setSettingsOpen(o)}
          isOpen={settingsOpen}
          buttonClassName='p-2 font-normal h-auto rounded-sm flex items-center
                hover:bg-hover'
        ></SettingsDropdown>
      </div>
    </div>
  )
}

export default TopBarActions
