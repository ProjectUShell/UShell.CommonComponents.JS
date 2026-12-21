import React, { forwardRef, useEffect, useRef, useState } from 'react'
import { useMergeRefs } from '@floating-ui/react'
import {
  ControlSize,
  cx,
  innerInputClassName,
  inputFrameClassName,
  withOwnWidth,
} from './controlStyles'
import { useControlA11y, useFieldReport } from './FormField'

/** 'error' marks a wrong value as invalid, 'warn' only shows the text, 'off' does not check */
export type ValueValidation = 'error' | 'warn' | 'off'

/** props of all inputs that read a typed text (amount, percent, IBAN, month, time, ...) */
export interface ParsedInputBaseProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size' | 'onChange' | 'value' | 'defaultValue' | 'type' | 'min' | 'max' | 'step' | 'prefix'
> {
  size?: ControlSize
  invalid?: boolean
  /**
   * What happens with a wrong value (after leaving the input): 'error' (default) marks it, 'warn'
   * only shows the text, 'off' does not check. The text appears in the surrounding FormField.
   */
  validation?: ValueValidation
  /** class names of the frame */
  className?: string
  inputClassName?: string
}

export interface ParsedInputProps<T> extends ParsedInputBaseProps {
  value?: T | null
  defaultValue?: T | null
  onChange?: (value: T | null) => void
  /** text while the input does not have the focus */
  format: (value: T) => string
  /** text at the start of typing (default: format) */
  edit?: (value: T) => string
  /** null for empty text; a text that cannot be read becomes a value for which `unreadable` is true */
  parse: (text: string) => T | null
  unreadable?: (value: T) => boolean
  check: (value: T) => string | null
  /** applied when the input is left, e.g. rounding */
  normalize?: (value: T) => T
  /** arrow up / down (delta 1 / -1, with Shift 10 / -10) */
  step?: (value: T | null, delta: number) => T
  suffix?: React.ReactNode
}

/**
 * Base of the business inputs (not exported from the package). The user types freely; the text is
 * read while typing and formatted when the input is left. A text that cannot be read stays visible
 * and is reported - it is never replaced by an older value.
 */
function ParsedInputInner<T extends string | number>(
  props: ParsedInputProps<T>,
  ref: React.ForwardedRef<HTMLInputElement>,
) {
  const {
    value,
    defaultValue,
    onChange,
    format,
    edit = format,
    parse,
    unreadable = () => false,
    check,
    normalize,
    step,
    suffix,
    size = 'medium',
    invalid,
    validation = 'error',
    className,
    inputClassName,
    id,
    required,
    disabled,
    readOnly,
    onFocus,
    onBlur,
    onKeyDown,
    ...rest
  } = props
  const controlled: boolean = value !== undefined
  const [ownValue, setOwnValue] = useState<T | null>(defaultValue ?? null)
  const given: T | null = controlled ? (value ?? null) : ownValue
  const current: T | null = given === '' ? null : given
  const [focused, setFocused] = useState(false)
  const [text, setText] = useState('')
  // a new error appears when the input is left, not while typing
  const [showProblem, setShowProblem] = useState(true)
  const emitted = useRef<T | null>(current)
  const innerRef = useRef<HTMLInputElement>(null)
  const mergedRef = useMergeRefs([ref, innerRef])

  const problem: string | null =
    validation == 'off' || readOnly || current === null ? null : check(current)
  const shown: string | null = showProblem ? problem : null
  useFieldReport(shown, validation == 'warn' ? 'warning' : 'error')

  const a11y = useControlA11y({
    id,
    invalid: invalid ?? (shown && validation != 'warn' ? true : undefined),
    required,
    disabled,
    'aria-describedby': rest['aria-describedby'],
  })

  // the value was changed from outside while the input has the focus (reset, arrows of a month)
  useEffect(() => {
    if (focused && !Object.is(current, emitted.current))
      setText(current === null || unreadable(current) ? '' : edit(current))
    emitted.current = current
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  const commit = (v: T | null) => {
    if (Object.is(v, current)) return
    emitted.current = v
    if (!controlled) setOwnValue(v)
    onChange?.(v)
  }

  // NaN does not say what was typed: the last text stays
  const displayText: string =
    current === null
      ? ''
      : unreadable(current)
        ? typeof current == 'string'
          ? current
          : text
        : format(current)

  return (
    <div
      className={withOwnWidth(
        cx(
          inputFrameClassName({ invalid: a11y.invalid, disabled: a11y.disabled, readOnly, size }),
          className,
        ),
        className,
      )}
      onMouseDown={(e) => {
        // clicks on the unit focus the input
        if (e.target != innerRef.current && !(e.target as HTMLElement).closest('button,select')) {
          e.preventDefault()
          innerRef.current?.focus()
        }
      }}
    >
      <input
        ref={mergedRef}
        id={a11y.id}
        type='text'
        autoComplete='off'
        required={a11y.required}
        disabled={a11y.disabled}
        readOnly={readOnly}
        aria-invalid={a11y.invalid || undefined}
        value={focused ? text : displayText}
        className={cx(innerInputClassName, 'h-full', inputClassName)}
        onFocus={(e) => {
          setText(current === null || unreadable(current) ? displayText : edit(current))
          setFocused(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          setShowProblem(true)
          if (!readOnly && normalize && current !== null && !unreadable(current))
            commit(normalize(current))
          onBlur?.(e)
        }}
        onChange={(e) => {
          if (!problem) setShowProblem(false)
          setText(e.target.value)
          commit(e.target.value.trim() == '' ? null : parse(e.target.value))
        }}
        onKeyDown={(e) => {
          if (step && !readOnly && (e.key == 'ArrowUp' || e.key == 'ArrowDown')) {
            e.preventDefault()
            const delta: number = (e.key == 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1)
            const next: T = step(current === null || unreadable(current) ? null : current, delta)
            setText(edit(next))
            commit(next)
          }
          onKeyDown?.(e)
        }}
        {...rest}
        aria-describedby={a11y.describedBy}
      ></input>
      {suffix !== undefined && (
        <span className='flex h-full shrink-0 items-center text-fg-muted'>{suffix}</span>
      )}
    </div>
  )
}

const ParsedInput = forwardRef(ParsedInputInner) as <T extends string | number>(
  props: ParsedInputProps<T> & React.RefAttributes<HTMLInputElement>,
) => React.ReactElement

export default ParsedInput
