/*
 * Runtime theming of U-Shell: look, primary color, density and color mode.
 * The values are CSS variables / attributes defined in src/styles/theme.css; nothing is rebuilt.
 */

import type { PageTemplate, PageTemplateOptions } from '../frame/pageTemplates'

/** Look presets (only tokens differ: colors, radius, density, shadows, borders, font). */
export type UShellLook = 'business' | 'dense' | 'minimal' | 'soft' | 'modern' | 'elegant' | 'vivid'
export type UShellDensity = 'normal' | 'compact'
export type UShellColorMode = 'light' | 'dark'

export const ushellLooks: { id: UShellLook; label: string; description: string }[] = [
  { id: 'business', label: 'Business', description: 'Clear and calm, outlined fields (default)' },
  {
    id: 'dense',
    label: 'Dense',
    description: 'Compact and square, underlined fields - for data-heavy masks',
  },
  { id: 'minimal', label: 'Minimal', description: 'Few borders, hairlines, quiet colors' },
  { id: 'soft', label: 'Soft', description: 'Airy, rounded corners, soft shadows' },
  {
    id: 'modern',
    label: 'Modern',
    description: 'Dark navigation and top bar, large radii (fully with page templates)',
  },
  {
    id: 'elegant',
    label: 'Elegant',
    description: 'Warm colors, much space, serif headings',
  },
  {
    id: 'vivid',
    label: 'Vivid',
    description: 'Top bar in the primary color, tinted navigation (fully with page templates)',
  },
]

/** Proposed primary colors (any CSS color is allowed). */
export const ushellPrimaryColors: { label: string; value: string }[] = [
  { label: 'Blue', value: '#0f6cbd' },
  { label: 'Teal', value: '#0e7c7b' },
  { label: 'Green', value: '#107c41' },
  { label: 'Purple', value: '#6b3fc7' },
  { label: 'Magenta', value: '#b4009e' },
  { label: 'Red', value: '#c50f1f' },
  { label: 'Orange', value: '#ca5010' },
  { label: 'Graphite', value: '#4f5b66' },
]

export const defaultUShellPrimaryColor = '#0f6cbd'

export interface UShellThemeOptions {
  look?: UShellLook
  /** any CSS color; all shades (hover, subtle, dark mode) are derived from it */
  primaryColor?: string
  density?: UShellDensity
  colorMode?: UShellColorMode
}

/**
 * Corporate identity of a product, referenced by `ciDescriptionUrl` of the portfolio (JSON file).
 * Defines the defaults of the theme; users may change them in the shell settings unless
 * `allowUserCustomizing` is false.
 */
export interface UShellCiDescription extends UShellThemeOptions {
  /** default true */
  allowUserCustomizing?: boolean
  logoUrlLight?: string
  logoUrlDark?: string
  /** structure of the page (see pageTemplates); without it the user chooses vertical or horizontal */
  template?: PageTemplate
  templateOptions?: PageTemplateOptions
  /** users may choose another page template in the settings; default false */
  allowTemplateChange?: boolean
}

const lookIds: string[] = ushellLooks.map((l) => l.id)

export function isUShellLook(value: any): value is UShellLook {
  return typeof value == 'string' && lookIds.includes(value)
}

/** true if the browser understands the value as a color (invalid values are ignored). */
export function isValidCssColor(value: any): boolean {
  if (typeof value != 'string' || value.trim() == '') return false
  if (typeof CSS == 'undefined' || typeof CSS.supports != 'function') return true
  return CSS.supports('color', value)
}

/**
 * Applies look, primary color, density and color mode to an element (default: <html>), so that
 * everything below - including dialogs and notifications rendered into the body - follows it.
 * Options that are undefined are left unchanged.
 */
export function applyUShellTheme(options: UShellThemeOptions, target?: HTMLElement): void {
  if (typeof document == 'undefined') return
  const element: HTMLElement = target ?? document.documentElement
  if (options.look !== undefined) {
    element.setAttribute('data-ushell-look', isUShellLook(options.look) ? options.look : 'business')
  }
  if (options.density !== undefined) {
    element.setAttribute('data-ushell-density', options.density == 'compact' ? 'compact' : 'normal')
  }
  if (options.primaryColor !== undefined) {
    if (options.primaryColor && isValidCssColor(options.primaryColor)) {
      element.style.setProperty('--ushell-primary', options.primaryColor)
    } else {
      element.style.removeProperty('--ushell-primary')
    }
  }
  if (options.colorMode !== undefined) {
    element.classList.toggle('dark', options.colorMode == 'dark')
  }
}

/** Reads the theme currently applied to an element (default: <html>). */
export function getAppliedUShellTheme(target?: HTMLElement): UShellThemeOptions {
  if (typeof document == 'undefined') return {}
  const element: HTMLElement = target ?? document.documentElement
  const look = element.getAttribute('data-ushell-look')
  return {
    look: isUShellLook(look) ? look : 'business',
    density: element.getAttribute('data-ushell-density') == 'compact' ? 'compact' : 'normal',
    primaryColor: element.style.getPropertyValue('--ushell-primary') || defaultUShellPrimaryColor,
    colorMode: element.classList.contains('dark') ? 'dark' : 'light',
  }
}

/**
 * Merges the CI defaults of the product with the user's choice: user values win unless the CI
 * forbids customizing.
 */
export function resolveUShellTheme(
  ci: UShellCiDescription | null | undefined,
  user: UShellThemeOptions | null | undefined,
): UShellThemeOptions {
  const defaults: UShellThemeOptions = {
    look: 'business',
    primaryColor: defaultUShellPrimaryColor,
    density: 'normal',
    colorMode: 'light',
  }
  const fromCi: UShellThemeOptions = {
    look: isUShellLook(ci?.look) ? ci!.look : undefined,
    primaryColor: isValidCssColor(ci?.primaryColor) ? ci!.primaryColor : undefined,
    density: ci?.density,
    colorMode: ci?.colorMode,
  }
  const allowUser: boolean = ci?.allowUserCustomizing !== false
  const fromUser: UShellThemeOptions = allowUser
    ? {
        look: isUShellLook(user?.look) ? user!.look : undefined,
        primaryColor: isValidCssColor(user?.primaryColor) ? user!.primaryColor : undefined,
        density: user?.density,
        colorMode: user?.colorMode,
      }
    : { colorMode: user?.colorMode }
  const result: UShellThemeOptions = { ...defaults }
  for (const source of [fromCi, fromUser]) {
    ;(Object.keys(source) as (keyof UShellThemeOptions)[]).forEach((k) => {
      if (source[k] !== undefined && source[k] !== null) (result as any)[k] = source[k]
    })
  }
  return result
}
