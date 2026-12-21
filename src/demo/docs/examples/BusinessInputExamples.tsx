import React, { useMemo, useState } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import {
  addMonths,
  Button,
  CurrencyInput,
  DataSourceForm,
  DataSourceTable,
  defaultPeriodPresets,
  DurationInput,
  FormField,
  formatIban,
  formatMinutes,
  formatMoney,
  formatMonth,
  formatPercent,
  formatTaxId,
  IbanInput,
  LocalStoreDataSourceManager,
  MonthInput,
  parseMinutes,
  PercentInput,
  Period,
  PeriodInput,
  showToast,
  TaxIdInput,
  TextInput,
  TimeInput,
  validateIban,
  validatePeriod,
  validateTaxId,
} from '../../../index'

const Row: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className='grid w-full grid-cols-1 items-start gap-4 sm:grid-cols-2'>{children}</div>
)

/** shows the value the component delivers */
const text = (v: unknown): string =>
  typeof v == 'number' ? String(v) : (JSON.stringify(v) ?? 'undefined')

// ------------------------------------------------------------------ amount

// #region CurrencyBasic
export const CurrencyBasic = () => {
  const [amount, setAmount] = useState<number | null>(1250.5)
  return (
    <Row>
      <FormField label='Amount' description={`value = ${text(amount)}`}>
        <CurrencyInput value={amount} onChange={setAmount} />
      </FormField>
      <FormField label='At least 0, at most 10,000' description='Leave the input to see the error'>
        <CurrencyInput defaultValue={12000} min={0} max={10000} />
      </FormField>
    </Row>
  )
}
// #endregion

// #region CurrencySelect
export const CurrencySelect = () => {
  const [amount, setAmount] = useState<number | null>(99.95)
  const [currency, setCurrency] = useState('EUR')
  return (
    <FormField
      label='Price'
      description={`${text(amount)}, ${text(currency)} - JPY has no decimals: the amount is rounded`}
      className='w-80'
    >
      <CurrencyInput
        value={amount}
        onChange={setAmount}
        currency={currency}
        currencies={['EUR', 'CHF', 'USD', 'JPY']}
        onCurrencyChange={setCurrency}
      />
    </FormField>
  )
}
// #endregion

// #region CurrencyDecimals
export const CurrencyDecimals = () => (
  <Row>
    <FormField label='JPY: no decimals'>
      <CurrencyInput defaultValue={12500} currency='JPY' />
    </FormField>
    <FormField label='KWD: three decimals'>
      <CurrencyInput defaultValue={12.5} currency='KWD' />
    </FormField>
    <FormField label='decimals={4}' description='Unit prices, exchange rates'>
      <CurrencyInput defaultValue={0.0825} decimals={4} />
    </FormField>
    <FormField label='Other notation' description="locale='en-US'">
      <CurrencyInput defaultValue={1250.5} currency='USD' locale='en-US' />
    </FormField>
  </Row>
)
// #endregion

// #region CurrencyStates
export const CurrencyStates = () => (
  <Row>
    <CurrencyInput aria-label='Small' size='small' defaultValue={10} />
    <CurrencyInput aria-label='Medium' defaultValue={10} />
    <CurrencyInput aria-label='Large' size='large' defaultValue={10} />
    <CurrencyInput aria-label='Read only' readOnly value={10} currencies={['EUR', 'CHF']} />
    <CurrencyInput aria-label='Disabled' disabled value={10} currencies={['EUR', 'CHF']} />
    <CurrencyInput aria-label='Invalid' invalid defaultValue={10} />
    <CurrencyInput aria-label='Empty' placeholder='0.00' />
    <CurrencyInput aria-label='No currency' currency={null} defaultValue={10} />
  </Row>
)
// #endregion

// ------------------------------------------------------------------ percent

// #region PercentBasic
export const PercentBasic = () => {
  const [rate, setRate] = useState<number | null>(19)
  const [fraction, setFraction] = useState<number | null>(0.19)
  return (
    <Row>
      <FormField label="storedAs='percent' (default)" description={`value = ${text(rate)}`}>
        <PercentInput value={rate} onChange={setRate} />
      </FormField>
      <FormField label="storedAs='fraction'" description={`value = ${text(fraction)}`}>
        <PercentInput value={fraction} onChange={setFraction} storedAs='fraction' />
      </FormField>
    </Row>
  )
}
// #endregion

// #region PercentLimits
export const PercentLimits = () => (
  <Row>
    <FormField label='0 to 100 %'>
      <PercentInput defaultValue={120} min={0} max={100} />
    </FormField>
    <FormField label='As fraction: max={1}' description='Limits like the stored value'>
      <PercentInput defaultValue={1.2} min={0} max={1} storedAs='fraction' />
    </FormField>
    <FormField label='decimals={2}'>
      <PercentInput defaultValue={3.5} decimals={2} />
    </FormField>
    <FormField label='step={0.25}' description='Arrow up / down'>
      <PercentInput defaultValue={3.5} step={0.25} />
    </FormField>
  </Row>
)
// #endregion

// #region PercentStates
export const PercentStates = () => (
  <Row>
    <PercentInput aria-label='Small' size='small' defaultValue={19} />
    <PercentInput aria-label='Medium' defaultValue={19} />
    <PercentInput aria-label='Large' size='large' defaultValue={19} />
    <PercentInput aria-label='Read only' readOnly value={19} />
    <PercentInput aria-label='Disabled' disabled value={19} />
    <PercentInput aria-label='Invalid' invalid defaultValue={19} />
  </Row>
)
// #endregion

// ------------------------------------------------------------------ IBAN

// #region IbanBasic
export const IbanBasic = () => {
  const [iban, setIban] = useState<string | null>('DE89370400440532013000')
  return (
    <FormField label='IBAN' description={`value = ${text(iban)}`} className='w-96'>
      <IbanInput value={iban} onChange={setIban} />
    </FormField>
  )
}
// #endregion

// #region IbanErrors
export const IbanErrors = () => (
  <Row>
    <FormField label='Typing error'>
      <IbanInput defaultValue='DE89370400440532013001' />
    </FormField>
    <FormField label='Too short'>
      <IbanInput defaultValue='DE8937040044' />
    </FormField>
    <FormField label='Unknown country'>
      <IbanInput defaultValue='US89370400440532013000' />
    </FormField>
    <FormField label='No country code'>
      <IbanInput defaultValue='37040044' />
    </FormField>
  </Row>
)
// #endregion

// #region IbanValidation
export const IbanValidation = () => (
  <Row>
    <FormField label="validation='warn'" description='E.g. for old data'>
      <IbanInput defaultValue='DE00370400440532013000' validation='warn' />
    </FormField>
    <FormField label="validation='off'">
      <IbanInput defaultValue='DE00370400440532013000' validation='off' />
    </FormField>
  </Row>
)
// #endregion

// #region IbanStates
export const IbanStates = () => (
  <Row>
    <IbanInput aria-label='Small' size='small' defaultValue='DE89370400440532013000' />
    <IbanInput aria-label='Medium' defaultValue='DE89370400440532013000' />
    <IbanInput aria-label='Large' size='large' defaultValue='DE89370400440532013000' />
    <IbanInput aria-label='Read only' readOnly value='DE89370400440532013000' />
    <IbanInput aria-label='Disabled' disabled value='DE89370400440532013000' />
    <IbanInput aria-label='Empty' placeholder='DE00 0000 0000 0000 0000 00' />
  </Row>
)
// #endregion

// #region IbanHelpers
export const IbanHelpers = () => {
  const [input, setInput] = useState('de89 3704 0044 0532 0130 01')
  return (
    <div className='flex w-full flex-col gap-2 text-sm'>
      <TextInput aria-label='Text' value={input} onChange={setInput} />
      <code>formatIban(...) = {text(formatIban(input))}</code>
      <code>validateIban(...) = {text(validateIban(input))}</code>
    </div>
  )
}
// #endregion

// ------------------------------------------------------------------ tax numbers

// #region TaxIdBasic
export const TaxIdBasic = () => {
  const [taxId, setTaxId] = useState<string | null>('86095742719')
  const [vatId, setVatId] = useState<string | null>('DE123456789')
  return (
    <Row>
      <FormField label="Tax ID (kind='taxId', default)" description={`value = ${text(taxId)}`}>
        <TaxIdInput value={taxId} onChange={setTaxId} />
      </FormField>
      <FormField label="VAT ID (kind='vatId')" description={`value = ${text(vatId)}`}>
        <TaxIdInput value={vatId} onChange={setVatId} kind='vatId' />
      </FormField>
    </Row>
  )
}
// #endregion

// #region TaxIdErrors
export const TaxIdErrors = () => (
  <Row>
    <FormField label='Typing error'>
      <TaxIdInput defaultValue='86095742718' />
    </FormField>
    <FormField label='Too short'>
      <TaxIdInput defaultValue='860957' />
    </FormField>
    <FormField label='Wrong format for the country'>
      <TaxIdInput kind='vatId' defaultValue='DE12345' />
    </FormField>
    <FormField label='Not in the EU'>
      <TaxIdInput kind='vatId' defaultValue='US123456789' />
    </FormField>
    <FormField label="validation='warn'">
      <TaxIdInput defaultValue='86095742718' validation='warn' />
    </FormField>
    <FormField label="validation='off'">
      <TaxIdInput defaultValue='86095742718' validation='off' />
    </FormField>
  </Row>
)
// #endregion

// #region TaxIdStates
export const TaxIdStates = () => (
  <Row>
    <TaxIdInput aria-label='Small' size='small' defaultValue='86095742719' />
    <TaxIdInput aria-label='Medium' defaultValue='86095742719' />
    <TaxIdInput aria-label='Large' size='large' defaultValue='86095742719' />
    <TaxIdInput aria-label='Read only' readOnly value='86095742719' />
    <TaxIdInput aria-label='Disabled' disabled value='86095742719' />
    <TaxIdInput aria-label='Empty' kind='vatId' placeholder='DE123456789' />
  </Row>
)
// #endregion

// #region TaxIdHelpers
export const TaxIdHelpers = () => (
  <div className='flex flex-col gap-1 text-sm'>
    <code>formatTaxId('86095742719') = {text(formatTaxId('86095742719'))}</code>
    <code>validateTaxId('86095742718') = {text(validateTaxId('86095742718'))}</code>
    <code>
      validateTaxId('ATU12345678', 'vatId') = {text(validateTaxId('ATU12345678', 'vatId'))}
    </code>
  </div>
)
// #endregion

// ------------------------------------------------------------------ period

// #region PeriodBasic
export const PeriodBasic = () => {
  const [period, setPeriod] = useState<Period>({ from: '2026-01-01', to: null })
  return (
    <FormField label='Valid' description={`value = ${text(period)}`} className='w-96'>
      <PeriodInput value={period} onChange={setPeriod} />
    </FormField>
  )
}
// #endregion

// #region PeriodOpen
export const PeriodOpen = () => (
  <Row>
    <FormField label='openEnd (default)' description='Until further notice'>
      <PeriodInput defaultValue={{ from: '2026-01-01' }} />
    </FormField>
    <FormField label='openEnd={false}'>
      <PeriodInput defaultValue={{ from: '2026-01-01' }} openEnd={false} />
    </FormField>
    <FormField label='openStart'>
      <PeriodInput defaultValue={{ to: '2026-12-31' }} openStart />
    </FormField>
    <FormField label='Wrong order'>
      <PeriodInput defaultValue={{ from: '2026-12-31', to: '2026-01-01' }} />
    </FormField>
  </Row>
)
// #endregion

// #region PeriodPresets
const today = new Date()
const ownPresets = [
  ...defaultPeriodPresets().slice(0, 2),
  {
    label: 'Next 30 days',
    period: () => ({
      from: new Date().toLocaleDateString('sv'),
      to: new Date(Date.now() + 29 * 86400000).toLocaleDateString('sv'),
    }),
  },
  {
    label: `Fiscal year ${today.getFullYear()}`,
    period: { from: `${today.getFullYear()}-04-01`, to: `${today.getFullYear() + 1}-03-31` },
  },
]

export const PeriodPresets = () => (
  <Row>
    <FormField label='Own quick selection'>
      <PeriodInput presets={ownPresets} />
    </FormField>
    <FormField label='presets={false}'>
      <PeriodInput presets={false} />
    </FormField>
    <FormField label='min / max' description='Only days of 2026'>
      <PeriodInput min='2026-01-01' max='2026-12-31' presets={false} />
    </FormField>
  </Row>
)
// #endregion

// #region PeriodStates
const p2026 = { from: '2026-01-01', to: '2026-12-31' }

export const PeriodStates = () => (
  <Row>
    <PeriodInput aria-label='Small' size='small' defaultValue={p2026} />
    <PeriodInput aria-label='Medium' defaultValue={p2026} />
    <PeriodInput aria-label='Large' size='large' defaultValue={p2026} />
    <PeriodInput aria-label='Read only' readOnly value={p2026} />
    <PeriodInput aria-label='Disabled' disabled value={p2026} />
    <PeriodInput aria-label='Invalid' invalid defaultValue={p2026} />
  </Row>
)
// #endregion

// #region PeriodHelpers
export const PeriodHelpers = () => (
  <div className='flex flex-col gap-1 text-sm'>
    <code>
      {"validatePeriod({ from: '2026-02-01', to: '2026-01-01' })"} ={' '}
      {text(validatePeriod({ from: '2026-02-01', to: '2026-01-01' }))}
    </code>
    {defaultPeriodPresets().map((p) => (
      <code key={p.label}>
        {p.label}: {text(p.period)}
      </code>
    ))}
  </div>
)
// #endregion

// ------------------------------------------------------------------ month

// #region MonthBasic
export const MonthBasic = () => {
  const [month, setMonth] = useState<string | null>('2026-12')
  return (
    <FormField label='Payroll month' description={`value = ${text(month)}`} className='w-72'>
      <MonthInput value={month} onChange={setMonth} />
    </FormField>
  )
}
// #endregion

// #region MonthLimits
const now: string = new Date().toLocaleDateString('sv').substring(0, 7)

export const MonthLimits = () => (
  <Row>
    <FormField label='Not in the future' description='max = this month'>
      <MonthInput defaultValue={now} max={now} />
    </FormField>
    <FormField label='Outside of the limits'>
      <MonthInput defaultValue={addMonths(now, 2)} max={now} />
    </FormField>
    <FormField label='arrows={false}'>
      <MonthInput defaultValue={now} arrows={false} />
    </FormField>
    <FormField label="locale='de'">
      <MonthInput defaultValue='2026-03' locale='de' />
    </FormField>
  </Row>
)
// #endregion

// #region MonthStates
export const MonthStates = () => (
  <Row>
    <MonthInput aria-label='Small' size='small' defaultValue='2026-12' />
    <MonthInput aria-label='Medium' defaultValue='2026-12' />
    <MonthInput aria-label='Large' size='large' defaultValue='2026-12' />
    <MonthInput aria-label='Read only' readOnly value='2026-12' />
    <MonthInput aria-label='Disabled' disabled value='2026-12' />
    <MonthInput aria-label='Not a month' defaultValue='next year' />
  </Row>
)
// #endregion

// ------------------------------------------------------------------ time

// #region TimeBasic
export const TimeBasic = () => {
  const [time, setTime] = useState<string | null>('08:30')
  return (
    <FormField label='Start of work' description={`value = ${text(time)}`} className='w-56'>
      <TimeInput value={time} onChange={setTime} />
    </FormField>
  )
}
// #endregion

// #region TimeLimits
export const TimeLimits = () => (
  <Row>
    <FormField label='06:00 to 22:00'>
      <TimeInput defaultValue='05:00' min='06:00' max='22:00' />
    </FormField>
    <FormField label='step={5}' description='Arrow up / down'>
      <TimeInput defaultValue='08:30' step={5} />
    </FormField>
    <FormField label="locale='en-US'">
      <TimeInput defaultValue='20:30' locale='en-US' />
    </FormField>
    <FormField label="locale='de'">
      <TimeInput defaultValue='20:30' locale='de' />
    </FormField>
  </Row>
)
// #endregion

// #region TimeStates
export const TimeStates = () => (
  <Row>
    <TimeInput aria-label='Small' size='small' defaultValue='08:30' />
    <TimeInput aria-label='Medium' defaultValue='08:30' />
    <TimeInput aria-label='Large' size='large' defaultValue='08:30' />
    <TimeInput aria-label='Read only' readOnly value='08:30' />
    <TimeInput aria-label='Disabled' disabled value='08:30' />
    <TimeInput aria-label='Not a time' defaultValue='25:00' />
  </Row>
)
// #endregion

// ------------------------------------------------------------------ duration

// #region DurationBasic
export const DurationBasic = () => {
  const [minutes, setMinutes] = useState<number | null>(450)
  return (
    <FormField label='Working time' description={`value = ${text(minutes)}`} className='w-56'>
      <DurationInput value={minutes} onChange={setMinutes} />
    </FormField>
  )
}
// #endregion

// #region DurationLimits
export const DurationLimits = () => (
  <Row>
    <FormField label='At most 10 hours'>
      <DurationInput defaultValue={630} max={600} />
    </FormField>
    <FormField label='Time account' description='min={-6000}: negative durations'>
      <DurationInput defaultValue={-75} min={-6000} />
    </FormField>
    <FormField label='More than 24 hours'>
      <DurationInput defaultValue={2310} />
    </FormField>
    <FormField label='step={5}' description='Arrow up / down'>
      <DurationInput defaultValue={30} step={5} />
    </FormField>
  </Row>
)
// #endregion

// #region DurationStates
export const DurationStates = () => (
  <Row>
    <DurationInput aria-label='Small' size='small' defaultValue={450} />
    <DurationInput aria-label='Medium' defaultValue={450} />
    <DurationInput aria-label='Large' size='large' defaultValue={450} />
    <DurationInput aria-label='Read only' readOnly value={450} />
    <DurationInput aria-label='Disabled' disabled value={450} />
    <DurationInput aria-label='Empty' placeholder='0:00' />
  </Row>
)
// #endregion

// #region DurationHelpers
export const DurationHelpers = () => (
  <div className='flex flex-col gap-1 text-sm'>
    {['7:30', '7,5', '7h 30m', '450m', '8', '-1:15', 'abc'].map((t) => (
      <code key={t}>
        parseMinutes('{t}') = {text(parseMinutes(t))}
      </code>
    ))}
    <code>formatMinutes(2310) = {text(formatMinutes(2310))}</code>
  </div>
)
// #endregion

// ------------------------------------------------------------------ value formats of the layout

const f = (name: string, type: string, extra: any = {}) => ({
  name,
  type,
  maxLength: 0,
  summary: '',
  required: false,
  defaultValue: null,
  dbGeneratedIdentity: false,
  setabilityFlags: 7,
  contentConcern: null,
  identityLabel: false,
  filterable: 0,
  systemInternal: false,
  knownValueRangeName: null,
  ...extra,
})

const contractSchema: EntitySchema = {
  name: 'Contract',
  namePlural: 'Contracts',
  inheritedEntityName: null,
  summary: '',
  isBlEntrypoint: true,
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
  fields: [
    f('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
    f('Employee', 'String', { required: true, identityLabel: true }),
    f('Iban', 'String'),
    f('TaxId', 'String'),
    f('Salary', 'Decimal'),
    f('Currency', 'String'),
    f('Bonus', 'Decimal'),
    f('WeeklyTime', 'Int32'),
    f('StartOfWork', 'String'),
    f('ValidFrom', 'DateTime', { required: true }),
    f('ValidTo', 'DateTime'),
    f('FirstPayroll', 'DateTime'),
  ],
} as any

// #region FormatLayout
const contractLayout: any = {
  entityName: 'Contract',
  fieldLayouts: [
    { fieldName: 'Iban', displayLabel: 'IBAN', valueFormat: 'iban' },
    { fieldName: 'TaxId', displayLabel: 'Tax ID', valueFormat: 'taxId', valueFormatCheck: 'warn' },
    {
      fieldName: 'Salary',
      valueFormat: 'currency',
      currencyField: 'Currency',
      currencies: ['EUR', 'CHF'],
    },
    { fieldName: 'Bonus', valueFormat: 'percentFraction', numberMin: 0, numberMax: 1 },
    { fieldName: 'WeeklyTime', valueFormat: 'duration' },
    { fieldName: 'StartOfWork', valueFormat: 'time' },
    {
      fieldName: 'ValidFrom',
      displayLabel: 'Valid',
      valueFormat: 'period',
      periodEndField: 'ValidTo',
      showTimePortion: false,
    },
    { fieldName: 'FirstPayroll', valueFormat: 'month' },
  ],
}
// #endregion

let manager: LocalStoreDataSourceManager | null = null
function useContracts() {
  return useMemo(() => {
    if (!manager) {
      const root: SchemaRoot = {
        entities: [contractSchema],
        relations: [],
        knownValueRanges: [],
      } as any
      manager = new LocalStoreDataSourceManager(root, 'docs-value-formats')
      const base = { TaxId: '86095742719', Bonus: 0.1, WeeklyTime: 2310, StartOfWork: '08:30' }
      ;(manager.tryGetDataSource('Contract') as any).setAllRecords([
        {
          Id: 1,
          Employee: 'Anna Müller',
          Iban: 'DE89370400440532013000',
          Salary: 4250.5,
          Currency: 'EUR',
          ValidFrom: '2026-01-01T00:00:00',
          ValidTo: null,
          FirstPayroll: '2026-01-01T00:00:00',
          ...base,
        },
        {
          Id: 2,
          Employee: 'Lukas Berger',
          Iban: 'CH9300762011623852957',
          Salary: 7800,
          Currency: 'CHF',
          ValidFrom: '2025-07-01T00:00:00',
          ValidTo: '2026-06-30T00:00:00',
          FirstPayroll: '2025-07-01T00:00:00',
          ...base,
          Bonus: 0.075,
        },
      ])
    }
    return manager.tryGetDataSource('Contract')!
  }, [])
}

// #region FormatForm
export const FormatForm = () => (
  <DataSourceForm
    dataSource={useContracts()}
    layout={contractLayout}
    recordKey={1}
    onSaved={() => showToast('Saved')}
  />
)
// #endregion

// #region FormatTable
export const FormatTable = () => (
  <DataSourceTable dataSource={useContracts()} layout={contractLayout} />
)
// #endregion

// #region FormatFunctions
export const FormatFunctions = () => {
  const [locale, setLocale] = useState<string>('de')
  return (
    <div className='flex flex-col items-start gap-1 text-sm'>
      <Button size='small' onClick={() => setLocale(locale == 'de' ? 'en-US' : 'de')}>
        Locale: {locale}
      </Button>
      <code>formatMoney(1250.5, 'EUR') = {formatMoney(1250.5, 'EUR', locale)}</code>
      <code>formatPercent(7.5) = {formatPercent(7.5, { locale })}</code>
      <code>formatMonth('2026-12') = {formatMonth('2026-12', locale)}</code>
    </div>
  )
}
// #endregion
