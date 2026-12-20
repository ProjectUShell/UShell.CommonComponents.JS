import React, { useState } from 'react'
import { Button, Checkbox, FormField, RadioGroup, Select, Switch } from '../../../index'

// #region CheckboxExample
export const CheckboxExample = () => {
  const [items, setItems] = useState([true, false, true])
  const all: boolean = items.every(Boolean)
  const some: boolean = items.some(Boolean)
  return (
    <div className='flex flex-col gap-2'>
      <Checkbox
        label='All benefits'
        checked={all}
        indeterminate={some && !all}
        onChange={(c) => setItems(items.map(() => c))}
      />
      <div className='ml-6 flex flex-col gap-2'>
        {['Company car', 'Job ticket', 'Meal vouchers'].map((label, i) => (
          <Checkbox
            key={label}
            label={label}
            checked={items[i]}
            onChange={(c) => setItems(items.map((v, j) => (j == i ? c : v)))}
          />
        ))}
      </div>
      <Checkbox label='Accept terms' description='Required to continue' invalid />
      <Checkbox label='Locked' checked disabled />
    </div>
  )
}
// #endregion

// #region SwitchExample
export const SwitchExample = () => {
  const [notify, setNotify] = useState(true)
  return (
    <div className='flex flex-col gap-3'>
      <Switch
        label='E-mail notifications'
        description='Takes effect immediately'
        checked={notify}
        onChange={setNotify}
      />
      <Switch label='Compact' size='small' />
      <Switch label='Not available' disabled />
    </div>
  )
}
// #endregion

// #region RadioExample
export const RadioExample = () => {
  const [interval, setInterval] = useState('monthly')
  return (
    <div className='flex flex-col gap-6'>
      <FormField label='Payment interval'>
        <RadioGroup
          value={interval}
          onChange={setInterval}
          orientation='horizontal'
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'quarterly', label: 'Quarterly' },
            { value: 'yearly', label: 'Yearly' },
          ]}
        />
      </FormField>
      <FormField label='Tax class'>
        <RadioGroup
          defaultValue={1}
          options={[
            { value: 1, label: 'Class I', description: 'Single, divorced, widowed' },
            { value: 3, label: 'Class III', description: 'Married, higher income' },
            { value: 6, label: 'Class VI', description: 'Second job', disabled: true },
          ]}
        />
      </FormField>
    </div>
  )
}
// #endregion

const departments = [
  { value: 'hr', label: 'Human Resources', group: 'Administration' },
  { value: 'fin', label: 'Finance', group: 'Administration' },
  {
    value: 'pay',
    label: 'Payroll',
    group: 'Administration',
    description: 'Salaries, taxes, social security',
  },
  { value: 'it', label: 'IT', group: 'Operations' },
  { value: 'fac', label: 'Facility', group: 'Operations' },
  { value: 'log', label: 'Logistics', group: 'Operations', disabled: true },
  { value: 'sales', label: 'Sales', group: 'Business' },
  { value: 'mkt', label: 'Marketing', group: 'Business' },
]

// #region SelectExample
export const SelectExample = () => {
  const [dept, setDept] = useState<string | null>('pay')
  const [state, setState] = useState<string | null>(null)
  return (
    <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
      <FormField label='Department' description='Searchable (more than 7 options), grouped'>
        <Select options={departments} value={dept} onChange={setDept} clearable />
      </FormField>
      <FormField label='Status'>
        <Select
          placeholder='Choose…'
          options={[
            {
              value: 'active',
              label: 'Active',
              icon: <span className='h-2 w-2 rounded-full bg-success' />,
            },
            {
              value: 'leave',
              label: 'On leave',
              icon: <span className='h-2 w-2 rounded-full bg-warning' />,
            },
            {
              value: 'left',
              label: 'Left',
              icon: <span className='h-2 w-2 rounded-full bg-danger' />,
            },
          ]}
          value={state}
          onChange={setState}
        />
      </FormField>
    </div>
  )
}
// #endregion

// #region MultiSelectExample
export const MultiSelectExample = () => {
  const [selected, setSelected] = useState<string[]>(['hr', 'pay'])
  return (
    <div className='w-full max-w-md'>
      <FormField label='Responsible for' description={`${selected.length} departments`}>
        <Select
          multiple
          showSelectAll
          options={departments}
          value={selected}
          onChange={setSelected}
        />
      </FormField>
    </div>
  )
}
// #endregion

// #region SelectFooterExample
export const SelectFooterExample = () => {
  const [options, setOptions] = useState([
    { value: 1, label: 'Standard contract' },
    { value: 2, label: 'Fixed-term contract' },
  ])
  const [value, setValue] = useState<number | null>(1)
  return (
    <div className='w-80'>
      <FormField label='Contract template'>
        <Select
          options={options}
          value={value}
          onChange={setValue}
          footer={
            <Button
              size='small'
              variant='subtle'
              fullWidth
              onClick={() => {
                const next = { value: options.length + 1, label: `Template ${options.length + 1}` }
                setOptions([...options, next])
                setValue(next.value)
              }}
            >
              + New template
            </Button>
          }
        />
      </FormField>
    </div>
  )
}
// #endregion
