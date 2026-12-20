import React, { forwardRef, useState } from 'react'
import { cx } from './controlStyles'
import { useControlA11y } from './FormField'

export interface SwitchProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange' | 'type' | 'value' | 'defaultValue'
> {
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  /** text beside the switch */
  label?: React.ReactNode
  description?: React.ReactNode
  /** label before (default: after) the switch */
  labelPosition?: 'start' | 'end'
  size?: 'small' | 'medium'
  className?: string
}

/**
 * On/off switch for settings that take effect immediately (unlike a checkbox in a form that is
 * saved later). Keyboard: Space / Enter.
 *
 * @example
 * <Switch label='Dark mode' checked={dark} onChange={setDark} />
 */
const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  {
    checked,
    defaultChecked = false,
    onChange,
    label,
    description,
    labelPosition = 'end',
    size = 'medium',
    className,
    id,
    disabled,
    ...rest
  },
  ref,
) {
  const a11y = useControlA11y({ id, disabled, 'aria-describedby': rest['aria-describedby'] })
  const [own, setOwn] = useState<boolean>(defaultChecked)
  const isOn: boolean = checked ?? own
  const descriptionId: string | undefined = description ? a11y.id + '-swdesc' : undefined
  const track: string = size == 'small' ? 'h-4 w-7' : 'h-5 w-9'
  const thumb: string = size == 'small' ? 'h-3 w-3' : 'h-4 w-4'
  const thumbOn: string = size == 'small' ? 'translate-x-3' : 'translate-x-4'
  const text = (label || description) && (
    <span className='flex flex-col'>
      {label && (
        <label
          htmlFor={a11y.id}
          className={cx(
            'cursor-pointer text-sm text-fg',
            a11y.disabled && 'cursor-not-allowed opacity-60',
          )}
        >
          {label}
        </label>
      )}
      {description && (
        <span id={descriptionId} className='text-xs text-fg-muted'>
          {description}
        </span>
      )}
    </span>
  )
  return (
    <div className={cx('inline-flex items-start gap-2', className)}>
      {labelPosition == 'start' && text}
      <button
        ref={ref}
        type='button'
        role='switch'
        id={a11y.id}
        aria-checked={isOn}
        disabled={a11y.disabled}
        className={cx(
          'relative mt-0.5 inline-flex shrink-0 items-center rounded-full border p-px transition-colors focus-visible:ushell-focus',
          track,
          isOn
            ? 'border-primary bg-primary hover:bg-primary-hover'
            : 'border-border-strong bg-input hover:bg-hover',
          a11y.disabled && 'cursor-not-allowed opacity-50',
        )}
        onClick={() => {
          if (checked === undefined) setOwn(!isOn)
          onChange?.(!isOn)
        }}
        {...rest}
        aria-describedby={[a11y.describedBy, descriptionId].filter(Boolean).join(' ') || undefined}
      >
        <span
          className={cx(
            'block rounded-full shadow-sm transition-transform',
            thumb,
            isOn ? cx(thumbOn, 'bg-primary-fg') : 'translate-x-0 bg-fg-muted',
          )}
        ></span>
      </button>
      {labelPosition == 'end' && text}
    </div>
  )
})

export default Switch
