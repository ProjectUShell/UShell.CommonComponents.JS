import { loadJson, saveJson } from '../../_Utilities/SafeStorage'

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
