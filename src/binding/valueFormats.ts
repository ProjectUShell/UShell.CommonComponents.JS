/*
 * `valueFormat` of a field layout: a business meaning (amount, IBAN, period, ...) on top of the data
 * type. Forms get the matching input, checks and tables the matching text.
 */
import {
  formatMinutes,
  formatIban,
  formatMoney,
  formatMonth,
  formatPercent,
  formatTaxId,
  formatTime,
  parseMonth,
  validateIban,
  validateMonth,
  validatePeriod,
  validateTaxId,
  validateTime,
} from '../controls/businessValues'
import { normalizeTime } from '../controls/TimeInput'
import type { FieldValueFormat } from '../[Move2LayoutDescription]/FieldLayout'
import type { FormFieldKind, SchemaFormField } from './schemaFields'

/** data types a format works with; with any other type the format is ignored */
const kindsOf: { [format in FieldValueFormat]: FormFieldKind[] } = {
  currency: ['number', 'integer'],
  percent: ['number', 'integer'],
  percentFraction: ['number'],
  duration: ['integer', 'number'],
  iban: ['text'],
  taxId: ['text'],
  vatId: ['text'],
  month: ['text', 'date', 'datetime'],
  time: ['text', 'time'],
  period: ['date', 'datetime'],
}

/** the format if it exists and fits to the data type, otherwise undefined */
export function usableValueFormat(
  format: string | null | undefined,
  kind: FormFieldKind,
): FieldValueFormat | undefined {
  const f = format as FieldValueFormat
  return format && kindsOf[f]?.includes(kind) ? f : undefined
}

/** 'YYYY-MM' of a stored month (a text, or the first day of the month in a date field) */
export function monthOfValue(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null
  if (value instanceof Date)
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`
  return parseMonth(String(value)) ?? String(value)
}

/**
 * The error text of a value (not empty) for its format, or null. `record` is needed for formats that
 * use a second field (period).
 */
export function validateValueFormat(
  field: SchemaFormField,
  value: unknown,
  otherValue?: (fieldName: string) => unknown,
): string | null {
  switch (field.valueFormat) {
    case 'iban':
      return validateIban(String(value))
    case 'taxId':
    case 'vatId':
      return validateTaxId(String(value), field.valueFormat)
    case 'month':
      return validateMonth(monthOfValue(value))
    case 'time':
      return validateTime(normalizeTime(String(value)))
    case 'duration':
      return Number.isNaN(Number(value)) ? 'Enter a duration, e.g. 7:30 or 7.5' : null
    case 'currency':
      return Number.isNaN(Number(value)) ? 'Enter an amount' : null
    case 'percent':
    case 'percentFraction':
      return Number.isNaN(Number(value)) ? 'Enter a number' : null
    case 'period': {
      const end: SchemaFormField | undefined = field.periodEnd
      if (!end || !otherValue) return null
      return validatePeriod(
        { from: value as string, to: otherValue(end.name) as string },
        { openStart: !field.required, openEnd: !end.required },
      )
    }
    default:
      return null
  }
}

/** the text of a value in its format (tables, read only views); null = no own text */
export function formatValue(
  format: FieldValueFormat | undefined,
  value: unknown,
  options: { currency?: string | null; decimals?: number } = {},
): string | null {
  if (!format || format == 'period') return null
  if (value === null || value === undefined || value === '') return ''
  switch (format) {
    case 'currency':
      return formatMoney(Number(value), options.currency)
    case 'percent':
      return formatPercent(Number(value), { decimals: options.decimals })
    case 'percentFraction':
      return formatPercent(Number(value), { storedAs: 'fraction', decimals: options.decimals })
    case 'duration':
      return `${formatMinutes(Number(value))} h`
    case 'iban':
      return formatIban(String(value))
    case 'taxId':
    case 'vatId':
      return formatTaxId(String(value), format)
    case 'month':
      return formatMonth(monthOfValue(value))
    case 'time':
      return formatTime(normalizeTime(String(value)))
  }
}
