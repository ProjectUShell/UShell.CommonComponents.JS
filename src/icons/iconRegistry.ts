import type React from 'react'
import { iconAliases } from './iconAliases'
import { IconName, iconSet } from './iconSet'

/** a component (like the ones of lucide-react) or a finished svg element */
export type IconDefinition =
  | React.ComponentType<{
      className?: string
      style?: React.CSSProperties
      width?: number | string
      height?: number | string
      strokeWidth?: number | string
    }>
  | React.ReactElement

interface Registry {
  icons: { [name: string]: IconDefinition }
  version: number
  listeners: Set<() => void>
}

/**
 * Shell and modules bring their own copy of this package: the registry is on `globalThis`, so the menu of
 * the shell shows the icons a module registers.
 */
const registryKey = '__ushellIcons'
function registry(): Registry {
  const g = globalThis as any
  g[registryKey] ??= { icons: {}, version: 0, listeners: new Set() }
  return g[registryKey]
}

/**
 * Adds own icons, usable by name everywhere (`<Icon name>`, `iconKey` of commands). Icons that are already
 * on the screen appear as soon as they are registered. The names of the built-in set cannot be replaced.
 *
 * @example
 * registerIcons({ 'acme-policy': PolicyIcon, tractor: Tractor }) // import { Tractor } from 'lucide-react'
 */
export function registerIcons(icons: { [name: string]: IconDefinition }): void {
  const r: Registry = registry()
  Object.keys(icons).forEach((name) => {
    const key: string = name.trim().toLowerCase()
    if (Object.prototype.hasOwnProperty.call(iconSet, key))
      console.warn(`registerIcons: '${name}' is an icon of the built-in set and stays as it is`)
    else r.icons[key] = icons[name]
  })
  r.version++
  r.listeners.forEach((l) => l())
}

export function subscribeIcons(listener: () => void): () => void {
  const r: Registry = registry()
  r.listeners.add(listener)
  return () => r.listeners.delete(listener)
}
export const iconsVersion = (): number => registry().version

const own = <T>(map: { [k: string]: T }, key: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined

/**
 * Name in the built-in set for a name of another icon library: `fa-user`, `fa-solid fa-user`, `pi pi-user`,
 * `ChartLine`, the former names of `getIcon`. `undefined`: not in the set.
 */
export function resolveIconName(name: string | null | undefined): IconName | undefined {
  const text: string = (name ?? '').trim()
  if (!text) return undefined
  // "fa-solid fa-user fa-lg", "pi pi-user"
  const words: string[] = text.split(/\s+/)
  const prefixed: string | undefined = words.find(
    (w) =>
      /^(fa|pi)-/i.test(w) &&
      !/^fa-(solid|regular|light|thin|duotone|sharp|brands|fw|lg|sm|xs|\d+x|spin)$/i.test(w),
  )
  const plain: string = (prefixed ?? words[words.length - 1]).replace(/^(fa|pi)-/i, '')
  const lower: string = plain.toLowerCase()
  const kebab: string = plain
    .replace(/([a-z])([A-Z0-9])/g, '$1-$2')
    .replace(/([0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
  for (const key of [lower, kebab]) {
    // an own meaning of the other library goes first: "fa-table" is ours, "pi-times" is x
    if (own(iconSet, key)) return key as IconName
    const alias = own(iconAliases, key)
    if (alias) return alias
    // variants of the other libraries that only differ in fill or frame
    const base: string = key.replace(/-(alt|o|fill|filled|outline)$/, '')
    if (base != key && own(iconSet, base)) return base as IconName
    const baseAlias = own(iconAliases, base)
    if (baseAlias) return baseAlias
  }
  return undefined
}

/** an icon added with registerIcons */
export function registeredIcon(name: string): IconDefinition | undefined {
  return own(registry().icons, name.trim().toLowerCase())
}

/** whether there is an icon for this name (built-in, alias or registered) */
export function hasIcon(name: string | null | undefined): boolean {
  return !!name && (!!registeredIcon(name) || !!resolveIconName(name))
}

/** all names for `<Icon name>`: the built-in set and the registered ones */
export function getIconNames(): string[] {
  return [...Object.keys(iconSet), ...Object.keys(registry().icons)]
}
