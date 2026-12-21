import React, { forwardRef } from 'react'
import ParsedInput, { ParsedInputBaseProps } from './ParsedInput'
import { formatTime, parseTime, rangeError, validateTime } from './businessValues'

export interface TimeInputProps extends ParsedInputBaseProps {
  /** 'HH:mm' (seconds and a date before it are ignored); null = empty */
  value?: string | null
  defaultValue?: string | null
  /** 'HH:mm' or null; a text that is no time is passed as it is (`validateTime`) */
  onChange?: (value: string | null) => void
  /** earliest / latest time 'HH:mm' */
  min?: string
  max?: string
  /** minutes for arrow up / down (default 15; with Shift x10) */
  step?: number
  /** default: the browser language */
  locale?: string
}

/** '08:30:00' and '2026-12-21T08:30:00' are '08:30' */
export function normalizeTime<T extends string | null | undefined>(value: T): T | string {
  const m = value?.match(/^(?:\d{4}-\d{2}-\d{2}T)?(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/)
  return m ? m[1] : value
}

/**
 * Time of day, typed as '830', '8:30' or '8'. Shown in the notation of the browser language.
 *
 * @example
 * <TimeInput value={start} onChange={setStart} min='06:00' max='22:00' />
 */
const TimeInput = forwardRef<HTMLInputElement, TimeInputProps>(function TimeInput(
  { value, defaultValue, min, max, step = 15, locale, ...rest },
  ref,
) {
  const format = (t: string): string => formatTime(t, locale)
  const move = (t: string | null, delta: number): string => {
    if (!t) return min ?? '08:00'
    const [h, m] = t.split(':').map(Number)
    const n: number = Math.min(24 * 60 - 1, Math.max(0, h * 60 + m + delta * step))
    const next: string = [Math.floor(n / 60), n % 60]
      .map((x) => String(x).padStart(2, '0'))
      .join(':')
    if (min && next < min) return min
    if (max && next > max) return max
    return next
  }
  return (
    <ParsedInput<string>
      ref={ref}
      {...rest}
      value={normalizeTime(value)}
      defaultValue={normalizeTime(defaultValue)}
      format={format}
      parse={(t) => parseTime(t) ?? t.trim()}
      unreadable={(t) => !!validateTime(t)}
      check={(t) => validateTime(t) ?? rangeError(t, min, max, format)}
      step={move}
    />
  )
})

export default TimeInput
