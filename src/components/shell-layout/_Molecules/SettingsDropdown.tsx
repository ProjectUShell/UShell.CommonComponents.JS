import React from 'react'
import Dropdown from '../../../_Atoms/Dropdown'
import RadioGroup from '../_Atoms/RadioGroup'
import { ColorMode, LayoutMode, ShellSettings } from '../ShellSettings'
import CogWheelIcon from '../_Icons/CogWheelIcon'
import {
  defaultUShellPrimaryColor,
  getAppliedUShellTheme,
  ushellLooks,
  ushellPrimaryColors,
  UShellThemeOptions,
} from '../../../theming/UShellTheme'
import { PageTemplate, pageTemplates } from '../../../frame/pageTemplates'

const SettingsDropdown: React.FC<{
  /** without it the choice between vertical and horizontal is hidden */
  setLayoutMode?: (layoutMode: LayoutMode) => void
  setColorMode: (colorMode: ColorMode) => void
  shellSettings: ShellSettings
  isOpen: boolean
  setIsOpen?: (o: boolean) => void
  /** additional classes for the cog wheel button */
  buttonClassName?: string
  /** changes several settings at once; without it the look/color/density section is hidden */
  updateShellSettings?: (changes: Partial<ShellSettings>) => void
  /** false hides the look/color/density section (the product prescribes them) */
  allowThemeCustomizing?: boolean
  /** look/density/primary color currently in effect (else read from <html>) */
  effectiveTheme?: UShellThemeOptions
  /** page template in effect */
  template?: PageTemplate
  /** without it the choice of the page template is hidden */
  setTemplate?: (template: PageTemplate) => void
}> = ({
  setLayoutMode,
  setColorMode,
  shellSettings,
  isOpen,
  setIsOpen,
  buttonClassName,
  updateShellSettings,
  allowThemeCustomizing = true,
  effectiveTheme,
  template,
  setTemplate,
}) => {
  const showTheme: boolean = !!updateShellSettings && allowThemeCustomizing
  // effective values (user choice or product default currently applied to <html>)
  const applied: UShellThemeOptions =
    effectiveTheme ?? (isOpen && showTheme ? getAppliedUShellTheme() : {})
  const look = applied.look ?? 'business'
  const density = applied.density ?? 'normal'
  const primaryColor = (applied.primaryColor ?? defaultUShellPrimaryColor).toLowerCase()

  return (
    <>
      <button
        type='button'
        id='UShell_Settings_Button'
        aria-label='Settings'
        aria-haspopup='true'
        aria-expanded={isOpen}
        className={`align-middle ${buttonClassName || ''}`}
        onClick={() => setIsOpen && setIsOpen(!isOpen)}
      >
        <CogWheelIcon size={1.2}></CogWheelIcon>
      </button>
      {isOpen && (
        <Dropdown refId='UShell_Settings_Button' setIsOpen={setIsOpen} rightOffset={1}>
          <div
            className='bg-surface-raised text-fg shadow-overlay p-3 rounded-panel border border-border mt-2
              w-72 flex flex-col gap-4'
          >
            {setLayoutMode && (
              <RadioGroup
                value={shellSettings.layoutMode}
                key={0}
                labelText='Layout Mode'
                options={[<div key={1}>Vertical</div>, <div key={2}>Horizontal</div>]}
                onChange={(index) => {
                  switch (index) {
                    case 0:
                      setLayoutMode(LayoutMode.Vertical)
                      break
                    case 1:
                      setLayoutMode(LayoutMode.Horizontal)
                      break
                  }
                }}
              ></RadioGroup>
            )}
            <RadioGroup
              labelText='Color Mode'
              value={shellSettings.colorMode}
              key={1}
              options={[<div key={1}>Light</div>, <div key={2}>Dark</div>]}
              onChange={(index) => {
                switch (index) {
                  case 0:
                    setColorMode(ColorMode.Light)
                    break
                  case 1:
                    setColorMode(ColorMode.Dark)
                    break
                }
              }}
            ></RadioGroup>
            {setTemplate && (
              <fieldset>
                <legend className='block mb-2 font-semibold'>Page template</legend>
                <div className='grid grid-cols-2 gap-1' role='radiogroup' aria-label='Page template'>
                  {pageTemplates.map((t) => (
                    <button
                      key={t.id}
                      type='button'
                      role='radio'
                      aria-checked={template == t.id}
                      title={t.description}
                      onClick={() => setTemplate(t.id)}
                      className={`px-2 py-1 text-sm text-left rounded-control border ${
                        template == t.id
                          ? 'border-primary bg-primary-subtle text-primary-text'
                          : 'border-border hover:bg-hover'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {showTheme && (
              <>
                <fieldset>
                  <legend className='block mb-2 font-semibold'>Look</legend>
                  <div className='grid grid-cols-2 gap-1' role='radiogroup' aria-label='Look'>
                    {ushellLooks.map((l) => (
                      <button
                        key={l.id}
                        type='button'
                        role='radio'
                        aria-checked={look == l.id}
                        title={l.description}
                        onClick={() => updateShellSettings!({ look: l.id })}
                        className={`px-2 py-1 text-sm text-left rounded-control border ${
                          look == l.id
                            ? 'border-primary bg-primary-subtle text-primary-text'
                            : 'border-border hover:bg-hover'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className='block mb-2 font-semibold'>Primary color</legend>
                  <div className='flex flex-wrap items-center gap-1.5'>
                    {ushellPrimaryColors.map((c) => (
                      <button
                        key={c.value}
                        type='button'
                        title={c.label}
                        aria-label={c.label}
                        aria-pressed={primaryColor == c.value}
                        onClick={() => updateShellSettings!({ primaryColor: c.value })}
                        className={`w-6 h-6 rounded-full border-2 ${
                          primaryColor == c.value ? 'border-fg' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c.value }}
                      ></button>
                    ))}
                    <label
                      className='w-6 h-6 rounded-full border border-border-strong overflow-hidden cursor-pointer relative'
                      title='Custom color'
                    >
                      <span className='sr-only'>Custom color</span>
                      <input
                        type='color'
                        value={/^#[0-9a-f]{6}$/.test(primaryColor) ? primaryColor : '#0f6cbd'}
                        onChange={(e) => updateShellSettings!({ primaryColor: e.target.value })}
                        className='absolute -inset-2 w-10 h-10 cursor-pointer'
                      ></input>
                    </label>
                  </div>
                </fieldset>
                <RadioGroup
                  labelText='Density'
                  value={density == 'compact' ? 1 : 0}
                  key={2}
                  options={[<div key={1}>Normal</div>, <div key={2}>Compact</div>]}
                  onChange={(index) =>
                    updateShellSettings!({ density: index == 1 ? 'compact' : 'normal' })
                  }
                ></RadioGroup>
                <button
                  type='button'
                  className='text-sm text-primary-text hover:underline self-start'
                  onClick={() =>
                    updateShellSettings!({
                      look: undefined,
                      density: undefined,
                      primaryColor: undefined,
                    })
                  }
                >
                  Reset to product defaults
                </button>
              </>
            )}
          </div>
        </Dropdown>
      )}
    </>
  )
}

export default SettingsDropdown
