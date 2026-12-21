import React, { isValidElement, useEffect, useSyncExternalStore } from 'react'
import { cx } from '../controls/controlStyles'
import {
  IconDefinition,
  iconsVersion,
  registeredIcon,
  resolveIconName,
  subscribeIcons,
} from './iconRegistry'
import { IconName, iconSet } from './iconSet'

export type IconSize = 'small' | 'medium' | 'large'

export interface IconProps {
  /**
   * name in the icon set (see the documentation), a registered name or a common name of Font Awesome or
   * PrimeIcons (`fa-user`, `pi pi-user`)
   */
  name: IconName | (string & {})
  /** small 14 px, medium 16 px (default), large 20 px, or a number in px */
  size?: IconSize | number
  /** default: about the same thickness in all sizes */
  strokeWidth?: number
  /** filled shape, e.g. a star that is set */
  filled?: boolean
  /** text for screen readers when the icon stands alone; without it the icon is decoration */
  label?: string
  /** shown when there is no icon with this name (default: nothing) */
  fallback?: React.ReactNode
  className?: string
  style?: React.CSSProperties
}

const pixels: { [s in IconSize]: number } = { small: 14, medium: 16, large: 20 }
const warned = new Set<string>()

/**
 * Icon by name, in the color of the text. Buttons and menus take it as `icon`.
 *
 * @example
 * <Button icon={<Icon name='save' />}>Save</Button>
 * <Icon name='triangle-alert' label='Overdue' className='text-warning' />
 */
const Icon: React.FC<IconProps> = (props) => {
  const { name, size = 'medium', strokeWidth, filled, label, className, style } = props
  const px: number = typeof size == 'number' ? size : pixels[size]
  const common = {
    width: px,
    height: px,
    strokeWidth: strokeWidth ?? (px <= 16 ? 2 : px <= 20 ? 1.75 : 1.5),
    className: cx('shrink-0', className),
    style,
    ...(filled ? { fill: 'currentColor' } : {}),
    ...(label
      ? { role: 'img', 'aria-label': label }
      : { 'aria-hidden': true as const, focusable: false as const }),
  }
  const Glyph = Object.prototype.hasOwnProperty.call(iconSet, name)
    ? iconSet[name as IconName]
    : undefined
  return Glyph ? <Glyph {...common} /> : <NamedIcon {...props} common={common} />
}

/** names that are not in the set itself: registered icons (also later) and aliases */
const NamedIcon: React.FC<IconProps & { common: any }> = ({ name, fallback, common }) => {
  useSyncExternalStore(subscribeIcons, iconsVersion, iconsVersion)
  const own: IconDefinition | undefined = registeredIcon(name)
  const alias: IconName | undefined = own ? undefined : resolveIconName(name)
  const missing: boolean = !own && !alias
  useEffect(() => {
    if (!missing || !name || warned.has(name)) return
    warned.add(name)
    console.warn(
      `There is no icon '${name}'. Names: documentation of ushell-common-components, own icons: registerIcons().`,
    )
  }, [missing, name])

  if (alias) {
    const Glyph = iconSet[alias]
    return <Glyph {...common} />
  }
  if (!own) return <>{fallback}</>
  if (isValidElement(own)) {
    const { width, height, className, style, strokeWidth, fill, focusable, ...rest } = common
    return (
      <span
        {...rest}
        className={cx('inline-flex [&>svg]:h-full [&>svg]:w-full', className)}
        style={{ width, height, ...style }}
      >
        {own}
      </span>
    )
  }
  const Own = own as React.ComponentType<any>
  return <Own {...common} />
}

export default Icon
