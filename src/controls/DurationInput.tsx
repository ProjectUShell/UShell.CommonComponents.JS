import React, { forwardRef } from 'react'
import ParsedInput, { ParsedInputBaseProps } from './ParsedInput'
import { formatMinutes, parseMinutes, rangeError } from './businessValues'
import { cx } from './controlStyles'

export interface DurationInputProps extends ParsedInputBaseProps {
  /** whole minutes; null = empty */
  value?: number | null
  defaultValue?: number | null
  /** minutes; NaN while the text is not a duration */
  onChange?: (value: number | null) => void
  /** in minutes; default 0 (a negative value allows negative durations) */
  min?: number
  max?: number
  /** minutes for arrow up / down (default 15; with Shift x10) */
  step?: number
}

/**
 * Duration in hours and minutes, typed as '7:30', '7,5', '7h 30m' or '450m', stored in minutes.
 *
 * @example
 * <DurationInput value={minutes} onChange={setMinutes} max={600} />
 */
const DurationInput = forwardRef<HTMLInputElement, DurationInputProps>(function DurationInput(
  { min = 0, max, step = 15, inputClassName, ...rest },
  ref,
) {
  return (
    <ParsedInput<number>
      ref={ref}
      {...rest}
      inputClassName={cx('text-right tabular-nums', inputClassName)}
      format={formatMinutes}
      parse={parseMinutes}
      unreadable={Number.isNaN}
      check={(n) =>
        Number.isNaN(n)
          ? 'Enter a duration, e.g. 7:30 or 7.5'
          : rangeError(n, min, max, formatMinutes)
      }
      step={(n, delta) => Math.min(max ?? Infinity, Math.max(min, (n ?? 0) + delta * step))}
      suffix='h'
    />
  )
})

export default DurationInput
