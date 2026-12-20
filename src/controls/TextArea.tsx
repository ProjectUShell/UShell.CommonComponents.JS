import React, { forwardRef, useLayoutEffect, useRef } from 'react'
import { useMergeRefs } from '@floating-ui/react'
import { cx, innerInputClassName, inputFrameClassName, withOwnWidth } from './controlStyles'
import { useControlA11y } from './FormField'

export interface TextAreaProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'onChange' | 'value' | 'defaultValue'
> {
  value?: string
  defaultValue?: string
  onChange?: (value: string, event?: React.ChangeEvent<HTMLTextAreaElement>) => void
  invalid?: boolean
  /** grows with the content up to maxRows */
  autoResize?: boolean
  maxRows?: number
  className?: string
  textAreaClassName?: string
  /** @deprecated legacy override for the shells of old components: 0 underlined, 1 outlined */
  legacyStyleType?: number
  /** @deprecated legacy override for the shells of old components: background classes */
  legacyBgClassName?: string
}

/**
 * Multi-line text input.
 *
 * @example
 * <TextArea value={note} onChange={setNote} rows={3} autoResize />
 */
const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  {
    value,
    defaultValue,
    onChange,
    invalid,
    autoResize = false,
    rows = 3,
    maxRows = 12,
    className,
    textAreaClassName,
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
  const innerRef = useRef<HTMLTextAreaElement>(null)
  const mergedRef = useMergeRefs([ref, innerRef])

  useLayoutEffect(() => {
    const el: HTMLTextAreaElement | null = innerRef.current
    if (!autoResize || !el) return
    el.style.height = 'auto'
    const lineHeight: number = parseFloat(getComputedStyle(el).lineHeight) || 20
    el.style.height = Math.min(el.scrollHeight, lineHeight * maxRows) + 'px'
  }, [autoResize, maxRows, value])

  return (
    <div
      className={withOwnWidth(
        cx(
          inputFrameClassName({
            invalid: a11y.invalid,
            disabled: a11y.disabled,
            readOnly,
            multiline: true,
            styleType: legacyStyleType,
            bgClassName: legacyBgClassName,
          }),
          className,
        ),
        className,
      )}
    >
      <textarea
        ref={mergedRef}
        id={a11y.id}
        rows={rows}
        value={value}
        defaultValue={defaultValue}
        required={a11y.required}
        disabled={a11y.disabled}
        readOnly={readOnly}
        aria-invalid={a11y.invalid || undefined}
        className={cx(
          innerInputClassName,
          'w-full resize-y',
          autoResize && 'resize-none',
          textAreaClassName,
        )}
        onChange={(e) => {
          onChange?.(e.target.value, e)
          if (autoResize && value === undefined) {
            const el: HTMLTextAreaElement = e.target
            el.style.height = 'auto'
            const lineHeight: number = parseFloat(getComputedStyle(el).lineHeight) || 20
            el.style.height = Math.min(el.scrollHeight, lineHeight * maxRows) + 'px'
          }
        }}
        {...rest}
        aria-describedby={a11y.describedBy}
      ></textarea>
    </div>
  )
})

export default TextArea
