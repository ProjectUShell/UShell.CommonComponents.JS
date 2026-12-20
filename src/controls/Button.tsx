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
  /**
   * renders a link (`<a>`) that looks like a button - for navigation (open a page, download a file),
   * not for actions. Disabled / loading links are not followable (no href, aria-disabled).
   */
  href?: string
  /** with href: e.g. '_blank' (then rel defaults to 'noopener noreferrer') */
  target?: string
  rel?: string
  /** with href: download the target instead of opening it (optionally with a file name) */
  download?: boolean | string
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
 * <Button href='/reports/2026.pdf' download>Download report</Button>
 */
const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(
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
    href,
    target,
    rel,
    download,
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
  const classNames: string = cx(
    'inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-control font-medium',
    'no-underline transition-colors focus-visible:ushell-focus',
    controlSizeClassName(size),
    variantClassNames[variant],
    isDisabled && 'pointer-events-none opacity-50',
    fullWidth && 'w-full',
    className,
  )
  const content = (
    <>
      {iconPosition == 'start' && iconElement}
      {children}
      {iconPosition == 'end' && iconElement}
    </>
  )
  if (href !== undefined) {
    return (
      <a
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={isDisabled ? undefined : href}
        target={target}
        rel={rel ?? (target == '_blank' ? 'noopener noreferrer' : undefined)}
        download={download === true ? '' : download || undefined}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        tabIndex={isDisabled ? -1 : undefined}
        className={classNames}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </a>
    )
  }
  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={classNames}
      {...rest}
    >
      {content}
    </button>
  )
})

export default Button
