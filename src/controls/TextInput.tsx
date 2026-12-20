import React, { forwardRef, useRef, useState } from 'react'
import { useMergeRefs } from '@floating-ui/react'
import {
  ControlSize,
  cx,
  innerInputClassName,
  inputFrameClassName,
  withOwnWidth,
} from './controlStyles'
import { useControlA11y } from './FormField'

export interface TextInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size' | 'onChange' | 'value' | 'defaultValue' | 'prefix'
> {
  value?: string
  defaultValue?: string
  /** called with the new text (and the native event) */
  onChange?: (value: string, event?: React.ChangeEvent<HTMLInputElement>) => void
  size?: ControlSize
  invalid?: boolean
  /** element or text before the input, e.g. an icon or a currency symbol */
  prefix?: React.ReactNode
  /** element or text after the input, e.g. a unit */
  suffix?: React.ReactNode
  /** shows a clear button when there is a value; onChange('') is called */
  clearable?: boolean
  /** class names of the frame (the visible box) */
  className?: string
  /** class names of the native input element */
  inputClassName?: string
  /** @deprecated legacy override for the shells of old components: 0 underlined, 1 outlined */
  legacyStyleType?: number
  /** @deprecated legacy override for the shells of old components: background classes */
  legacyBgClassName?: string
}

/**
 * Single-line text input. Works controlled (value + onChange) or uncontrolled (defaultValue).
 *
 * @example
 * <TextInput value={name} onChange={setName} placeholder='Last name' clearable />
 */
const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  {
    value,
    defaultValue,
    onChange,
    size = 'medium',
    invalid,
    prefix,
    suffix,
    clearable = false,
    className,
    inputClassName,
    type = 'text',
    id,
    required,
    disabled,
    readOnly,
    legacyStyleType,
    legacyBgClassName,
    ...rest
  },
  ref,
) {
  const a11y = useControlA11y({
    id,
    invalid,
    required,
    disabled,
    'aria-describedby': rest['aria-describedby'],
  })
  const innerRef = useRef<HTMLInputElement>(null)
  const mergedRef = useMergeRefs([ref, innerRef])
  // uncontrolled: track whether the field has text, so the clear button appears and disappears
  const [hasInnerText, setHasInnerText] = useState<boolean>(!!defaultValue)
  const showClear: boolean =
    clearable && !a11y.disabled && !readOnly && (value !== undefined ? !!value : hasInnerText)
  return (
    <div
      className={withOwnWidth(
        cx(
          inputFrameClassName({
            invalid: a11y.invalid,
            disabled: a11y.disabled,
            readOnly,
            size,
            styleType: legacyStyleType,
            bgClassName: legacyBgClassName,
          }),
          className,
        ),
        className,
      )}
      onMouseDown={(e) => {
        // clicks on prefix/suffix focus the input
        if (e.target != innerRef.current && !(e.target as HTMLElement).closest('button')) {
          e.preventDefault()
          innerRef.current?.focus()
        }
      }}
    >
      {prefix !== undefined && (
        <span className='flex shrink-0 items-center text-fg-muted'>{prefix}</span>
      )}
      <input
        ref={mergedRef}
        type={type}
        id={a11y.id}
        value={value}
        defaultValue={defaultValue}
        required={a11y.required}
        disabled={a11y.disabled}
        readOnly={readOnly}
        aria-invalid={a11y.invalid || undefined}
        className={cx(innerInputClassName, 'h-full', inputClassName)}
        onChange={(e) => {
          if (value === undefined) setHasInnerText(e.target.value != '')
          onChange?.(e.target.value, e)
        }}
        {...rest}
        aria-describedby={a11y.describedBy}
      ></input>
      {showClear && (
        <button
          type='button'
          aria-label='Clear'
          tabIndex={-1}
          className='flex shrink-0 items-center rounded-control p-0.5 text-fg-subtle hover:bg-hover hover:text-fg'
          onClick={() => {
            if (value === undefined && innerRef.current) {
              innerRef.current.value = ''
              setHasInnerText(false)
            }
            onChange?.('')
            innerRef.current?.focus()
          }}
        >
          <svg
            viewBox='0 0 16 16'
            className='h-3.5 w-3.5'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.75'
          >
            <path d='M4 4l8 8M12 4l-8 8' strokeLinecap='round'></path>
          </svg>
        </button>
      )}
      {suffix !== undefined && (
        <span className='flex shrink-0 items-center text-fg-muted'>{suffix}</span>
      )}
    </div>
  )
})

export default TextInput
