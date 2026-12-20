import React, { forwardRef } from 'react'
import { ButtonVariant } from './Button'
import { ControlSize, cx } from './controlStyles'
import Tooltip from './Tooltip'

export interface IconButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'type'
> {
  /** the icon (svg element) */
  icon: React.ReactNode
  /** accessible name; also shown as tooltip unless showTooltip is false */
  label: string
  variant?: ButtonVariant
  size?: ControlSize
  showTooltip?: boolean
  /** marks a toggle button as pressed (aria-pressed) and highlights it */
  pressed?: boolean
  type?: 'button' | 'submit' | 'reset'
}

const variantClassNames: { [v in ButtonVariant]: string } = {
  primary: 'bg-primary text-primary-fg hover:bg-primary-hover active:bg-primary-active',
  secondary: 'bg-surface text-fg border border-border-strong hover:bg-hover active:bg-selected',
  subtle: 'bg-transparent text-fg-muted hover:bg-hover hover:text-fg active:bg-selected',
  danger: 'bg-transparent text-danger hover:bg-danger-subtle',
}

/**
 * Square button that only shows an icon, e.g. in toolbars and table rows. The label is required:
 * it is the accessible name and the tooltip.
 *
 * @example
 * <IconButton icon={<TrashIcon />} label='Delete' variant='danger' onClick={remove} />
 */
const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    icon,
    label,
    variant = 'subtle',
    size = 'medium',
    showTooltip = true,
    pressed,
    type = 'button',
    disabled,
    className,
    ...rest
  },
  ref,
) {
  const sizeClass: string =
    size == 'small'
      ? 'h-[calc(var(--us-control-height)-0.5rem)] w-[calc(var(--us-control-height)-0.5rem)] [&_svg]:h-3.5 [&_svg]:w-3.5'
      : size == 'large'
        ? 'h-[calc(var(--us-control-height)+0.5rem)] w-[calc(var(--us-control-height)+0.5rem)] [&_svg]:h-5 [&_svg]:w-5'
        : 'h-control w-[var(--us-control-height)] [&_svg]:h-4 [&_svg]:w-4'
  const button = (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-control transition-colors focus-visible:ushell-focus',
        sizeClass,
        variantClassNames[variant],
        pressed && 'bg-selected text-fg',
        disabled && 'pointer-events-none opacity-50',
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  )
  return showTooltip && !disabled ? <Tooltip content={label}>{button}</Tooltip> : button
})

export default IconButton
