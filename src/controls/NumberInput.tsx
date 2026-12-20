import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import { useMergeRefs } from '@floating-ui/react'
import {
  ControlSize,
  cx,
  innerInputClassName,
  inputFrameClassName,
  withOwnWidth,
} from './controlStyles'
import { useControlA11y } from './FormField'

export interface NumberInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size' | 'onChange' | 'value' | 'defaultValue' | 'type' | 'min' | 'max' | 'step' | 'prefix'
> {
  /** the number; null = empty */
  value?: number | null
  defaultValue?: number | null
  /** called with the parsed number (null when empty) whenever the text is a valid number */
  onChange?: (value: number | null) => void
  /** fixed number of decimals (display and rounding); unlimited if not set */
  decimals?: number
  min?: number
  max?: number
  /** step for arrow up/down (default 1; with Shift x10) */
  step?: number
  /** unit or currency shown after the number, e.g. 'EUR' or '%' */
  unit?: React.ReactNode
  prefix?: React.ReactNode
  /** locale for formatting and parsing (default: the browser language) */
  locale?: string
  /** thousands separators while not editing (default true) */
  grouping?: boolean
  size?: ControlSize
  invalid?: boolean
  className?: string
  inputClassName?: string
}

function separators(locale: string | undefined): { decimal: string; group: string } {
  const parts: Intl.NumberFormatPart[] = new Intl.NumberFormat(locale).formatToParts(12345.6)
  return {
    decimal: parts.find((p) => p.type == 'decimal')?.value ?? '.',
    group: parts.find((p) => p.type == 'group')?.value ?? ',',
  }
}

/**
 * Parses a number as users type it in the given locale ('1.234,5' in de, '1,234.5' in en).
 * A single '.' in a ',' locale is taken as decimal point unless it looks like a thousands group.
 * Returns null for empty text and NaN for text that is not a number.
 */
export function parseLocaleNumber(text: string, locale?: string): number | null {
  let t: string = text.replace(/[\s\u00a0\u202f]/g, '')
  if (t == '') return null
  const { decimal, group } = separators(locale)
  if (t.includes(decimal)) {
    t = t.split(group).join('').replace(decimal, '.')
  } else if (decimal == ',' && t.split('.').length == 2 && !/^[-+]?\d{1,3}\.\d{3}$/.test(t)) {
    // '1.5' in a ',' locale: decimal point
  } else {
    t = t.split(group).join('')
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN
  return Number(t)
}

/** formats a number for display (or for editing, without grouping) */
export function formatLocaleNumber(
  value: number | null | undefined,
  options: { locale?: string; decimals?: number; grouping?: boolean } = {},
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return ''
  return new Intl.NumberFormat(options.locale, {
    minimumFractionDigits: options.decimals ?? 0,
    maximumFractionDigits: options.decimals ?? 20,
    useGrouping: options.grouping ?? true,
  }).format(value)
}

function clampRound(n: number, min?: number, max?: number, decimals?: number): number {
  let r: number = n
  if (min !== undefined) r = Math.max(min, r)
  if (max !== undefined) r = Math.min(max, r)
  if (decimals !== undefined) r = Number(r.toFixed(decimals))
  return r
}

/**
 * Number input with locale formatting (thousands separators, fixed decimals), unit, min/max and
 * arrow-key stepping. Shows the plain number while editing and the formatted number otherwise.
 *
 * @example
 * <NumberInput value={salary} onChange={setSalary} decimals={2} unit='EUR' min={0} />
 */
const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  {
    value,
    defaultValue,
    onChange,
    decimals,
    min,
    max,
    step = 1,
    unit,
    prefix,
    locale,
    grouping = true,
    size = 'medium',
    invalid,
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
  const controlled: boolean = value !== undefined
  const [ownValue, setOwnValue] = useState<number | null>(defaultValue ?? null)
  const current: number | null = controlled ? (value ?? null) : ownValue
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState<string>('')
  const innerRef = useRef<HTMLInputElement>(null)
  const mergedRef = useMergeRefs([ref, innerRef])

  const displayText: string = useMemo(
    () => formatLocaleNumber(current, { locale, decimals, grouping }),
    [current, locale, decimals, grouping],
  )
  // external value changes while not editing
  useEffect(() => {
    if (!editing) setText(formatLocaleNumber(current, { locale, decimals, grouping: false }))
  }, [current, editing, locale, decimals])

  const parsed: number | null = editing ? parseLocaleNumber(text, locale) : current
  const textInvalid: boolean = editing && parsed !== null && Number.isNaN(parsed)
  const outOfRange: boolean =
    parsed !== null &&
    !Number.isNaN(parsed) &&
    ((min !== undefined && parsed < min) || (max !== undefined && parsed > max))

  function commit(n: number | null) {
    if (!controlled) setOwnValue(n)
    onChange?.(n)
  }

  return (
    <div
      className={withOwnWidth(
        cx(
          inputFrameClassName({
            invalid: a11y.invalid || textInvalid || outOfRange,
            disabled: a11y.disabled,
            readOnly,
            size,
          }),
          className,
        ),
        className,
      )}
      onMouseDown={(e) => {
        if (e.target != innerRef.current) {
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
        id={a11y.id}
        type='text'
        inputMode={decimals === 0 ? 'numeric' : 'decimal'}
        role='spinbutton'
        aria-valuenow={current ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-invalid={a11y.invalid || textInvalid || outOfRange || undefined}
        required={a11y.required}
        disabled={a11y.disabled}
        readOnly={readOnly}
        value={editing ? text : displayText}
        className={cx(innerInputClassName, 'h-full text-right tabular-nums', inputClassName)}
        onFocus={(e) => {
          setText(formatLocaleNumber(current, { locale, decimals, grouping: false }))
          setEditing(true)
          onFocus?.(e)
        }}
        onBlur={(e) => {
          setEditing(false)
          const n: number | null = parseLocaleNumber(text, locale)
          if (n === null) {
            if (current !== null) commit(null)
          } else if (!Number.isNaN(n)) {
            const r: number = decimals !== undefined ? Number(n.toFixed(decimals)) : n
            if (r !== current) commit(r)
          }
          onBlur?.(e)
        }}
        onChange={(e) => {
          setText(e.target.value)
          const n: number | null = parseLocaleNumber(e.target.value, locale)
          if (n === null || !Number.isNaN(n)) commit(n)
        }}
        onKeyDown={(e) => {
          if (!readOnly && (e.key == 'ArrowUp' || e.key == 'ArrowDown')) {
            e.preventDefault()
            const base: number = parsed !== null && !Number.isNaN(parsed) ? parsed : (min ?? 0)
            const delta: number = (e.key == 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1)
            const next: number = clampRound(base + delta, min, max, decimals)
            setText(formatLocaleNumber(next, { locale, decimals, grouping: false }))
            commit(next)
          }
          onKeyDown?.(e)
        }}
        {...rest}
        aria-describedby={a11y.describedBy}
      ></input>
      {unit !== undefined && (
        <span className='flex shrink-0 items-center text-fg-muted'>{unit}</span>
      )}
    </div>
  )
})

export default NumberInput
