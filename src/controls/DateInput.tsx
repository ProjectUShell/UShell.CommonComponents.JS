import React, { forwardRef } from 'react'
import {
  ControlSize,
  cx,
  innerInputClassName,
  inputFrameClassName,
  withOwnWidth,
} from './controlStyles'
import { useControlA11y } from './FormField'

/**
 * Value for an <input type="date">: 'YYYY-MM-DD' in local time.
 * Strings starting with a date are taken as they are (toISOString() would convert to UTC and
 * shift the day), Date objects are read with the local getters, invalid dates give undefined.
 */
export function toDateInputValue(value: any): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value == 'string') {
    const m: RegExpMatchArray | null = value.match(/^(\d{4}-\d{2}-\d{2})/)
    if (m) return m[1]
  }
  const d: Date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return undefined
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export interface DateInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size' | 'onChange' | 'value' | 'defaultValue' | 'type'
> {
  /** 'YYYY-MM-DD', a Date or an ISO string; null = empty */
  value?: string | Date | null
  defaultValue?: string | Date | null
  /** called with 'YYYY-MM-DD' or null */
  onChange?: (value: string | null) => void
  /** 'date' (default), 'month' ('YYYY-MM') or 'datetime-local' */
  type?: 'date' | 'month' | 'datetime-local'
  size?: ControlSize
  invalid?: boolean
  className?: string
  inputClassName?: string
}

/**
 * Date input based on the native date picker of the browser (keyboard input, locale order of
 * day/month/year and the calendar come from the browser).
 *
 * @example
 * <DateInput value={birthday} onChange={setBirthday} max='2025-12-31' />
 */
const DateInput = forwardRef<HTMLInputElement, DateInputProps>(function DateInput(
  {
    value,
    defaultValue,
    onChange,
    type = 'date',
    size = 'medium',
    invalid,
    className,
    inputClassName,
    id,
    required,
    disabled,
    readOnly,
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
  const toInput = (v: string | Date | null | undefined): string | undefined =>
    type == 'date' ? toDateInputValue(v) : toDateTimeInputValue(v, type)
  return (
    <div
      className={withOwnWidth(
        cx(
          inputFrameClassName({ invalid: a11y.invalid, disabled: a11y.disabled, readOnly, size }),
          className,
        ),
        className,
      )}
    >
      <input
        ref={ref}
        type={type}
        id={a11y.id}
        value={value === undefined ? undefined : (toInput(value) ?? '')}
        defaultValue={defaultValue === undefined ? undefined : toInput(defaultValue)}
        required={a11y.required}
        disabled={a11y.disabled}
        readOnly={readOnly}
        aria-invalid={a11y.invalid || undefined}
        className={cx(
          innerInputClassName,
          'h-full [color-scheme:inherit] dark:[color-scheme:dark]',
          inputClassName,
        )}
        onChange={(e) => onChange?.(e.target.value == '' ? null : e.target.value)}
        {...rest}
        aria-describedby={a11y.describedBy}
      ></input>
    </div>
  )
})

export default DateInput

/** a Date as value of a month or datetime-local input, read in local time (toISOString would be UTC) */
/**
 * Value for an <input type="datetime-local"> ('YYYY-MM-DDTHH:mm[:ss]') or type="month" ('YYYY-MM').
 * Strings without time zone keep their wall time (also with 7 fraction digits of .NET); strings with
 * 'Z' or an offset are shown in local time; Date objects are read with the local getters.
 */
export function toDateTimeInputValue(
  value: any,
  type: 'datetime-local' | 'month' = 'datetime-local',
): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value == 'string') {
    const m: RegExpMatchArray | null = value.match(
      /^(\d{4}-\d{2})(-\d{2})?(?:[T ](\d{2}:\d{2})(:\d{2})?(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i,
    )
    if (!m) {
      const d: Date = new Date(value)
      return Number.isNaN(d.getTime()) ? undefined : localDateTimeValue(d, type)
    }
    if (m[5]) return localDateTimeValue(new Date(value), type)
    if (type == 'month') return m[1]
    if (!m[2]) return undefined
    const seconds: string = m[4] && m[4] != ':00' ? m[4] : ''
    return `${m[1]}${m[2]}T${m[3] ?? '00:00'}${seconds}`
  }
  const d: Date = value instanceof Date ? value : new Date(value)
  return localDateTimeValue(d, type)
}

function localDateTimeValue(d: Date, type: string): string | undefined {
  if (isNaN(d.getTime())) return undefined
  const two = (n: number) => String(n).padStart(2, '0')
  const month: string = `${d.getFullYear()}-${two(d.getMonth() + 1)}`
  if (type == 'month') return month
  return `${month}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`
}
