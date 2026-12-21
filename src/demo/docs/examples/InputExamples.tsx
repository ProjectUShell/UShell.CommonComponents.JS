import React, { useState } from 'react'
import {
  Icon,
  Button,
  Checkbox,
  DateInput,
  formatLocaleNumber,
  FormField,
  NumberInput,
  parseLocaleNumber,
  RadioGroup,
  Select,
  Switch,
  TextArea,
  TextInput,
  toDateInputValue,
} from '../../../index'

// #region TextBasic
export const TextBasic = () => {
  const [name, setName] = useState('Anna Müller')
  return (
    <div className='flex w-80 flex-col gap-3'>
      <TextInput aria-label='Name' value={name} onChange={setName} clearable />
      <TextInput
        aria-label='Search'
        placeholder='Search employees…'
        prefix={<Icon name='search' />}
      />
      <TextInput
        aria-label='E-mail'
        type='email'
        placeholder='name@company.com'
        prefix={<Icon name='mail' />}
      />
      <TextInput aria-label='Read only' value='EMP-00042' readOnly />
      <TextInput aria-label='Disabled' value='Not editable' disabled />
    </div>
  )
}
// #endregion

// #region TextControlled
export const TextControlled = () => {
  const [name, setName] = useState('Anna Müller')
  return (
    <div className='flex w-80 flex-col gap-3'>
      <FormField label='Controlled' description={`value = "${name}"`}>
        <TextInput value={name} onChange={setName} />
      </FormField>
      <FormField label='Uncontrolled' description='defaultValue; read it with a ref or the form'>
        <TextInput defaultValue='Jonas Weber' />
      </FormField>
      <FormField label='Empty with placeholder'>
        <TextInput placeholder='e.g. Müller' />
      </FormField>
    </div>
  )
}
// #endregion

// #region TextPrefixSuffix
export const TextPrefixSuffix = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='Icon prefix'>
      <TextInput placeholder='Search invoices…' prefix={<Icon name='search' />} />
    </FormField>
    <FormField label='Text prefix'>
      <TextInput defaultValue='portal.company.com' prefix='https://' />
    </FormField>
    <FormField label='Text suffix'>
      <TextInput defaultValue='a.mueller' suffix='@company.com' />
    </FormField>
    <FormField label='Prefix and suffix'>
      <TextInput defaultValue='4250.50' prefix='Gross' suffix='EUR' />
    </FormField>
  </div>
)
// #endregion

// #region TextClearable
export const TextClearable = () => {
  const [query, setQuery] = useState('Müller')
  return (
    <div className='flex w-80 flex-col gap-2'>
      <TextInput
        aria-label='Search employees'
        prefix={<Icon name='search' />}
        value={query}
        onChange={setQuery}
        clearable
        placeholder='Search employees…'
      />
      <span className='text-sm text-fg-muted'>
        The clear button appears while there is text; onChange gets an empty string.
      </span>
    </div>
  )
}
// #endregion

// #region TextStates
export const TextStates = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='Read-only' description='Selectable, sunken background'>
      <TextInput value='EMP-00042' readOnly />
    </FormField>
    <FormField label='Disabled'>
      <TextInput value='Not editable' disabled />
    </FormField>
    <FormField label='Invalid' error='Enter a valid e-mail address.'>
      <TextInput defaultValue='anna.mueller@' type='email' />
    </FormField>
    <FormField label='Required' required>
      <TextInput placeholder='Last name' />
    </FormField>
    <FormField label='invalid prop (no FormField message)'>
      <TextInput defaultValue='DE00' invalid />
    </FormField>
  </div>
)
// #endregion

// #region TextTypes
export const TextTypes = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='E-mail'>
      <TextInput type='email' placeholder='name@company.com' autoComplete='email' />
    </FormField>
    <FormField label='Password'>
      <TextInput type='password' defaultValue='secret' autoComplete='current-password' />
    </FormField>
    <FormField label='Phone'>
      <TextInput type='tel' placeholder='+49 30 1234567' />
    </FormField>
    <FormField label='Website'>
      <TextInput type='url' placeholder='https://' />
    </FormField>
  </div>
)
// #endregion

// #region TextMaxLength
export const TextMaxLength = () => {
  const [code, setCode] = useState('DE89')
  return (
    <div className='w-80'>
      <FormField label='Short code' description={`${code.length} / 10 characters`}>
        <TextInput value={code} onChange={setCode} maxLength={10} />
      </FormField>
    </div>
  )
}
// #endregion

// #region SizesExample
export const SizesExample = () => (
  <div className='flex w-full max-w-2xl flex-wrap items-center gap-3'>
    <TextInput size='small' aria-label='small' placeholder='small' className='w-40' />
    <TextInput aria-label='medium' placeholder='medium' className='w-40' />
    <TextInput size='large' aria-label='large' placeholder='large' className='w-40' />
    <Button size='large' variant='primary'>
      Search
    </Button>
  </div>
)
// #endregion

// #region TextWidth
export const TextWidth = () => (
  <div className='flex w-full max-w-2xl flex-col gap-3'>
    <TextInput aria-label='Zip code' placeholder='Zip' className='w-24' />
    <TextInput aria-label='City' placeholder='City (w-64)' className='w-64' />
    <TextInput aria-label='Street' placeholder='Street (full width, default)' />
  </div>
)
// #endregion

// #region FormFieldExample
export const FormFieldExample = () => {
  const [iban, setIban] = useState('DE89 3704 0044')
  const valid: boolean = iban.replace(/\s/g, '').length == 22
  return (
    <div className='flex w-96 flex-col gap-4'>
      <FormField label='Last name' required>
        <TextInput defaultValue='Müller' />
      </FormField>
      <FormField
        label='IBAN'
        description='22 characters, spaces are ignored'
        error={!valid && 'The IBAN is incomplete'}
        required
      >
        <TextInput value={iban} onChange={setIban} />
      </FormField>
      <FormField label='Cost center' orientation='horizontal'>
        <TextInput defaultValue='4711' />
      </FormField>
    </div>
  )
}
// #endregion

// #region FormFieldParts
export const FormFieldParts = () => (
  <div className='flex w-96 flex-col gap-4'>
    <FormField label='Label only'>
      <TextInput defaultValue='Anna' />
    </FormField>
    <FormField label='With description' description='As on the ID card'>
      <TextInput defaultValue='Anna Maria' />
    </FormField>
    <FormField label='Required' required description='The * is added automatically'>
      <TextInput />
    </FormField>
    <FormField description='No label: the control needs its own aria-label'>
      <TextInput aria-label='Personnel no.' defaultValue='EMP-00042' />
    </FormField>
  </div>
)
// #endregion

// #region FormFieldErrors
export const FormFieldErrors = () => {
  const [hours, setHours] = useState<number | null>(52)
  return (
    <div className='flex w-96 flex-col gap-4'>
      <FormField
        label='Weekly hours'
        description='At most 48 hours'
        error={hours !== null && hours > 48 && 'Enter at most 48 hours.'}
      >
        <NumberInput value={hours} onChange={setHours} unit='h' />
      </FormField>
      <FormField label='Error without text' error description='error={true} only marks the field'>
        <TextInput defaultValue='4711-x' />
      </FormField>
    </div>
  )
}
// #endregion

// #region FormFieldDisabled
export const FormFieldDisabled = () => (
  <div className='flex w-96 flex-col gap-4'>
    <FormField label='Personnel no.' disabled description='Assigned by the system'>
      <TextInput defaultValue='EMP-00042' />
    </FormField>
    <FormField label='Department' disabled>
      <Select options={[{ value: 'pay', label: 'Payroll' }]} defaultValue='pay' />
    </FormField>
  </div>
)
// #endregion

// #region FormFieldHorizontal
export const FormFieldHorizontal = () => (
  <div className='flex w-full max-w-xl flex-col gap-3'>
    <FormField label='Last name' orientation='horizontal' required>
      <TextInput defaultValue='Müller' />
    </FormField>
    <FormField label='Entry date' orientation='horizontal'>
      <DateInput defaultValue='2019-04-01' />
    </FormField>
    <FormField
      label='Gross salary'
      orientation='horizontal'
      description='Per month'
      error='Above the salary band of the position.'
    >
      <NumberInput defaultValue={9800} decimals={2} unit='EUR' />
    </FormField>
  </div>
)
// #endregion

// #region FormFieldControls
export const FormFieldControls = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='TextInput' error='Error text'>
      <TextInput defaultValue='Anna' />
    </FormField>
    <FormField label='TextArea' error='Error text'>
      <TextArea rows={1} defaultValue='Note' />
    </FormField>
    <FormField label='NumberInput' error='Error text'>
      <NumberInput defaultValue={12} />
    </FormField>
    <FormField label='DateInput' error='Error text'>
      <DateInput defaultValue='2024-04-01' />
    </FormField>
    <FormField label='Select' error='Error text'>
      <Select options={[{ value: 1, label: 'Permanent' }]} defaultValue={1} />
    </FormField>
    <FormField label='RadioGroup' error='Error text'>
      <RadioGroup
        orientation='horizontal'
        options={[
          { value: 'm', label: 'Monthly' },
          { value: 'y', label: 'Yearly' },
        ]}
      />
    </FormField>
    <FormField error='Error text'>
      <Checkbox label='Checkbox' />
    </FormField>
    <FormField label='Switch' disabled>
      <Switch label='Disabled by FormField' />
    </FormField>
  </div>
)
// #endregion

// #region TextAreaExample
export const TextAreaExample = () => {
  const [note, setNote] = useState('')
  return (
    <div className='flex w-96 flex-col gap-1'>
      <FormField label='Note' description={`${note.length} / 500`}>
        <TextArea
          value={note}
          onChange={setNote}
          maxLength={500}
          rows={2}
          autoResize
          placeholder='Grows with the text'
        />
      </FormField>
    </div>
  )
}
// #endregion

// #region TextAreaRows
export const TextAreaRows = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3'>
    <FormField label='rows={1}'>
      <TextArea rows={1} placeholder='One line' />
    </FormField>
    <FormField label='rows={3} (default)'>
      <TextArea placeholder='Three lines' />
    </FormField>
    <FormField label='rows={6}'>
      <TextArea rows={6} placeholder='Six lines' />
    </FormField>
  </div>
)
// #endregion

// #region TextAreaAutoResize
export const TextAreaAutoResize = () => {
  const [text, setText] = useState(
    'Contract extended until 31.12.2025.\nSalary adjustment from 01.07.',
  )
  return (
    <div className='w-96'>
      <FormField label='Remarks' description='autoResize, at most 4 rows - then it scrolls'>
        <TextArea value={text} onChange={setText} rows={1} autoResize maxRows={4} />
      </FormField>
    </div>
  )
}
// #endregion

// #region TextAreaStates
export const TextAreaStates = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='Read-only'>
      <TextArea rows={2} value='Approved by M. Weber on 12.04.2024.' readOnly />
    </FormField>
    <FormField label='Disabled'>
      <TextArea rows={2} value='Not editable' disabled />
    </FormField>
    <FormField label='Invalid' error='Give a reason for the termination.' required>
      <TextArea rows={2} />
    </FormField>
    <FormField label='Uncontrolled' description='defaultValue'>
      <TextArea rows={2} defaultValue='Initial text' />
    </FormField>
  </div>
)
// #endregion

// #region NumberExample
export const NumberExample = () => {
  const [salary, setSalary] = useState<number | null>(4250.5)
  const [hours, setHours] = useState<number | null>(38.5)
  const [rate, setRate] = useState<number | null>(19)
  return (
    <div className='grid w-full max-w-xl grid-cols-1 gap-4 sm:grid-cols-3'>
      <FormField label='Gross salary'>
        <NumberInput value={salary} onChange={setSalary} decimals={2} unit='EUR' min={0} />
      </FormField>
      <FormField label='Weekly hours' description='0 – 48, ↑/↓ steps 0.5'>
        <NumberInput value={hours} onChange={setHours} min={0} max={48} step={0.5} unit='h' />
      </FormField>
      <FormField label='VAT rate'>
        <NumberInput value={rate} onChange={setRate} decimals={0} unit='%' max={100} />
      </FormField>
      <span className='col-span-full text-xs text-fg-muted'>
        Values: {JSON.stringify({ salary, hours, rate })}
      </span>
    </div>
  )
}
// #endregion

// #region NumberDecimals
export const NumberDecimals = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-4'>
    <FormField label='Unlimited'>
      <NumberInput defaultValue={1234.5678} />
    </FormField>
    <FormField label='decimals={0}'>
      <NumberInput defaultValue={1234.5678} decimals={0} />
    </FormField>
    <FormField label='decimals={2}'>
      <NumberInput defaultValue={1234.5678} decimals={2} />
    </FormField>
    <FormField label='decimals={4}'>
      <NumberInput defaultValue={1234.5678} decimals={4} />
    </FormField>
  </div>
)
// #endregion

// #region NumberAffixes
export const NumberAffixes = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-4'>
    <FormField label='unit (currency)'>
      <NumberInput defaultValue={4250.5} decimals={2} unit='EUR' />
    </FormField>
    <FormField label='prefix (currency)'>
      <NumberInput defaultValue={4250.5} decimals={2} prefix='€' />
    </FormField>
    <FormField label='unit (percent)'>
      <NumberInput defaultValue={19} unit='%' />
    </FormField>
    <FormField label='unit (hours)'>
      <NumberInput defaultValue={38.5} unit='h' />
    </FormField>
  </div>
)
// #endregion

// #region NumberLimits
export const NumberLimits = () => {
  const [days, setDays] = useState<number | null>(32)
  return (
    <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3'>
      <FormField label='Vacation days' description='min 0, max 30 - out of range is marked'>
        <NumberInput value={days} onChange={setDays} min={0} max={30} decimals={0} />
      </FormField>
      <FormField label='Step 0.25' description='↑/↓ in quarter hours'>
        <NumberInput defaultValue={7.75} step={0.25} unit='h' decimals={2} />
      </FormField>
      <FormField label='Step 100' description='Shift+↑ adds 1,000'>
        <NumberInput defaultValue={2500} step={100} unit='EUR' min={0} />
      </FormField>
    </div>
  )
}
// #endregion

// #region NumberLocale
export const NumberLocale = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3'>
    <FormField label='de-DE'>
      <NumberInput defaultValue={1234567.89} decimals={2} locale='de-DE' unit='EUR' />
    </FormField>
    <FormField label='en-US'>
      <NumberInput defaultValue={1234567.89} decimals={2} locale='en-US' prefix='$' />
    </FormField>
    <FormField label='de-CH'>
      <NumberInput defaultValue={1234567.89} decimals={2} locale='de-CH' unit='CHF' />
    </FormField>
  </div>
)
// #endregion

// #region NumberGrouping
export const NumberGrouping = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3'>
    <FormField label='With grouping (default)'>
      <NumberInput defaultValue={1250000} />
    </FormField>
    <FormField label='grouping={false}' description='For years, numbers, IDs'>
      <NumberInput defaultValue={2024} grouping={false} decimals={0} />
    </FormField>
    <FormField label='Empty (null)' description='placeholder while empty'>
      <NumberInput defaultValue={null} placeholder='No bonus' unit='EUR' />
    </FormField>
  </div>
)
// #endregion

// #region NumberStates
export const NumberStates = () => (
  <div className='flex w-full max-w-2xl flex-col gap-4'>
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
      <FormField label='Read-only'>
        <NumberInput defaultValue={4250.5} decimals={2} unit='EUR' readOnly />
      </FormField>
      <FormField label='Disabled'>
        <NumberInput defaultValue={4250.5} decimals={2} unit='EUR' disabled />
      </FormField>
      <FormField label='Invalid' error='Enter the gross salary.' required>
        <NumberInput unit='EUR' />
      </FormField>
    </div>
    <div className='flex flex-wrap items-center gap-3'>
      <NumberInput aria-label='small' size='small' defaultValue={12} unit='h' className='w-32' />
      <NumberInput aria-label='medium' defaultValue={12} unit='h' className='w-32' />
      <NumberInput aria-label='large' size='large' defaultValue={12} unit='h' className='w-32' />
    </div>
  </div>
)
// #endregion

// #region NumberHelpers
export const NumberHelpers = () => {
  const [text, setText] = useState('1.234,5')
  const parsed = parseLocaleNumber(text, 'de-DE')
  return (
    <div className='flex w-full max-w-xl flex-col gap-2 text-sm'>
      <FormField label='Text in de-DE'>
        <TextInput value={text} onChange={setText} />
      </FormField>
      <span className='text-fg-muted'>
        parseLocaleNumber → {String(parsed)}, formatLocaleNumber (en-US, 2 decimals) →{' '}
        {formatLocaleNumber(parsed, { locale: 'en-US', decimals: 2 })}
      </span>
    </div>
  )
}
// #endregion

// #region DateExample
export const DateExample = () => {
  const [entry, setEntry] = useState<string | null>('2024-04-01')
  return (
    <div className='grid w-full max-w-xl grid-cols-1 gap-4 sm:grid-cols-3'>
      <FormField label='Entry date'>
        <DateInput value={entry} onChange={setEntry} />
      </FormField>
      <FormField label='Payroll month'>
        <DateInput type='month' defaultValue='2024-05' />
      </FormField>
      <FormField label='Exit date' description='not before the entry'>
        <DateInput min={entry ?? undefined} />
      </FormField>
    </div>
  )
}
// #endregion

// #region DateTypes
export const DateTypes = () => {
  const [day, setDay] = useState<string | null>('2024-04-15')
  const [month, setMonth] = useState<string | null>('2024-04')
  const [moment, setMoment] = useState<string | null>('2024-04-15T08:30')
  return (
    <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3'>
      <FormField label="type='date'" description={`value = ${JSON.stringify(day)}`}>
        <DateInput value={day} onChange={setDay} />
      </FormField>
      <FormField label="type='month'" description={`value = ${JSON.stringify(month)}`}>
        <DateInput type='month' value={month} onChange={setMonth} />
      </FormField>
      <FormField label="type='datetime-local'" description={`value = ${JSON.stringify(moment)}`}>
        <DateInput type='datetime-local' value={moment} onChange={setMoment} />
      </FormField>
    </div>
  )
}
// #endregion

// #region DateValues
export const DateValues = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3'>
    <FormField label="String 'YYYY-MM-DD'">
      <DateInput defaultValue='2024-04-01' />
    </FormField>
    <FormField label='ISO string from a server' description='Time part is ignored'>
      <DateInput defaultValue='2024-04-01T23:30:00Z' />
    </FormField>
    <FormField label='Date object' description='Read in local time'>
      <DateInput defaultValue={new Date(2024, 3, 1)} />
    </FormField>
  </div>
)
// #endregion

// #region DateLimits
export const DateLimits = () => {
  const [from, setFrom] = useState<string | null>('2024-04-01')
  const [to, setTo] = useState<string | null>('2024-03-15')
  const invalid: boolean = !!from && !!to && to < from
  return (
    <div className='grid w-full max-w-xl grid-cols-1 gap-4 sm:grid-cols-2'>
      <FormField label='Contract start' description='Not before 2020'>
        <DateInput value={from} onChange={setFrom} min='2020-01-01' max={to ?? undefined} />
      </FormField>
      <FormField label='Contract end' error={invalid && 'The end must be after the start.'}>
        <DateInput value={to} onChange={setTo} min={from ?? undefined} />
      </FormField>
    </div>
  )
}
// #endregion

// #region DateStates
export const DateStates = () => {
  const [value, setValue] = useState<string | null>('2024-04-01')
  return (
    <div className='flex w-full max-w-2xl flex-col gap-4'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <FormField label='Read-only'>
          <DateInput defaultValue='2019-04-01' readOnly />
        </FormField>
        <FormField label='Disabled'>
          <DateInput defaultValue='2019-04-01' disabled />
        </FormField>
        <FormField label='Invalid' error='Enter the date of birth.' required>
          <DateInput />
        </FormField>
      </div>
      <div className='flex flex-wrap items-center gap-3'>
        <DateInput aria-label='small' size='small' defaultValue='2024-04-01' className='w-40' />
        <DateInput aria-label='medium' defaultValue='2024-04-01' className='w-40' />
        <DateInput aria-label='large' size='large' defaultValue='2024-04-01' className='w-40' />
      </div>
      <div className='flex flex-wrap items-center gap-3'>
        <DateInput aria-label='Clearable date' value={value} onChange={setValue} className='w-40' />
        <Button size='small' variant='subtle' onClick={() => setValue(null)}>
          Clear (null)
        </Button>
        <span className='text-sm text-fg-muted'>value = {JSON.stringify(value)}</span>
      </div>
    </div>
  )
}
// #endregion

// #region DateHelper
export const DateHelper = () => (
  <ul className='m-0 flex flex-col gap-1 pl-4 text-sm'>
    <li>
      toDateInputValue(&apos;2024-04-01T23:30:00Z&apos;) →{' '}
      {toDateInputValue('2024-04-01T23:30:00Z')}
    </li>
    <li>toDateInputValue(new Date(2024, 3, 1)) → {toDateInputValue(new Date(2024, 3, 1))}</li>
    <li>toDateInputValue(&apos;invalid&apos;) → {String(toDateInputValue('invalid'))}</li>
  </ul>
)
// #endregion
