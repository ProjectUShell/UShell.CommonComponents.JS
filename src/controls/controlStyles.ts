/**
 * Shared class names of the U-Shell controls. Everything is built from the semantic design tokens
 * (see theme.css / looks.css): look, primary color, density and dark mode apply automatically.
 */

/** joins class names, skipping empty values */
export function cx(...classNames: (string | false | null | undefined)[]): string {
  return classNames.filter(Boolean).join(' ')
}

export type ControlSize = 'small' | 'medium' | 'large'

/** height / padding / text of a control row (inputs, buttons, selects) */
export function controlSizeClassName(size: ControlSize = 'medium'): string {
  switch (size) {
    case 'small':
      return 'h-[calc(var(--us-control-height)-0.5rem)] px-[calc(var(--us-control-px)-0.25rem)] text-xs'
    case 'large':
      return 'h-[calc(var(--us-control-height)+0.5rem)] px-[calc(var(--us-control-px)+0.25rem)] text-base'
    default:
      return 'h-control px-control-x text-control'
  }
}

/** border widths of input frames: from the look (outlined or underlined), or a legacy styleType */
export function inputBorderWidthClassName(styleType?: number): string {
  // one shorthand declaration (top, left/right, bottom) - no ordering issues between utilities
  if (styleType === 0) return '[border-width:0_0_1px_0]'
  if (styleType === 1) return '[border-width:1px]'
  return '[border-width:var(--us-input-border-width)_var(--us-input-border-width)_var(--us-input-border-bottom-width)]'
}

/**
 * Frame of input-like controls (text, number, date, select): outlined or underlined depending on
 * the look. The frame shows the focus ring while the inner element has the focus.
 */
export function inputFrameClassName(options: {
  invalid?: boolean
  disabled?: boolean
  readOnly?: boolean
  size?: ControlSize
  multiline?: boolean
  /** @deprecated legacy override: 0 = underlined, 1 = outlined (default: the look decides) */
  styleType?: number
  /** replaces the background (legacy classNameBg props) */
  bgClassName?: string
}): string {
  const { invalid, disabled, readOnly, size, multiline, styleType, bgClassName } = options
  return cx(
    'flex w-full min-w-0 gap-1.5 rounded-control border-solid text-fg transition-colors',
    inputBorderWidthClassName(styleType),
    invalid ? 'border-danger' : 'border-input-border',
    bgClassName || (readOnly && !disabled ? 'bg-surface-sunken' : 'bg-input'),
    multiline
      ? 'items-start py-1.5 text-control px-control-x'
      : cx('items-center', controlSizeClassName(size)),
    disabled
      ? 'cursor-not-allowed opacity-60'
      : !readOnly && cx('hover:border-border-strong', invalid && 'hover:border-danger'),
    !disabled && 'focus-within:ushell-focus',
    invalid && !disabled && 'focus-within:outline-danger',
  )
}

/** the native element inside an input frame */
export const innerInputClassName: string =
  'min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-fg-subtle disabled:cursor-not-allowed'

/** text below a control (help or error) */
export function messageClassName(invalid?: boolean): string {
  return cx('text-xs', invalid ? 'text-danger' : 'text-fg-muted')
}

/** true if the class names set a width (then a control frame drops its default w-full) */
export function hasWidthClassName(className?: string): boolean {
  return !!className && /(^|\s)!?(w-|basis-|flex-1|flex-auto|flex-none)/.test(className)
}

/**
 * Class names of a control frame plus the className of the user: a width in className (e.g. 'w-56')
 * replaces the default full width of the frame (both are utilities: w-full would win otherwise).
 */
export function withOwnWidth(frameClassName: string, className?: string): string {
  if (!hasWidthClassName(className)) return frameClassName
  return frameClassName
    .split(' ')
    .filter((c) => c != 'w-full')
    .join(' ')
}
