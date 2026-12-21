import React, { forwardRef, useState } from 'react'
import Icon from '../icons/Icon'
import ParsedInput, { ParsedInputBaseProps } from './ParsedInput'
import { addMonths, formatMonth, parseMonth, rangeError, validateMonth } from './businessValues'
import { toDateInputValue } from './DateInput'
import { useFormFieldContext } from './FormField'

export interface MonthInputProps extends ParsedInputBaseProps {
  /** 'YYYY-MM'; null = empty */
  value?: string | null
  defaultValue?: string | null
  /** 'YYYY-MM' or null; a text that is no month is passed as it is (`validateMonth`) */
  onChange?: (value: string | null) => void
  /** first / last month 'YYYY-MM' */
  min?: string
  max?: string
  /** buttons for the previous and next month (default true) */
  arrows?: boolean
  /** default: the browser language */
  locale?: string
}

/**
 * Month and year, typed ('12/26', 'Dec 2026') or changed with the arrows. Works the same in every
 * browser (not all have a picker for months).
 *
 * @example
 * <MonthInput value={payrollMonth} onChange={setPayrollMonth} max='2026-12' />
 */
const MonthInput = forwardRef<HTMLInputElement, MonthInputProps>(function MonthInput(
  { value, defaultValue, onChange, min, max, arrows = true, locale, ...rest },
  ref,
) {
  const field = useFormFieldContext()
  const [own, setOwn] = useState<string | null>(defaultValue ?? null)
  const current: string | null = value !== undefined ? value : own
  const valid: boolean = !!current && !validateMonth(current)
  const change = (v: string | null) => {
    if (value === undefined) setOwn(v)
    onChange?.(v)
  }
  const format = (m: string): string => formatMonth(m, locale)
  // without a value the first step shows the current month
  const move = (m: string | null, delta: number): string => {
    const next: string = m ? addMonths(m, delta) : toDateInputValue(new Date())!.substring(0, 7)
    if (min && next < min) return min
    if (max && next > max) return max
    return next
  }
  const button = (delta: number, label: string, icon: string) => (
    <button
      type='button'
      aria-label={label}
      tabIndex={-1}
      disabled={
        (rest.disabled ?? field?.disabled) ||
        (valid && (delta < 0 ? !!min && current! <= min : !!max && current! >= max))
      }
      className='flex items-center rounded-control p-0.5 text-fg-muted enabled:hover:bg-hover enabled:hover:text-fg disabled:cursor-not-allowed disabled:opacity-40'
      onClick={() => change(move(valid ? current : null, delta))}
    >
      <Icon name={icon} size='small' />
    </button>
  )
  return (
    <ParsedInput<string>
      ref={ref}
      {...rest}
      value={current}
      onChange={change}
      format={format}
      parse={(t) => parseMonth(t, locale) ?? t.trim()}
      unreadable={(m) => !!validateMonth(m)}
      check={(m) => validateMonth(m) ?? rangeError(m, min, max, format)}
      step={move}
      suffix={
        arrows && !rest.readOnly ? (
          <>
            {button(-1, 'Previous month', 'chevron-left')}
            {button(1, 'Next month', 'chevron-right')}
          </>
        ) : undefined
      }
    />
  )
})

export default MonthInput
