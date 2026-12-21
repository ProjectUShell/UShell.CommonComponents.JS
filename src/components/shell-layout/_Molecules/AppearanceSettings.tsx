import React, { useId } from 'react'
import { cx } from '../../../controls/controlStyles'
import PageTemplatePreview from '../../../frame/PageTemplatePreview'
import { PageTemplate, pageTemplates } from '../../../frame/pageTemplates'
import {
  defaultUShellPrimaryColor,
  getAppliedUShellTheme,
  UShellLook,
  ushellLooks,
  ushellPrimaryColors,
  UShellThemeOptions,
} from '../../../theming/UShellTheme'
import { ColorMode, LayoutMode, ShellSettings } from '../ShellSettings'

/** one option of a radio group as a card, optionally with a picture */
const Choice: React.FC<{
  name: string
  label: string
  description?: string
  checked: boolean
  onChange: () => void
  picture?: React.ReactNode
}> = ({ name, label, description, checked, onChange, picture }) => {
  const descriptionId: string = useId()
  return (
    // a click on the picture chooses as well; the label holds only radio and text (its name)
    <div
      onClick={onChange}
      className={cx(
        'flex cursor-pointer flex-col gap-1 rounded-panel border-2 p-1.5 transition-colors',
        'has-[:focus-visible]:ushell-focus',
        checked ? 'border-primary bg-primary-subtle' : 'border-border hover:bg-hover',
      )}
    >
      {picture}
      <label className='flex cursor-pointer items-center gap-2 px-0.5 text-sm font-semibold'>
        <input
          type='radio'
          name={name}
          checked={checked}
          onChange={onChange}
          aria-describedby={description ? descriptionId : undefined}
          className='accent-[var(--us-primary)]'
        />
        {label}
      </label>
      {description && (
        <span id={descriptionId} className='px-0.5 text-xs text-fg-muted'>
          {description}
        </span>
      )}
    </div>
  )
}

const Group: React.FC<{ title: string; children: React.ReactNode; columns?: 1 | 2 }> = ({
  title,
  children,
  columns = 2,
}) => (
  <fieldset className='m-0 flex flex-col gap-2 border-0 p-0'>
    <legend className='mb-2 p-0 text-sm font-semibold'>{title}</legend>
    <div className={cx('grid gap-2', columns == 2 ? 'grid-cols-2' : 'grid-cols-1')}>{children}</div>
  </fieldset>
)

/**
 * The appearance a user may choose in the shell: color mode, menu layout or page template, look,
 * primary color and density. Pictures show templates and looks.
 */
const AppearanceSettings: React.FC<{
  shellSettings: ShellSettings
  setColorMode: (colorMode: ColorMode) => void
  /** without it the choice between vertical and horizontal is hidden */
  setLayoutMode?: (layoutMode: LayoutMode) => void
  /** without it look, color and density are hidden */
  updateShellSettings?: (changes: Partial<ShellSettings>) => void
  allowThemeCustomizing?: boolean
  effectiveTheme?: UShellThemeOptions
  template?: PageTemplate
  /** without it the choice of the page template is hidden */
  setTemplate?: (template: PageTemplate) => void
}> = ({
  shellSettings,
  setColorMode,
  setLayoutMode,
  updateShellSettings,
  allowThemeCustomizing = true,
  effectiveTheme,
  template,
  setTemplate,
}) => {
  const showTheme: boolean = !!updateShellSettings && allowThemeCustomizing
  const applied: UShellThemeOptions = effectiveTheme ?? getAppliedUShellTheme()
  const look: UShellLook = applied.look ?? 'business'
  const density = applied.density ?? 'normal'
  const primaryColor: string = (applied.primaryColor ?? defaultUShellPrimaryColor).toLowerCase()
  const pictureTemplate: PageTemplate = template ?? 'classic'

  return (
    <div className='flex flex-col gap-6'>
      <Group title='Color mode'>
        <Choice
          name='ushell-color-mode'
          label='Light'
          checked={shellSettings.colorMode != ColorMode.Dark}
          onChange={() => setColorMode(ColorMode.Light)}
        />
        <Choice
          name='ushell-color-mode'
          label='Dark'
          checked={shellSettings.colorMode == ColorMode.Dark}
          onChange={() => setColorMode(ColorMode.Dark)}
        />
      </Group>
      {setLayoutMode && (
        <Group title='Menu'>
          <Choice
            name='ushell-layout-mode'
            label='On the left'
            checked={shellSettings.layoutMode != LayoutMode.Horizontal}
            onChange={() => setLayoutMode(LayoutMode.Vertical)}
          />
          <Choice
            name='ushell-layout-mode'
            label='At the top'
            checked={shellSettings.layoutMode == LayoutMode.Horizontal}
            onChange={() => setLayoutMode(LayoutMode.Horizontal)}
          />
        </Group>
      )}
      {setTemplate && (
        <Group title='Page template'>
          {pageTemplates.map((t) => (
            <Choice
              key={t.id}
              name='ushell-template'
              label={t.label}
              checked={template == t.id}
              onChange={() => setTemplate(t.id)}
              picture={<PageTemplatePreview template={t.id} look={look} />}
            />
          ))}
        </Group>
      )}
      {showTheme && (
        <>
          <Group title='Look'>
            {ushellLooks.map((l) => (
              <Choice
                key={l.id}
                name='ushell-look'
                label={l.label}
                checked={look == l.id}
                onChange={() => updateShellSettings!({ look: l.id })}
                picture={<PageTemplatePreview template={pictureTemplate} look={l.id} />}
              />
            ))}
          </Group>
          <fieldset className='m-0 flex flex-col gap-2 border-0 p-0'>
            <legend className='mb-2 p-0 text-sm font-semibold'>Primary color</legend>
            <div className='flex flex-wrap items-center gap-2'>
              {ushellPrimaryColors.map((c) => (
                <button
                  key={c.value}
                  type='button'
                  title={c.label}
                  aria-label={c.label}
                  aria-pressed={primaryColor == c.value}
                  onClick={() => updateShellSettings!({ primaryColor: c.value })}
                  className={cx(
                    'size-7 rounded-full border-2 focus-visible:ushell-focus',
                    primaryColor == c.value ? 'border-fg' : 'border-transparent',
                  )}
                  style={{ backgroundColor: c.value }}
                />
              ))}
              <input
                type='color'
                aria-label='Own color'
                title='Own color'
                value={/^#[0-9a-f]{6}$/.test(primaryColor) ? primaryColor : '#0f6cbd'}
                onChange={(e) => updateShellSettings!({ primaryColor: e.target.value })}
                className='size-8 cursor-pointer rounded-control border border-border bg-surface p-0.5'
              />
            </div>
          </fieldset>
          <Group title='Density'>
            <Choice
              name='ushell-density'
              label='Normal'
              checked={density != 'compact'}
              onChange={() => updateShellSettings!({ density: 'normal' })}
            />
            <Choice
              name='ushell-density'
              label='Compact'
              checked={density == 'compact'}
              onChange={() => updateShellSettings!({ density: 'compact' })}
            />
          </Group>
          <button
            type='button'
            className='self-start rounded-control px-1 text-sm text-primary-text hover:underline focus-visible:ushell-focus'
            onClick={() =>
              updateShellSettings!({ look: undefined, density: undefined, primaryColor: undefined })
            }
          >
            Reset to product defaults
          </button>
        </>
      )}
    </div>
  )
}

export default AppearanceSettings
