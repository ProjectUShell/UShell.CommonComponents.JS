import React from 'react'
import { IDataSourceManagerWidget } from 'ushell-modulebase'
import TextInput from '../controls/TextInput'
import TextArea from '../controls/TextArea'
import NumberInput from '../controls/NumberInput'
import DateInput from '../controls/DateInput'
import Switch from '../controls/Switch'
import Select from '../controls/Select'
import Button from '../controls/Button'
import { newGuid } from '../utils/Guid'
import LookupField from './LookupField'
import { SchemaFormField } from './schemaFields'
import CurrencyInput from '../controls/CurrencyInput'
import DurationInput from '../controls/DurationInput'
import IbanInput from '../controls/IbanInput'
import MonthInput from '../controls/MonthInput'
import PercentInput from '../controls/PercentInput'
import PeriodInput from '../controls/PeriodInput'
import TaxIdInput from '../controls/TaxIdInput'
import TimeInput from '../controls/TimeInput'
import { validateMonth } from '../controls/businessValues'
import { monthOfValue } from './valueFormats'

export interface SchemaFieldControlProps {
  field: SchemaFormField
  value: any
  onChange: (value: any) => void
  onBlur?: () => void
  readOnly?: boolean
  disabled?: boolean
  /** resolves lookups (foreign keys); without it a lookup is a plain input of the key */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** "New ..." of a lookup field (only when the field allows it) - returns the new key */
  onCreateLookupRecord?: (field: SchemaFormField) => unknown | Promise<unknown>
  /** value of another field: the end of a period, the currency of an amount */
  getOtherValue?: (fieldName: string) => any
  setOtherValue?: (fieldName: string, value: any) => void
  id?: string
  className?: string
  /** accessible name when there is no FormField label */
  'aria-label'?: string
}

const yesNo = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
]

function isMidnight(value: any): boolean {
  if (value === null || value === undefined || value === '') return false
  if (typeof value == 'string' && /^\d{4}-\d{2}-\d{2}(T00:00(:00(\.0+)?)?)?$/.test(value)) return true
  const d: Date = value instanceof Date ? value : new Date(value)
  return !Number.isNaN(d.getTime()) && d.getHours() == 0 && d.getMinutes() == 0 && d.getSeconds() == 0
}

/** a date / date time value as the input expects it ('YYYY-MM-DD' / 'YYYY-MM-DDTHH:mm') */
function timeText(value: any): string {
  if (value === null || value === undefined || value === '') return ''
  if (typeof value == 'string') {
    const m = value.match(/T?(\d{2}:\d{2})/)
    if (m) return m[1]
  }
  const d: Date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${two(d.getHours())}:${two(d.getMinutes())}`
}

/**
 * The control of a schema field: text, multi line text, number (with unit), date, date and time,
 * time, switch (or Yes/No select for nullable booleans), GUID with "Generate", fixed choices and
 * lookups (`LookupSelect`); with a `valueFormat` the business inputs (amount, IBAN, period, ...). Put it into a `FormField` (label, help, error).
 */
const SchemaFieldControl: React.FC<SchemaFieldControlProps> = ({
  field,
  value,
  onChange,
  onBlur,
  readOnly = false,
  disabled = false,
  dataSourceManager,
  onCreateLookupRecord,
  getOtherValue,
  setOtherValue,
  id,
  className,
  'aria-label': ariaLabel,
}) => {
  const common = { id, disabled, onBlur, className, 'aria-label': ariaLabel }

  if (field.valueFormat) {
    const input = { ...common, readOnly }
    const text: string | null = value === null || value === undefined ? null : String(value)
    const number: number | null = value === null || value === undefined || value === '' ? null : Number(value)
    const checked = { ...input, validation: field.valueFormatCheck ?? 'error' } as const
    const numeric = { ...input, value: number, onChange, min: field.min, max: field.max }
    switch (field.valueFormat) {
      case 'currency':
        return (
          <CurrencyInput
            {...numeric}
            decimals={field.kind == 'integer' ? 0 : field.decimals}
            currency={
              (field.currencyField && getOtherValue?.(field.currencyField)) || field.currency || null
            }
            currencies={setOtherValue && field.currencyField ? field.currencies : undefined}
            onCurrencyChange={(c) => setOtherValue?.(field.currencyField!, c)}
          />
        )
      case 'percent':
      case 'percentFraction':
        return (
          <PercentInput
            {...numeric}
            decimals={field.kind == 'integer' ? 0 : field.decimals}
            storedAs={field.valueFormat == 'percent' ? 'percent' : 'fraction'}
          />
        )
      case 'duration':
        return <DurationInput {...numeric} />
      case 'iban':
        return <IbanInput {...checked} value={text} onChange={onChange} />
      case 'taxId':
      case 'vatId':
        return <TaxIdInput {...checked} value={text} onChange={onChange} kind={field.valueFormat} />
      case 'time':
        return <TimeInput {...input} value={text} onChange={onChange} />
      case 'month':
        return (
          <MonthInput
            {...input}
            value={monthOfValue(value)}
            // a date field stores the first day of the month
            onChange={(m) =>
              onChange(m && field.kind != 'text' && !validateMonth(m) ? `${m}-01` : m)
            }
          />
        )
      case 'period': {
        const end: SchemaFormField | undefined = field.periodEnd
        if (!end || !setOtherValue) break
        return (
          <PeriodInput
            id={id}
            aria-label={ariaLabel ?? field.label}
            className={className}
            disabled={disabled}
            readOnly={readOnly}
            onBlur={onBlur}
            value={{ from: value, to: getOtherValue?.(end.name) }}
            openStart={!field.required}
            openEnd={!end.required}
            onChange={(p) => {
              onChange(p.from)
              setOtherValue(end.name, p.to)
            }}
          />
        )
      }
    }
  }

  switch (field.kind) {
    case 'lookup':
      if (dataSourceManager && field.lookupEntityName)
        return (
          <LookupField
            dataSourceManager={dataSourceManager}
            entityName={field.lookupEntityName}
            value={value ?? null}
            onChange={(v: unknown) => onChange(v ?? null)}
            readOnly={readOnly}
            disabled={disabled}
            clearable={!field.required}
            onBlur={onBlur}
            id={id}
            aria-label={ariaLabel}
            className={className}
            onCreateNew={
              onCreateLookupRecord && field.allowCreate
                ? () => onCreateLookupRecord(field)
                : undefined
            }
          />
        )
      return (
        <TextInput
          {...common}
          value={value === null || value === undefined ? '' : String(value)}
          onChange={(v) => onChange(v === '' ? null : /^\d+$/.test(v) ? Number(v) : v)}
          readOnly={readOnly}
        />
      )
    case 'choice':
      return (
        <Select
          options={(field.choices ?? []).map((c) => ({ value: c.value, label: c.label }))}
          value={value ?? null}
          onChange={(v: unknown) => onChange(v ?? null)}
          clearable={!field.required}
          readOnly={readOnly}
          disabled={disabled}
          onBlur={onBlur}
          id={id}
          aria-label={ariaLabel}
          className={className}
        />
      )
    case 'boolean':
      if (field.booleanAsSelect)
        return (
          <Select
            options={yesNo}
            value={value === true || value === false ? value : null}
            onChange={(v: boolean | null) => onChange(v ?? null)}
            clearable={!field.required}
            searchable={false}
            readOnly={readOnly}
            disabled={disabled}
            onBlur={onBlur}
            id={id}
            aria-label={ariaLabel}
            className={className}
          />
        )
      return (
        <div className='min-h-control flex items-center'>
          <Switch
            id={id}
            aria-label={ariaLabel}
            checked={!!value}
            onChange={(checked) => onChange(checked)}
            disabled={disabled || readOnly}
            onBlur={onBlur}
            className={className}
            aria-readonly={readOnly || undefined}
          />
        </div>
      )
    case 'integer':
    case 'number':
      return (
        <NumberInput
          {...common}
          value={value === '' || value === undefined ? null : value === null ? null : Number(value)}
          onChange={(v) => onChange(v)}
          decimals={field.kind == 'integer' ? 0 : field.decimals}
          min={field.min}
          max={field.max}
          unit={field.unit}
          // keys and identities are numbers, not amounts
          grouping={field.kind == 'integer' && (field.isKey || field.dbGenerated) ? false : undefined}
          readOnly={readOnly}
        />
      )
    case 'date':
      return (
        <DateInput
          {...common}
          type='date'
          value={value ?? null}
          onChange={(v) => onChange(v)}
          readOnly={readOnly}
        />
      )
    case 'datetime':
      // read only: a time of 00:00 is not shown (like in tables); editable keeps the time input
      if (readOnly && isMidnight(value))
        return <DateInput {...common} type='date' value={value ?? null} readOnly />
      return (
        <DateInput
          {...common}
          type='datetime-local'
          value={value ?? null}
          onChange={(v) => onChange(v ? (v.length == 16 ? v + ':00' : v) : null)}
          readOnly={readOnly}
        />
      )
    case 'time':
      return (
        <TextInput
          {...common}
          type='time'
          value={timeText(value)}
          onChange={(v) => onChange(v === '' ? null : v)}
          readOnly={readOnly}
        />
      )
    case 'guid':
      return (
        <div className='flex items-start gap-2'>
          <TextInput
            {...common}
            className={['flex-1', className].filter(Boolean).join(' ')}
            inputClassName='font-mono'
            value={value ?? ''}
            onChange={(v) => onChange(v === '' ? null : v)}
            readOnly={readOnly}
          />
          {!readOnly && !disabled && (
            <Button variant='secondary' onClick={() => onChange(newGuid())}>
              Generate
            </Button>
          )}
        </div>
      )
    case 'multiline':
      return (
        <TextArea
          id={id}
          aria-label={ariaLabel}
          disabled={disabled}
          onBlur={onBlur}
          className={className}
          value={value ?? ''}
          onChange={(v) => onChange(v === '' && !field.required ? null : v)}
          readOnly={readOnly}
          autoResize
          maxRows={12}
          maxLength={field.maxLength}
        />
      )
    default:
      return (
        <TextInput
          {...common}
          value={value === null || value === undefined ? '' : String(value)}
          onChange={(v) => onChange(v === '' && !field.required ? null : v)}
          readOnly={readOnly}
          maxLength={field.maxLength}
          suffix={field.unit}
        />
      )
  }
}

export default SchemaFieldControl
