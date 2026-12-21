import React from 'react'
import { IconName, iconSet } from './iconSet'

export interface LegacyIconProps {
  /** degrees */
  rotate?: number
  size?: number
  strokeWidth?: number
  className?: string
}

/**
 * The former icon files (`_Icons/*`) are shells: same props, the drawing comes from the icon set.
 * `unit`: what `size` meant in the former file - rem, steps of 0.25rem, or nothing (always 1.5rem).
 */
export function legacyIcon(
  name: IconName,
  unit: 'rem' | 'step' | 'fixed' = 'rem',
  defaultSize: number = unit == 'step' ? 6 : 1.5,
  defaultStrokeWidth: number = 1.5,
): React.FC<LegacyIconProps> {
  const Glyph = iconSet[name]
  const Shell: React.FC<LegacyIconProps> = ({
    rotate,
    size = defaultSize,
    strokeWidth = defaultStrokeWidth,
    className,
  }) => {
    const rem: number = unit == 'fixed' ? defaultSize : unit == 'step' ? size / 4 : size
    return (
      <Glyph
        width={`${rem}rem`}
        height={`${rem}rem`}
        strokeWidth={strokeWidth}
        className={('shrink-0 transition-all ' + (className ?? '')).trim()}
        style={rotate ? { rotate: `${rotate}deg` } : undefined}
        aria-hidden
      />
    )
  }
  Shell.displayName = `LegacyIcon(${name})`
  return Shell
}
