import React, { forwardRef } from 'react'
import ParsedInput, { ParsedInputBaseProps } from './ParsedInput'
import { currencyDecimals, rangeError } from './businessValues'
import { cx } from './controlStyles'
import { formatLocaleNumber, parseLocaleNumber } from './NumberInput'

export interface CurrencyInputProps extends ParsedInputBaseProps {
  /** the amount; null = empty */
  value?: number | null
  defaultValue?: number | null
  /** NaN while the text is not a number */
  onChange?: (value: number | null) => void
  /** ISO code (default 'EUR'); decides the number of decimals. null = no currency chosen yet */
  currency?: string | null
  /** the user can choose one of these currencies */
  currencies?: string[]
  onCurrencyChange?: (currency: string) => void
  /** default: the decimals of the currency (EUR 2, JPY 0) */
  decimals?: number
  min?: number
  max?: number
  /** step for arrow up / down (default 1; with Shift x10) */
  step?: number
  /** default: the browser language */
  locale?: string
}

/**
 * Amount with a fixed or selectable currency. Amount and currency are two separate values; the
 * currency decides how many decimals are shown and kept.
 *
 * @example
 * <CurrencyInput value={amount} onChange={setAmount} currency='EUR' min={0} />
 */
const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(function CurrencyInput(
  {
    currency = 'EUR',
    currencies,
    onCurrencyChange,
    decimals,
    min,
    max,
    step = 1,
    locale,
    inputClassName,
    ...rest
  },
  ref,
) {
  const digits: number = decimals ?? currencyDecimals(currency)
  const round = (n: number, d: number = digits): number => Number(n.toFixed(d))
  const format = (n: number): string => formatLocaleNumber(n, { locale, decimals: digits })
  const selectable: boolean = !!currencies && !rest.readOnly
  // a currency that is not in the list (old data) stays visible
  const options: string[] =
    currency && currencies && !currencies.includes(currency)
      ? [currency, ...currencies]
      : (currencies ?? [])

  const changeCurrency = (code: string) => {
    onCurrencyChange?.(code)
    // no hidden decimals: 10.55 EUR -> 11 JPY
    const n: number | null | undefined = rest.value
    if (typeof n == 'number' && !Number.isNaN(n) && decimals === undefined) {
      const rounded: number = round(n, currencyDecimals(code))
      if (rounded !== n) rest.onChange?.(rounded)
    }
  }

  return (
    <ParsedInput<number>
      ref={ref}
      inputMode='decimal'
      {...rest}
      inputClassName={cx('text-right tabular-nums', inputClassName)}
      format={format}
      edit={(n) => formatLocaleNumber(n, { locale, grouping: false, decimals: digits })}
      parse={(t) => parseLocaleNumber(t, locale)}
      unreadable={Number.isNaN}
      normalize={round}
      check={(n) => (Number.isNaN(n) ? 'Enter an amount' : rangeError(n, min, max, format))}
      step={(n, delta) =>
        round(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, (n ?? 0) + delta * step)))
      }
      suffix={
        selectable ? (
          <select
            aria-label='Currency'
            value={currency ?? ''}
            disabled={rest.disabled}
            className='h-full cursor-pointer rounded-control bg-input text-inherit outline-none focus-visible:ushell-focus'
            onChange={(e) => changeCurrency(e.target.value)}
          >
            {!currency && <option value=''></option>}
            {options.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        ) : (
          (currency ?? undefined)
        )
      }
    />
  )
})

export default CurrencyInput
