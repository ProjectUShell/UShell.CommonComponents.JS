/*
 * Reading, checking and formatting of business values, without React: amounts, percent, IBAN, tax
 * numbers, months, times, durations and periods. The inputs, forms and tables use these functions;
 * they are also useful on their own, e.g. for an import. `validate...` returns the error text or null.
 */
import { formatLocaleNumber } from './NumberInput'
import { toDateInputValue } from './DateInput'

const two = (n: number): string => String(n).padStart(2, '0')

// ------------------------------------------------------------------ amounts, percent

/** decimals of a currency (EUR 2, JPY 0, KWD 3); 2 for unknown codes */
export function currencyDecimals(currency: string | null | undefined): number {
  if (!currency) return 2
  try {
    return (
      new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    )
  } catch {
    return 2
  }
}

/** '1.250,50 €' (without currency: '1.250,50') */
export function formatMoney(
  value: number | null | undefined,
  currency?: string | null,
  locale?: string,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return ''
  if (currency) {
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value)
    } catch {
      return `${formatLocaleNumber(value, { locale, decimals: 2 })} ${currency}`
    }
  }
  return formatLocaleNumber(value, { locale, decimals: 2 })
}

/** how a percentage is stored: 19 or 0.19 */
export type PercentStorage = 'percent' | 'fraction'

/** without the noise of binary fractions (0.07 * 100 = 7.000000000000001) */
const clean = (n: number): number => Number(n.toPrecision(15))

export function toPercent(stored: number, storedAs: PercentStorage = 'percent'): number {
  return storedAs == 'fraction' ? clean(stored * 100) : stored
}

export function fromPercent(percent: number, storedAs: PercentStorage = 'percent'): number {
  return storedAs == 'fraction' ? clean(percent / 100) : percent
}

/** '19 %' */
export function formatPercent(
  value: number | null | undefined,
  options: { storedAs?: PercentStorage; decimals?: number; locale?: string } = {},
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return ''
  return new Intl.NumberFormat(options.locale, {
    style: 'percent',
    minimumFractionDigits: options.decimals ?? 0,
    maximumFractionDigits: options.decimals ?? 4,
  }).format(toPercent(value, options.storedAs) / 100)
}

/** 'Enter at least ...' / 'Enter at most ...' */
export function rangeError<T extends string | number>(
  value: T,
  min: T | undefined,
  max: T | undefined,
  format: (value: T) => string,
): string | null {
  if (min !== undefined && value < min) return `Enter at least ${format(min)}`
  if (max !== undefined && value > max) return `Enter at most ${format(max)}`
  return null
}

// ------------------------------------------------------------------ IBAN

/** length of the IBAN per country (SWIFT IBAN registry) */
const ibanLengths: { [country: string]: number } = {}
;(
  'AD24 AE23 AL28 AT20 AZ28 BA20 BE16 BG22 BH22 BI27 BR29 BY28 CH21 CR22 CY28 CZ24 DE22 DJ27 DK18 ' +
  'DO28 EE20 EG29 ES24 FI18 FK18 FO18 FR27 GB22 GE22 GI23 GL18 GR27 GT28 HN28 HR21 HU28 IE22 IL23 ' +
  'IQ23 IS26 IT27 JO30 KW30 KZ20 LB28 LC32 LI21 LT20 LU20 LV21 LY25 MC27 MD24 ME22 MK19 MN20 MR27 ' +
  'MT31 MU30 NI28 NL18 NO15 OM23 PK24 PL28 PS29 PT25 QA29 RO24 RS22 RU33 SA24 SC31 SD18 SE24 SI19 ' +
  'SK24 SM27 SO23 ST25 SV28 TL23 TN24 TR26 UA29 VA22 VG24 XK20 YE30'
)
  .split(' ')
  .forEach((e) => (ibanLengths[e.substring(0, 2)] = Number(e.substring(2))))

/** without spaces, dots and hyphens, in capitals */
export function normalizeCode(text: string | null | undefined): string {
  return (text ?? '').replace(/[\s.\-\u00a0\u202f]/g, '').toUpperCase()
}

/** 'DE89 3704 0044 0532 0130 00' */
export function formatIban(iban: string | null | undefined): string {
  return normalizeCode(iban).replace(/(.{4})(?=.)/g, '$1 ')
}

/** the error text of an IBAN (country, length, check digits) or null; empty is valid */
export function validateIban(iban: string | null | undefined): string | null {
  const t: string = normalizeCode(iban)
  if (t == '') return null
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]*$/.test(t))
    return 'An IBAN starts with a country code and two digits, e.g. DE89'
  const country: string = t.substring(0, 2)
  const length: number | undefined = ibanLengths[country]
  if (!length) return `There is no IBAN for the country code ${country}`
  if (t.length != length) return `An IBAN of ${country} has ${length} characters (now ${t.length})`
  // ISO 7064 MOD 97-10, digit by digit: the number is too long for a JavaScript number
  let rest = 0
  ;(t.substring(4) + t.substring(0, 4)).split('').forEach((c) =>
    String(parseInt(c, 36))
      .split('')
      .forEach((d) => (rest = (rest * 10 + Number(d)) % 97)),
  )
  return rest == 1 ? null : 'The IBAN is not correct, please check for typing errors'
}

// ------------------------------------------------------------------ tax numbers

/** German tax identification number (11 digits) or VAT identification number of the EU */
export type TaxIdKind = 'taxId' | 'vatId'

const vatPatterns: { [country: string]: string } = {
  AT: 'U\\d{8}',
  BE: '[01]\\d{9}',
  BG: '\\d{9,10}',
  CY: '\\d{8}[A-Z]',
  CZ: '\\d{8,10}',
  DE: '\\d{9}',
  DK: '\\d{8}',
  EE: '\\d{9}',
  EL: '\\d{9}',
  ES: '[A-Z0-9]\\d{7}[A-Z0-9]',
  FI: '\\d{8}',
  FR: '[A-Z0-9]{2}\\d{9}',
  HR: '\\d{11}',
  HU: '\\d{8}',
  IE: '(\\d{7}[A-Z]{1,2}|\\d[A-Z+*]\\d{5}[A-Z])',
  IT: '\\d{11}',
  LT: '(\\d{9}|\\d{12})',
  LU: '\\d{8}',
  LV: '\\d{11}',
  MT: '\\d{8}',
  NL: '[A-Z0-9+*]{10}\\d{2}',
  PL: '\\d{10}',
  PT: '\\d{9}',
  RO: '\\d{2,10}',
  SE: '\\d{12}',
  SI: '\\d{8}',
  SK: '\\d{10}',
  XI: '(\\d{9}|\\d{12}|GD\\d{3}|HA\\d{3})',
}

/** '86 095 742 719' or 'DE 123456789' */
export function formatTaxId(value: string | null | undefined, kind: TaxIdKind = 'taxId'): string {
  const t: string = normalizeCode(value)
  if (kind == 'vatId') return t.replace(/^([A-Z]{2})(?=.)/, '$1 ')
  return t.replace(/^(\d{2})(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4')
}

/**
 * The error text of a tax number or null; empty is valid. 'taxId': length, structure and check digit;
 * 'vatId': country and format (whether it was really issued only the VIES service of the EU knows).
 */
export function validateTaxId(
  value: string | null | undefined,
  kind: TaxIdKind = 'taxId',
): string | null {
  const t: string = normalizeCode(value)
  if (t == '') return null
  if (kind == 'vatId') {
    const country: string = t.substring(0, 2)
    if (!/^[A-Z]{2}/.test(t)) return 'A VAT ID starts with the country code, e.g. DE123456789'
    if (country == 'GR') return 'VAT IDs of Greece start with EL'
    if (!vatPatterns[country]) return `${country} is not a country code of an EU VAT ID`
    return new RegExp(`^${vatPatterns[country]}$`).test(t.substring(2))
      ? null
      : `This is not the format of a VAT ID of ${country}`
  }
  if (!/^\d*$/.test(t)) return 'A tax ID consists of digits only'
  if (t.length != 11) return `A tax ID has 11 digits (now ${t.length})`
  const wrong = 'The tax ID is not correct, please check for typing errors'
  // among the first ten digits exactly one occurs twice or three times
  const repeated: number[] = '0123456789'
    .split('')
    .map((d) => t.substring(0, 10).split(d).length - 1)
    .filter((count) => count > 1)
  if (t[0] == '0' || repeated.length != 1 || repeated[0] > 3) return wrong
  // ISO 7064 MOD 11,10
  let product = 10
  for (let i = 0; i < 10; i++) {
    const sum: number = (Number(t[i]) + product) % 10 || 10
    product = (sum * 2) % 11
  }
  return (11 - product) % 10 == Number(t[10]) ? null : wrong
}

// ------------------------------------------------------------------ months

const isMonth = (text: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(text)

/** lower case without accents and dots: 'Dez.' -> 'dez', 'März' -> 'marz' */
const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f.]/g, '')
    .toLowerCase()

function monthNames(locale?: string): string[] {
  const format = new Intl.DateTimeFormat(locale, { month: 'long' })
  return Array.from({ length: 12 }, (_, i) => plain(format.format(new Date(2024, i, 15))))
}

/**
 * A month as users type it: '12/2026', '12.26', '122026', '2026-12', 'Dec 2026', '12' (this year).
 * Returns 'YYYY-MM' or null when the text is no month.
 */
export function parseMonth(text: string, locale?: string): string | null {
  const t: string = text.trim()
  const yearOf = (y: string | undefined): number =>
    !y ? new Date().getFullYear() : y.length == 2 ? 2000 + Number(y) : Number(y)
  const result = (year: number, month: number): string | null =>
    month >= 1 && month <= 12 ? `${String(year).padStart(4, '0')}-${two(month)}` : null
  // also the start of a date: '2026-12-01T00:00:00'
  let m: RegExpMatchArray | null = t.match(/^(\d{4})[-/.](\d{1,2})(?:-\d{2}(?:T.*)?)?$/)
  if (m) return result(Number(m[1]), Number(m[2]))
  m = t.match(/^(\d{1,2})(?:\s*[-/.\s]\s*(\d{4}|\d{2}))?$/) ?? t.match(/^(\d{2})(\d{4})$/)
  if (m) return result(yearOf(m[2]), Number(m[1]))
  m = plain(t).match(/^([^\d\s]{3,})\s*(\d{4}|\d{2})?$/)
  if (m) {
    const [, name, year] = m
    for (const names of [monthNames(locale), monthNames('en')]) {
      const i: number = names.findIndex((n) => n.startsWith(name))
      if (i >= 0) return result(yearOf(year), i + 1)
    }
  }
  return null
}

/** 'December 2026' in the language of the browser */
export function formatMonth(month: string | null | undefined, locale?: string): string {
  if (!month) return ''
  if (!isMonth(month)) return month
  const [y, m] = month.split('-').map(Number)
  const d = new Date(2000, m - 1, 1)
  d.setFullYear(y)
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(d)
}

export function addMonths(month: string, count: number): string {
  const [y, m] = month.split('-').map(Number)
  const n: number = y * 12 + (m - 1) + count
  return `${String(Math.floor(n / 12)).padStart(4, '0')}-${two((n % 12) + 1)}`
}

export function validateMonth(month: string | null | undefined): string | null {
  return !month || isMonth(month) ? null : 'Enter a month, e.g. 12/2026'
}

// ------------------------------------------------------------------ times

const isTime = (text: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(text)

/** A time as users type it: '830', '8:30', '8.30', '8', '8:30 pm'. Returns 'HH:mm' or null. */
export function parseTime(text: string): string | null {
  const m = text
    .trim()
    .toLowerCase()
    .replace(/[\u00a0\u202f]/g, ' ')
    .match(/^(\d{1,2})(?:[:.h]?(\d{2}))?(?::\d{2}(?:\.\d+)?)?\s*(?:(a|p)\.?m\.?|uhr|h)?$/)
  if (!m) return null
  let hours: number = Number(m[1])
  const minutes: number = Number(m[2] ?? 0)
  if (m[3]) {
    if (hours < 1 || hours > 12) return null
    hours = (hours % 12) + (m[3] == 'p' ? 12 : 0)
  }
  return hours < 24 && minutes < 60 ? `${two(hours)}:${two(minutes)}` : null
}

/** '08:30' or '8:30 AM', depending on the language of the browser */
export function formatTime(time: string | null | undefined, locale?: string): string {
  if (!time) return ''
  if (!isTime(time)) return time
  const [h, m] = time.split(':').map(Number)
  return new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(new Date(2024, 0, 15, h, m))
}

export function validateTime(time: string | null | undefined): string | null {
  return !time || isTime(time) ? null : 'Enter a time, e.g. 8:30'
}

// ------------------------------------------------------------------ durations

/**
 * A duration as users type it: '7:30', '7,5' and '7.5' (hours), '7h 30m', '450m'. Returns whole
 * minutes, null for empty text and NaN when the text is no duration.
 */
export function parseMinutes(text: string): number | null {
  let t: string = text.trim().toLowerCase()
  if (t == '') return null
  const sign: number = /^[-\u2212]/.test(t) ? -1 : 1
  t = t.replace(/^[-+\u2212]\s*/, '')
  const num = (s: string): number => Number(s.replace(',', '.'))
  // no '-0' for '-0:00'
  const result = (minutes: number): number => Math.round(minutes) * sign || 0
  let m: RegExpMatchArray | null = t.match(/^(\d*):([0-5]\d)(?:\s*h)?$/)
  if (m) return result(Number(m[1]) * 60 + Number(m[2]))
  m = t.match(/^(\d+)\s*(?:h|std)\.?\s*([0-5]?\d)\s*(?:m|min)?\.?$/)
  if (m) return result(Number(m[1]) * 60 + Number(m[2]))
  m = t.match(/^(\d+(?:[.,]\d+)?)\s*(?:m|min|minutes|minuten)\.?$/)
  if (m) return result(num(m[1]))
  m = t.match(/^(\d+(?:[.,]\d+)?|[.,]\d+)\s*(?:h|std|hours?|stunden?)?\.?$/)
  if (m) return result(num(m[1]) * 60)
  return NaN
}

/** minutes as '7:30' (also more than 24 hours: '38:30') */
export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) return ''
  const n: number = Math.abs(Math.round(minutes))
  return `${minutes < 0 && n > 0 ? '-' : ''}${Math.floor(n / 60)}:${two(n % 60)}`
}

// ------------------------------------------------------------------ periods

/** from / to as 'YYYY-MM-DD', both days included; null = open */
export interface Period {
  from: string | null
  to: string | null
}

export interface PeriodPreset {
  label: string
  /** a function is called on every selection (periods relative to today) */
  period: Period | (() => Period)
}

/** this / last month, quarter and year */
export function defaultPeriodPresets(today: Date = new Date()): PeriodPreset[] {
  const y: number = today.getFullYear()
  const m: number = today.getMonth()
  const quarter: number = Math.floor(m / 3) * 3
  const range = (month: number, count: number): Period => ({
    from: toDateInputValue(new Date(y, month, 1)) ?? null,
    to: toDateInputValue(new Date(y, month + count, 0)) ?? null,
  })
  return [
    { label: 'This month', period: range(m, 1) },
    { label: 'Last month', period: range(m - 1, 1) },
    { label: 'This quarter', period: range(quarter, 3) },
    { label: 'Last quarter', period: range(quarter - 3, 3) },
    { label: 'This year', period: range(0, 12) },
    { label: 'Last year', period: range(-12, 12) },
  ]
}

/** the error text of a period or null; a completely empty period is valid */
export function validatePeriod(
  period: { from?: string | Date | null; to?: string | Date | null } | null | undefined,
  options: { openStart?: boolean; openEnd?: boolean } = {},
): string | null {
  const { openStart = false, openEnd = true } = options
  const from: string | undefined = toDateInputValue(period?.from)
  const to: string | undefined = toDateInputValue(period?.to)
  if (!from && !to) return null
  if (!from && !openStart) return 'Enter the start'
  if (!to && !openEnd) return 'Enter the end'
  if (from && to && from > to) return 'The end is before the start'
  return null
}
