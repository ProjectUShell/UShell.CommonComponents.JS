import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/InputExamples'

const raw: string = require('!!raw-loader!../examples/InputExamples.tsx').default

const commonInputProps = [
  {
    name: 'size',
    type: "'small' | 'medium' | 'large'",
    default: "'medium'",
    description: 'Height; medium follows the theme density.',
  },
  {
    name: 'invalid',
    type: 'boolean',
    description:
      'Error state (red frame, aria-invalid). Inside a FormField with error it is set automatically.',
  },
  {
    name: 'disabled / readOnly / required',
    type: 'boolean',
    description: 'As in HTML; readOnly shows a sunken background.',
  },
  {
    name: 'className',
    type: 'string',
    description: 'Classes of the frame (the visible box), e.g. a width.',
  },
]

export const FormFieldPage = () => (
  <DocPage
    title='FormField'
    status='new'
    lead='Frame of a form entry: label, control, help text and error message - with the accessibility wiring done.'
    imports={['FormField']}
  >
    <Callout>
      <p>
        The U-Shell controls inside a FormField pick up its id,{' '}
        <InlineCode>aria-describedby</InlineCode>, invalid and required state automatically. You
        never wire label and control by hand.
      </p>
    </Callout>
    <Section title='Examples'>
      <Example
        title='Label, help text, error, horizontal'
        code={region(raw, 'FormFieldExample')}
        layout='column'
      >
        <ex.FormFieldExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'label', type: 'ReactNode', description: 'Label of the control.' },
          { name: 'description', type: 'ReactNode', description: 'Help text below the control.' },
          {
            name: 'error',
            type: 'ReactNode | boolean',
            description: 'Error message; marks the control as invalid. true marks without a text.',
          },
          {
            name: 'required',
            type: 'boolean',
            default: 'false',
            description: 'Required marker (*) and required on the control.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Disables the control.',
          },
          {
            name: 'orientation',
            type: "'vertical' | 'horizontal'",
            default: "'vertical'",
            description: 'Label above or beside the control.',
          },
          { name: 'id', type: 'string', description: 'Id of the control (generated otherwise).' },
        ]}
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Write errors as a solution: "Enter a date after the entry date".',
          'Show errors after the user left the field or submitted.',
        ]}
        donts={[
          'Placeholders instead of labels - they disappear while typing.',
          'Error messages that only say "invalid".',
        ]}
      />
    </Section>
  </DocPage>
)

export const TextInputPage = () => (
  <DocPage
    title='TextInput'
    status='new'
    lead='Single-line text input with optional prefix, suffix and clear button.'
    imports={['TextInput']}
  >
    <Section title='Examples'>
      <Example title='States' code={region(raw, 'TextBasic')}>
        <ex.TextBasic />
      </Example>
      <Example title='Sizes' code={region(raw, 'SizesExample')}>
        <ex.SizesExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'value / defaultValue',
            type: 'string',
            description: 'Controlled or uncontrolled text.',
          },
          {
            name: 'onChange',
            type: '(value: string, event?) => void',
            description: 'Called with the new text.',
          },
          {
            name: 'prefix / suffix',
            type: 'ReactNode',
            description: 'Icon or text before / after the input (e.g. currency, unit).',
          },
          {
            name: 'clearable',
            type: 'boolean',
            default: 'false',
            description: 'Clear button while there is a value.',
          },
          ...commonInputProps,
          { name: 'inputClassName', type: 'string', description: 'Classes of the native input.' },
          {
            name: '...',
            type: 'InputHTMLAttributes',
            description:
              'type, placeholder, maxLength, autoComplete, ...; the ref points to the input.',
          },
        ]}
      />
    </Section>
  </DocPage>
)

export const TextAreaPage = () => (
  <DocPage
    title='TextArea'
    status='new'
    lead='Multi-line text, optionally growing with the content.'
    imports={['TextArea']}
  >
    <Section title='Examples'>
      <Example title='Auto resize with counter' code={region(raw, 'TextAreaExample')}>
        <ex.TextAreaExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'value / defaultValue',
            type: 'string',
            description: 'Controlled or uncontrolled text.',
          },
          {
            name: 'onChange',
            type: '(value: string, event?) => void',
            description: 'Called with the new text.',
          },
          { name: 'rows', type: 'number', default: '3', description: 'Initial height in lines.' },
          {
            name: 'autoResize',
            type: 'boolean',
            default: 'false',
            description: 'Grows with the content up to maxRows.',
          },
          { name: 'maxRows', type: 'number', default: '12', description: 'Limit for autoResize.' },
          {
            name: 'invalid / disabled / readOnly / required',
            type: 'boolean',
            description: 'As TextInput.',
          },
        ]}
      />
    </Section>
  </DocPage>
)

export const NumberInputPage = () => (
  <DocPage
    title='NumberInput'
    status='new'
    lead='Numbers and amounts with locale formatting, fixed decimals, unit, limits and arrow-key stepping.'
    imports={['NumberInput', 'parseLocaleNumber', 'formatLocaleNumber']}
  >
    <Callout>
      <p>
        While the field has the focus it shows the plain number (no thousands separators), otherwise
        the formatted one. Input follows the locale: <InlineCode>1.234,5</InlineCode> in German,{' '}
        <InlineCode>1,234.5</InlineCode> in English; a single <InlineCode>.</InlineCode> in German
        is taken as decimal point.
      </p>
    </Callout>
    <Section title='Examples'>
      <Example title='Amount, hours, percent' code={region(raw, 'NumberExample')}>
        <ex.NumberExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'value / defaultValue',
            type: 'number | null',
            description: 'The number; null = empty.',
          },
          {
            name: 'onChange',
            type: '(value: number | null) => void',
            description: 'Called with each valid input and on blur (rounded to decimals).',
          },
          {
            name: 'decimals',
            type: 'number',
            description: 'Fixed number of decimals (display and rounding).',
          },
          {
            name: 'min / max',
            type: 'number',
            description: 'Limits; values outside are marked invalid, arrow keys stay inside.',
          },
          {
            name: 'step',
            type: 'number',
            default: '1',
            description: 'Step of ↑/↓ (×10 with Shift).',
          },
          {
            name: 'unit / prefix',
            type: 'ReactNode',
            description: "Unit or currency after / before the number, e.g. 'EUR', '%'.",
          },
          {
            name: 'locale',
            type: 'string',
            default: 'browser',
            description: 'Locale for formatting and parsing.',
          },
          {
            name: 'grouping',
            type: 'boolean',
            default: 'true',
            description: 'Thousands separators while not editing.',
          },
          ...commonInputProps,
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['↑ / ↓', 'Increase / decrease by step.'],
          ['Shift+↑ / Shift+↓', 'Ten steps.'],
        ]}
      />
    </Section>
  </DocPage>
)

export const DateInputPage = () => (
  <DocPage
    title='DateInput'
    status='new'
    lead='Date, month or date-time input based on the native picker of the browser (locale order, keyboard input and calendar for free).'
    imports={['DateInput', 'toDateInputValue']}
  >
    <Section title='Examples'>
      <Example title='Date, month, limits' code={region(raw, 'DateExample')}>
        <ex.DateExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'value / defaultValue',
            type: 'string | Date | null',
            description:
              "'YYYY-MM-DD', an ISO string or a Date (read in local time - no day shift by UTC).",
          },
          {
            name: 'onChange',
            type: '(value: string | null) => void',
            description: "'YYYY-MM-DD' (or 'YYYY-MM' for month) or null.",
          },
          {
            name: 'type',
            type: "'date' | 'month' | 'datetime-local'",
            default: "'date'",
            description: 'Kind of value.',
          },
          { name: 'min / max', type: 'string', description: 'Limits in the same format.' },
          ...commonInputProps,
        ]}
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use month for payroll periods, date for days.',
          'Set min/max for date ranges (e.g. exit after entry).',
        ]}
        donts={['Free text fields for dates.']}
      />
    </Section>
  </DocPage>
)
