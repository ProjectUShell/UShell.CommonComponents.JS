import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/BusinessInputExamples'

const raw: string = require('!!raw-loader!../examples/BusinessInputExamples.tsx').default

const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
  /** another region of the file is shown before the code of the example */
  also?: string
}> = ({ name, title, description, also }) => {
  const Component = ex[name] as React.FC
  const code: string = [also ? region(raw, also) : '', region(raw, name)]
    .filter(Boolean)
    .join('\n\n')
  return (
    <Example title={title} description={description} layout='free' code={code}>
      <Component />
    </Example>
  )
}

const commonProps = [
  {
    name: 'validation',
    type: "'error' | 'warn' | 'off'",
    default: "'error'",
    description:
      'A wrong value is marked, only commented or not checked. The text appears in the FormField when the input is left.',
  },
  {
    name: 'size',
    type: "'small' | 'medium' | 'large'",
    default: "'medium'",
    description: 'Height.',
  },
  {
    name: 'invalid / required / disabled / readOnly',
    type: 'boolean',
    description: 'As in all inputs; the first three also come from the FormField.',
  },
  {
    name: 'className / inputClassName',
    type: 'string',
    description: 'Class names of the frame and of the native input. Other props go to the input.',
  },
]

const locale = {
  name: 'locale',
  type: 'string',
  description: 'Default: the language of the browser.',
}

const stepRow = (what: string): [string, React.ReactNode][] => [
  ['ArrowUp / ArrowDown', what],
  ['Shift + ArrowUp / Shift + ArrowDown', 'Ten steps.'],
]

const Unreadable: React.FC<{ value: string; check?: string }> = ({ value, check }) => (
  <Callout title='Text that cannot be read'>
    <span>
      It stays visible and is marked. <InlineCode>onChange</InlineCode> delivers {value}, so a form
      can prevent saving{check ? ` (${check})` : ''}. DataSourceForm does this by itself.
    </span>
  </Callout>
)

export const CurrencyInputPage = () => (
  <DocPage
    title='CurrencyInput'
    status='new'
    lead='Amount with a fixed or selectable currency. The currency decides how many decimals there are.'
    imports={['CurrencyInput', 'formatMoney', 'currencyDecimals']}
  >
    <Section title='Examples'>
      <E name='CurrencyBasic' title='Amount and limits' />
      <E
        name='CurrencySelect'
        title='Selectable currency'
        description='Amount and currency are two values. A currency that is not in the list stays selectable.'
      />
      <E name='CurrencyDecimals' title='Decimals and notation' />
      <E name='CurrencyStates' title='Sizes and states' />
    </Section>
    <Section title='Values'>
      <Unreadable value='NaN' />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable rows={stepRow('One step up or down (step, default 1).')} />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'value / defaultValue', type: 'number | null', description: 'The amount.' },
          {
            name: 'onChange',
            type: '(value: number | null) => void',
            description: 'While typing.',
          },
          {
            name: 'currency',
            type: 'string | null',
            default: "'EUR'",
            description: 'ISO code. null: not chosen yet.',
          },
          { name: 'currencies', type: 'string[]', description: 'The user can choose one of them.' },
          { name: 'onCurrencyChange', type: '(currency: string) => void', description: '' },
          {
            name: 'decimals',
            type: 'number',
            default: 'of the currency',
            description: 'EUR 2, JPY 0, KWD 3. The amount is rounded when the input is left.',
          },
          { name: 'min / max / step', type: 'number', description: 'Limits and arrow keys.' },
          locale,
          ...commonProps,
        ]}
      />
    </Section>
  </DocPage>
)

export const PercentInputPage = () => (
  <DocPage
    title='PercentInput'
    status='new'
    lead='Percentage. Users always type and see percent; the value is stored as 19 or as 0.19.'
    imports={['PercentInput', 'formatPercent']}
  >
    <Section title='Examples'>
      <E name='PercentBasic' title='Stored as percent or as fraction' />
      <E name='PercentLimits' title='Limits, decimals, step' />
      <E name='PercentStates' title='Sizes and states' />
    </Section>
    <Section title='Values'>
      <Unreadable value='NaN' />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable rows={stepRow('One step in percentage points (step, default 1).')} />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'value / defaultValue', type: 'number | null', description: 'See storedAs.' },
          {
            name: 'onChange',
            type: '(value: number | null) => void',
            description: 'While typing.',
          },
          {
            name: 'storedAs',
            type: "'percent' | 'fraction'",
            default: "'percent'",
            description: '19 % is 19 or 0.19.',
          },
          {
            name: 'decimals',
            type: 'number',
            default: 'unlimited',
            description: 'Of the percentage.',
          },
          { name: 'min / max', type: 'number', description: 'Like the stored value.' },
          { name: 'step', type: 'number', default: '1', description: 'In percentage points.' },
          locale,
          ...commonProps,
        ]}
      />
    </Section>
  </DocPage>
)

export const IbanInputPage = () => (
  <DocPage
    title='IbanInput'
    status='new'
    lead='IBAN in groups of four, stored without spaces. Country, length and check digits are checked.'
    imports={['IbanInput', 'validateIban', 'formatIban', 'normalizeCode']}
  >
    <Section title='Examples'>
      <E
        name='IbanBasic'
        title='IBAN'
        description='Pasted text may contain spaces and small letters.'
      />
      <E name='IbanErrors' title='Errors' />
      <E name='IbanValidation' title='Only warn, or no check' />
      <E name='IbanStates' title='Sizes and states' />
      <E
        name='IbanHelpers'
        title='Without the input'
        description='The functions also work without React, e.g. for an import.'
      />
    </Section>
    <Section title='Values'>
      <Prose>
        <p>
          <InlineCode>onChange</InlineCode> also delivers an incomplete or wrong IBAN. Check it with{' '}
          <InlineCode>validateIban</InlineCode> before saving. DataSourceForm does this by itself.
        </p>
      </Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'value / defaultValue', type: 'string | null', description: 'Without spaces.' },
          {
            name: 'onChange',
            type: '(value: string | null) => void',
            description: 'Without spaces, in capitals.',
          },
          ...commonProps,
        ]}
      />
    </Section>
  </DocPage>
)

export const TaxIdInputPage = () => (
  <DocPage
    title='TaxIdInput'
    status='new'
    lead='German tax identification number (11 digits) or VAT identification number of an EU country.'
    imports={['TaxIdInput', 'validateTaxId', 'formatTaxId']}
  >
    <Section title='Examples'>
      <E name='TaxIdBasic' title='Tax ID and VAT ID' />
      <E name='TaxIdErrors' title='Errors, warnings, no check' />
      <E name='TaxIdStates' title='Sizes and states' />
      <E name='TaxIdHelpers' title='Without the input' />
    </Section>
    <Section title='What is checked'>
      <Prose>
        <ul>
          <li>
            <b>taxId</b>: 11 digits, their structure and the check digit.
          </li>
          <li>
            <b>vatId</b>: country code and format of the country. Whether a VAT ID was really
            issued, only the VIES service of the EU knows.
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'kind', type: "'taxId' | 'vatId'", default: "'taxId'", description: '' },
          { name: 'value / defaultValue', type: 'string | null', description: 'Without spaces.' },
          {
            name: 'onChange',
            type: '(value: string | null) => void',
            description: 'Without spaces, in capitals, also when it is still wrong.',
          },
          ...commonProps,
        ]}
      />
    </Section>
  </DocPage>
)

export const PeriodInputPage = () => (
  <DocPage
    title='PeriodInput'
    status='new'
    lead='First and last day of a period in one input, with open end and a quick selection.'
    imports={['PeriodInput', 'validatePeriod', 'defaultPeriodPresets']}
  >
    <Section title='Examples'>
      <E name='PeriodBasic' title='Period' />
      <E name='PeriodOpen' title='Open start and end, wrong order' />
      <E name='PeriodPresets' title='Quick selection and limits' />
      <E name='PeriodStates' title='Sizes and states' />
      <E name='PeriodHelpers' title='Without the input' />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use it for validity, absence and evaluation periods: both days belong to the period.',
        ]}
        donts={['For two independent dates (entry date and birthday): use two DateInputs.']}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'value / defaultValue',
            type: '{ from, to } | null',
            description: "'YYYY-MM-DD', an ISO string, a Date or null (open).",
          },
          {
            name: 'onChange',
            type: '(value: { from: string | null, to: string | null }) => void',
            description: "Both as 'YYYY-MM-DD' or null.",
          },
          {
            name: 'openStart',
            type: 'boolean',
            default: 'false',
            description: 'Only the end is set.',
          },
          {
            name: 'openEnd',
            type: 'boolean',
            default: 'true',
            description: 'Until further notice.',
          },
          {
            name: 'presets',
            type: 'boolean | { label, period }[]',
            default: 'true',
            description: 'This and last month, quarter, year; own list (period may be a function).',
          },
          { name: 'min / max', type: 'string', description: 'First and last selectable day.' },
          { name: 'onBlur', type: '() => void', description: 'The focus leaves the whole input.' },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: '',
          },
          { name: 'invalid / required / disabled / readOnly', type: 'boolean', description: '' },
        ]}
      />
    </Section>
  </DocPage>
)

export const MonthInputPage = () => (
  <DocPage
    title='MonthInput'
    status='new'
    lead='Month and year, typed or changed with the arrows. Works the same in every browser.'
    imports={['MonthInput', 'parseMonth', 'formatMonth', 'addMonths']}
  >
    <Section title='Examples'>
      <E
        name='MonthBasic'
        title='Month'
        description='Type 12/2026, 12.26, 122026, Dec 2026 or 12 (this year).'
      />
      <E name='MonthLimits' title='Limits, without arrows, language' />
      <E name='MonthStates' title='Sizes and states' />
    </Section>
    <Section title='Values'>
      <Unreadable value='the text as it is' check='validateMonth' />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable
        rows={stepRow('Next or previous month; an empty input starts with this month.')}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'value / defaultValue', type: 'string | null', description: "'YYYY-MM'." },
          { name: 'onChange', type: '(value: string | null) => void', description: "'YYYY-MM'." },
          { name: 'min / max', type: 'string', description: "'YYYY-MM'." },
          { name: 'arrows', type: 'boolean', default: 'true', description: 'Buttons at the end.' },
          locale,
          ...commonProps,
        ]}
      />
    </Section>
  </DocPage>
)

export const TimeInputPage = () => (
  <DocPage
    title='TimeInput'
    status='new'
    lead='Time of day that can be typed quickly: 830, 8:30 or 8.'
    imports={['TimeInput', 'parseTime', 'formatTime']}
  >
    <Section title='Examples'>
      <E name='TimeBasic' title='Time' description='Type 830, 8:30, 8.30, 8 or 8:30 pm.' />
      <E name='TimeLimits' title='Limits, step, notation' />
      <E name='TimeStates' title='Sizes and states' />
    </Section>
    <Section title='Values'>
      <Unreadable value='the text as it is' check='validateTime' />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable rows={stepRow('Later or earlier (step, default 15 minutes).')} />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'value / defaultValue',
            type: 'string | null',
            description: "'HH:mm'. Seconds and a date before the time are ignored.",
          },
          { name: 'onChange', type: '(value: string | null) => void', description: "'HH:mm'." },
          { name: 'min / max', type: 'string', description: "'HH:mm'." },
          { name: 'step', type: 'number', default: '15', description: 'Minutes.' },
          locale,
          ...commonProps,
        ]}
      />
    </Section>
  </DocPage>
)

export const DurationInputPage = () => (
  <DocPage
    title='DurationInput'
    status='new'
    lead='Duration in hours and minutes, stored in whole minutes. Also more than 24 hours.'
    imports={['DurationInput', 'parseMinutes', 'formatMinutes']}
  >
    <Section title='Examples'>
      <E
        name='DurationBasic'
        title='Duration'
        description='Type 7:30, 7.5 or 7,5 (hours), 7h 30m or 450m.'
      />
      <E name='DurationLimits' title='Limits, negative, long' />
      <E name='DurationStates' title='Sizes and states' />
      <E name='DurationHelpers' title='Without the input' />
    </Section>
    <Section title='Values'>
      <Unreadable value='NaN' />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable rows={stepRow('Longer or shorter (step, default 15 minutes).')} />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'value / defaultValue', type: 'number | null', description: 'Whole minutes.' },
          {
            name: 'onChange',
            type: '(value: number | null) => void',
            description: 'Whole minutes.',
          },
          {
            name: 'min',
            type: 'number',
            default: '0',
            description: 'In minutes. A negative value allows negative durations.',
          },
          { name: 'max', type: 'number', description: 'In minutes.' },
          { name: 'step', type: 'number', default: '15', description: 'Minutes.' },
          ...commonProps,
        ]}
      />
    </Section>
  </DocPage>
)

export const ValueFormatsPage = () => (
  <DocPage
    title='Value formats'
    status='new'
    lead='valueFormat in the field layout gives a field a business meaning: forms, Guifad and tables use the matching input, check and text.'
    imports={['DataSourceForm', 'DataSourceTable', 'formatValue']}
  >
    <Section title='Examples'>
      <E
        name='FormatForm'
        title='Form'
        description='Wrong values prevent saving. The end of the period and the currency are part of one input, but are saved in their own fields.'
        also='FormatLayout'
      />
      <E name='FormatTable' title='Table' description='The same layout.' />
      <E name='FormatFunctions' title='Functions' description='Formatting without a schema.' />
    </Section>
    <Section title='Formats'>
      <PropsTable
        rows={[
          { name: 'currency', type: 'number', description: 'Amount. currency or currencyField.' },
          { name: 'percent', type: 'number', description: '19 is 19 %.' },
          { name: 'percentFraction', type: 'number', description: '0.19 is 19 %.' },
          { name: 'duration', type: 'number', description: 'Whole minutes.' },
          { name: 'iban', type: 'text', description: 'Stored without spaces.' },
          { name: 'taxId / vatId', type: 'text', description: 'German tax ID, EU VAT ID.' },
          {
            name: 'month',
            type: 'text, date',
            description: "'YYYY-MM', or the first day of the month in a date field.",
          },
          { name: 'time', type: 'text, time', description: "'HH:mm'." },
          {
            name: 'period',
            type: 'date',
            description: 'First day; the last day is in periodEndField.',
          },
        ]}
      />
      <Prose>
        <p>
          A format that does not fit to the data type is ignored. Without{' '}
          <InlineCode>valueFormat</InlineCode> nothing changes.
        </p>
      </Prose>
    </Section>
    <Section title='Field layout'>
      <PropsTable
        rows={[
          { name: 'valueFormat', type: 'string', description: 'See above.' },
          {
            name: 'valueFormatCheck',
            type: "'error' | 'warn'",
            default: "'error'",
            description: 'iban, taxId, vatId: a wrong value prevents saving or only shows a text.',
          },
          { name: 'currency', type: 'string', description: "Fixed ISO code, e.g. 'EUR'." },
          { name: 'currencyField', type: 'string', description: 'Field with the ISO code.' },
          {
            name: 'currencies',
            type: 'string[]',
            description: 'Makes the currency selectable and hides the field currencyField.',
          },
          {
            name: 'periodEndField',
            type: 'string',
            description:
              'Field with the last day; it is hidden. Required fields decide what may be open.',
          },
        ]}
      />
    </Section>
    <Section title='Good to know'>
      <Prose>
        <ul>
          <li>
            Two fields are only combined when both can be changed at the same time. If the start is
            fixed after creation, start and end stay two fields. In the mass edit they are always
            two.
          </li>
          <li>Column filters use the stored value, e.g. minutes for a duration.</li>
        </ul>
      </Prose>
    </Section>
  </DocPage>
)
