import { loadJson, safeGetItem, saveJson } from '../../_Utilities/SafeStorage'
import { UShellDensity, UShellLook } from '../../theming/UShellTheme'
import type { PageTemplate } from '../../frame/pageTemplates'

export enum LayoutMode {
  Vertical = 0,
  Horizontal = 1,
}

export enum ColorMode {
  Light = 0,
  Dark = 1,
}

export interface ShellSettings {
  colorMode: ColorMode
  layoutMode: LayoutMode
  /** user's choice of the look (undefined = default of the product / 'business') */
  look?: UShellLook
  /** user's choice of the density (undefined = default of the product / 'normal') */
  density?: UShellDensity
  /** user's choice of the primary color (undefined = default of the product / blue) */
  primaryColor?: string
  /** user's choice of the page template, only used when the product allows it (allowTemplateChange) */
  template?: PageTemplate
}

function defaultShellSettings(): ShellSettings {
  return {
    colorMode: ColorMode.Light,
    layoutMode: LayoutMode.Vertical,
  }
}

/** Loads the shell settings; falls back to defaults when storage is missing, corrupt or not accessible. */
export function loadShellSettings(): ShellSettings {
  const stored = loadJson<Partial<ShellSettings> | null>('ShellSettings', null)
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
    return defaultShellSettings()
  }
  return { ...defaultShellSettings(), ...stored }
}

export function saveShellSettings(shellSettings: ShellSettings) {
  saveJson('ShellSettings', shellSettings)
}

/** true if the user has saved shell settings (otherwise product defaults may apply) */
export function hasStoredShellSettings(): boolean {
  return safeGetItem('ShellSettings') !== null
}
