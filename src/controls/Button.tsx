import React, { forwardRef } from 'react'
import { ControlSize, controlSizeClassName, cx } from './controlStyles'
import Spinner from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'danger'

export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /**
   * primary: the one main action of a view (save, confirm) - secondary (default): further actions -
   * subtle: low-emphasis actions in toolbars, tables and dense areas - danger: destructive actions.
   */
  variant?: ButtonVariant
  size?: ControlSize
  /** icon element shown before the text (or after it, see iconPosition) */
  icon?: React.ReactNode
  iconPosition?: 'start' | 'end'
  /** shows a spinner, disables the button and sets aria-busy */
  loading?: boolean
  /** stretches the button to the width of its container */
  fullWidth?: boolean
  /** html type, default 'button' (not 'submit' as in plain html, to avoid accidental form submits) */
  type?: 'button' | 'submit' | 'reset'
}

const variantClassNames: { [v in ButtonVariant]: string } = {
  primary:
    'bg-primary text-primary-fg border border-transparent hover:bg-primary-hover active:bg-primary-active',
  secondary: 'bg-surface text-fg border border-border-strong hover:bg-hover active:bg-selected',
  subtle: 'bg-transparent text-fg border border-transparent hover:bg-hover active:bg-selected',
  danger:
    'bg-danger text-white border border-transparent hover:brightness-110 active:brightness-95',
}

/**
 * Button of the U-Shell design system.
 *
 * @example
 * <Button variant='primary' onClick={save}>Save</Button>
 * <Button icon={<TrashIcon />} variant='danger'>Delete</Button>
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'medium',
    icon,
    iconPosition = 'start',
    loading = false,
    fullWidth = false,
    type = 'button',
    disabled,
    className,
    children,
    ...rest
  },
  ref,
) {
  const isDisabled: boolean = !!disabled || loading
  const iconElement: React.ReactNode = loading ? (
    <Spinner size='small'></Spinner>
  ) : icon ? (
    <span className='flex h-4 w-4 shrink-0 items-center justify-center [&>svg]:h-4 [&>svg]:w-4'>
      {icon}
    </span>
  ) : null
  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-control font-medium',
        'transition-colors focus-visible:ushell-focus',
        controlSizeClassName(size),
        variantClassNames[variant],
        isDisabled && 'pointer-events-none opacity-50',
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {iconPosition == 'start' && iconElement}
      {children}
      {iconPosition == 'end' && iconElement}
    </button>
  )
})

export default Button
