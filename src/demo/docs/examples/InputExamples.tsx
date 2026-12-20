import React, { useState } from 'react'
import { Button, DateInput, FormField, NumberInput, TextArea, TextInput } from '../../../index'
import { MailIcon, SearchIcon } from './icons'

// #region TextBasic
export const TextBasic = () => {
  const [name, setName] = useState('Anna Müller')
  return (
    <div className='flex w-80 flex-col gap-3'>
      <TextInput aria-label='Name' value={name} onChange={setName} clearable />
      <TextInput aria-label='Search' placeholder='Search employees…' prefix={<SearchIcon />} />
      <TextInput
        aria-label='E-mail'
        type='email'
        placeholder='name@company.com'
        prefix={<MailIcon />}
      />
      <TextInput aria-label='Read only' value='EMP-00042' readOnly />
      <TextInput aria-label='Disabled' value='Not editable' disabled />
    </div>
  )
}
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
