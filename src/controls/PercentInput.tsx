import React, { forwardRef } from 'react'
import ParsedInput, { ParsedInputBaseProps } from './ParsedInput'
import { fromPercent, PercentStorage, rangeError, toPercent } from './businessValues'
import { cx } from './controlStyles'
import { formatLocaleNumber, parseLocaleNumber } from './NumberInput'

export interface PercentInputProps extends ParsedInputBaseProps {
  /** 19 % is 19, or 0.19 with storedAs='fraction' */
  value?: number | null
  defaultValue?: number | null
  /** NaN while the text is not a number */
  onChange?: (value: number | null) => void
  /** how the value is stored: 'percent' (19, default) or 'fraction' (0.19) */
  storedAs?: PercentStorage
  /** decimals of the percentage; unlimited if not set */
  decimals?: number
  /** limits like the value (with storedAs='fraction': 1 = 100 %) */
  min?: number
  max?: number
  /** step for arrow up / down in percentage points (default 1; with Shift x10) */
  step?: number
  /** default: the browser language */
  locale?: string
}

/**
 * Percentage. Users always type and see percent; `storedAs` says how the value is stored.
 *
 * @example
 * <PercentInput value={taxRate} onChange={setTaxRate} min={0} max={100} />
 */
const PercentInput = forwardRef<HTMLInputElement, PercentInputProps>(function PercentInput(
  { storedAs = 'percent', decimals, min, max, step = 1, locale, inputClassName, ...rest },
  ref,
) {
  const text = (v: number, grouping: boolean = true): string =>
    formatLocaleNumber(toPercent(v, storedAs), { locale, decimals, grouping })
  const round = (v: number): number =>
    decimals === undefined
      ? v
      : fromPercent(Number(toPercent(v, storedAs).toFixed(decimals)), storedAs)
  return (
    <ParsedInput<number>
      ref={ref}
      inputMode='decimal'
      {...rest}
      inputClassName={cx('text-right tabular-nums', inputClassName)}
      format={(v) => text(v)}
      edit={(v) => text(v, false)}
      parse={(t) => fromPercent(parseLocaleNumber(t.replace('%', ''), locale) ?? NaN, storedAs)}
      unreadable={Number.isNaN}
      normalize={round}
      check={(v) =>
        Number.isNaN(v) ? 'Enter a number' : rangeError(v, min, max, (x) => `${text(x)} %`)
      }
      step={(v, delta) => {
        // 0.1 + 0.2 must not become 0.30000000000000004
        const percent: number = Number((toPercent(v ?? 0, storedAs) + delta * step).toPrecision(12))
        return round(
          Math.min(max ?? Infinity, Math.max(min ?? -Infinity, fromPercent(percent, storedAs))),
        )
      }}
      suffix='%'
    />
  )
})

export default PercentInput
