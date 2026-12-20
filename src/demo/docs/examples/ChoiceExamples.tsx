import React, { useEffect, useState } from 'react'
import {
  Button,
  Checkbox,
  CheckboxGroup,
  FormField,
  RadioGroup,
  Select,
  SelectOption,
  Switch,
} from '../../../index'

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

// #region CheckboxStates
export const CheckboxStates = () => (
  <>
    <Checkbox label='Unchecked' />
    <Checkbox label='Checked' defaultChecked />
    <Checkbox label='Indeterminate' indeterminate />
    <Checkbox label='Disabled' disabled />
    <Checkbox label='Disabled checked' checked disabled />
    <Checkbox label='Disabled indeterminate' indeterminate disabled />
  </>
)
// #endregion

// #region CheckboxLabels
export const CheckboxLabels = () => (
  <div className='flex flex-col gap-3'>
    <Checkbox aria-label='Select row EMP-00042' />
    <Checkbox label='Send payslip by e-mail' />
    <Checkbox
      label='Send payslip by e-mail'
      description='The employee gets a PDF protected with the date of birth.'
    />
  </div>
)
// #endregion

// #region CheckboxValidation
export const CheckboxValidation = () => {
  const [accepted, setAccepted] = useState(false)
  return (
    <div className='flex flex-col gap-4'>
      <Checkbox label='Invalid' invalid />
      <FormField error={!accepted && 'Confirm the data protection notice to continue.'} required>
        <Checkbox
          label='I have read the data protection notice'
          checked={accepted}
          onChange={setAccepted}
        />
      </FormField>
    </div>
  )
}
// #endregion

// #region CheckboxControlled
export const CheckboxControlled = () => {
  const [remote, setRemote] = useState(true)
  return (
    <div className='flex flex-col gap-3'>
      <Checkbox label='Controlled: remote work allowed' checked={remote} onChange={setRemote} />
      <Checkbox label='Uncontrolled: part-time' defaultChecked={false} />
      <span className='text-sm text-fg-muted'>remote = {String(remote)}</span>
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

// #region SwitchStates
export const SwitchStates = () => (
  <>
    <Switch label='Off' />
    <Switch label='On' defaultChecked />
    <Switch label='Disabled off' disabled />
    <Switch label='Disabled on' defaultChecked disabled />
  </>
)
// #endregion

// #region SwitchSizes
export const SwitchSizes = () => (
  <>
    <Switch label='Medium' defaultChecked />
    <Switch label='Small' size='small' defaultChecked />
    <Switch label='Medium off' />
    <Switch label='Small off' size='small' />
  </>
)
// #endregion

// #region SwitchLabelPosition
export const SwitchLabelPosition = () => (
  <div className='flex w-80 flex-col gap-3'>
    <Switch label='Label after (default)' defaultChecked />
    <Switch label='Label before' labelPosition='start' defaultChecked />
    <Switch
      label='Settings list'
      description='labelPosition="start" with a stretched row'
      labelPosition='start'
      className='w-full justify-between'
    />
  </div>
)
// #endregion

// #region SwitchLabels
export const SwitchLabels = () => (
  <div className='flex flex-col gap-3'>
    <Switch aria-label='Approval required' />
    <Switch label='Approval required' />
    <Switch
      label='Approval required'
      description='Invoices above 5,000 EUR need a second signature.'
    />
  </div>
)
// #endregion

// #region SwitchControlled
export const SwitchControlled = () => {
  const [locked, setLocked] = useState(false)
  return (
    <div className='flex flex-col gap-3'>
      <Switch label='Lock payroll period 04/2024' checked={locked} onChange={setLocked} />
      <Switch label='Uncontrolled (defaultChecked)' defaultChecked />
      <span className='text-sm text-fg-muted'>
        Period is {locked ? 'locked - no more bookings' : 'open'}.
      </span>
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

const contractTypes = [
  { value: 'permanent', label: 'Permanent' },
  { value: 'fixed', label: 'Fixed-term' },
  { value: 'mini', label: 'Mini job' },
]

// #region RadioOrientation
export const RadioOrientation = () => (
  <div className='flex flex-wrap gap-10'>
    <FormField label='Vertical (default)'>
      <RadioGroup options={contractTypes} defaultValue='permanent' />
    </FormField>
    <FormField label='Horizontal'>
      <RadioGroup options={contractTypes} defaultValue='permanent' orientation='horizontal' />
    </FormField>
  </div>
)
// #endregion

// #region RadioStates
export const RadioStates = () => (
  <div className='flex flex-wrap gap-10'>
    <FormField label='Disabled option'>
      <RadioGroup
        defaultValue='permanent'
        options={[...contractTypes.slice(0, 2), { ...contractTypes[2], disabled: true }]}
      />
    </FormField>
    <FormField label='Whole group disabled'>
      <RadioGroup options={contractTypes} defaultValue='fixed' disabled />
    </FormField>
    <FormField label='Disabled by FormField' disabled>
      <RadioGroup options={contractTypes} defaultValue='mini' />
    </FormField>
  </div>
)
// #endregion

// #region RadioValidation
export const RadioValidation = () => {
  const [type, setType] = useState<string | undefined>(undefined)
  return (
    <div className='flex flex-wrap gap-10'>
      <FormField label='Contract type' required error={!type && 'Choose a contract type.'}>
        <RadioGroup options={contractTypes} value={type} onChange={setType} />
      </FormField>
      <FormField label='invalid prop'>
        <RadioGroup options={contractTypes} invalid />
      </FormField>
    </div>
  )
}
// #endregion

// #region RadioStandalone
export const RadioStandalone = () => {
  const [view, setView] = useState('open')
  return (
    <div className='flex flex-col gap-2'>
      <RadioGroup
        label='Invoice filter'
        name='invoiceFilter'
        orientation='horizontal'
        value={view}
        onChange={setView}
        options={[
          { value: 'open', label: 'Open' },
          { value: 'overdue', label: 'Overdue' },
          { value: 'paid', label: 'Paid' },
          { value: 'all', label: 'All' },
        ]}
      />
      <span className='text-sm text-fg-muted'>Showing: {view}</span>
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

const statuses = [
  { value: 'active', label: 'Active' },
  { value: 'leave', label: 'On leave' },
  { value: 'left', label: 'Left' },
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

// #region SelectBasic
export const SelectBasic = () => {
  const [status, setStatus] = useState<string | null>(null)
  return (
    <div className='flex w-72 flex-col gap-2'>
      <FormField label='Employment status'>
        <Select
          options={statuses}
          value={status}
          onChange={setStatus}
          placeholder='Choose a status…'
        />
      </FormField>
      <span className='text-sm text-fg-muted'>value = {JSON.stringify(status)}</span>
    </div>
  )
}
// #endregion

// #region SelectSearchable
export const SelectSearchable = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='Forced search' description='searchable with only 3 options'>
      <Select options={statuses} defaultValue='active' searchable />
    </FormField>
    <FormField label='No search' description='searchable={false} with 8 options'>
      <Select options={departments} defaultValue='hr' searchable={false} />
    </FormField>
  </div>
)
// #endregion

// #region SelectGroups
export const SelectGroups = () => (
  <div className='w-80'>
    <FormField label='Department' description='Groups, a description and a disabled option'>
      <Select options={departments} defaultValue='pay' />
    </FormField>
  </div>
)
// #endregion

// #region SelectClearable
export const SelectClearable = () => {
  const [center, setCenter] = useState<string | null>('4100')
  return (
    <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
      <FormField label='Cost center (clearable)'>
        <Select
          clearable
          placeholder='No cost center'
          value={center}
          onChange={setCenter}
          options={[
            { value: '4100', label: '4100 Payroll' },
            { value: '4200', label: '4200 Accounting' },
            { value: '5300', label: '5300 IT services' },
          ]}
        />
      </FormField>
      <FormField label='Cost center (not clearable)'>
        <Select
          defaultValue='4100'
          options={[
            { value: '4100', label: '4100 Payroll' },
            { value: '4200', label: '4200 Accounting' },
          ]}
        />
      </FormField>
    </div>
  )
}
// #endregion

// #region SelectSizes
export const SelectSizes = () => (
  <div className='flex w-full max-w-2xl flex-wrap items-center gap-3'>
    <Select
      aria-label='Small'
      size='small'
      options={statuses}
      defaultValue='active'
      className='w-40'
    />
    <Select aria-label='Medium' options={statuses} defaultValue='active' className='w-40' />
    <Select
      aria-label='Large'
      size='large'
      options={statuses}
      defaultValue='active'
      className='w-40'
    />
  </div>
)
// #endregion

// #region SelectStates
export const SelectStates = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='Disabled'>
      <Select options={statuses} defaultValue='active' disabled />
    </FormField>
    <FormField label='Read-only' description='Shows the value, no list, no chevron'>
      <Select options={statuses} defaultValue='leave' readOnly />
    </FormField>
    <FormField label='Invalid' error='Choose the status of the employee.' required>
      <Select options={statuses} placeholder='Choose…' />
    </FormField>
    <FormField label='Required'>
      <Select options={statuses} placeholder='Choose…' required />
    </FormField>
  </div>
)
// #endregion

// #region SelectEmpty
export const SelectEmpty = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='No options' description='Open it: the list shows noOptionsText'>
      <Select options={[]} placeholder='No contracts yet' noOptionsText='No contracts found' />
    </FormField>
    <FormField label='Search without result' description='Type e.g. "xyz"'>
      <Select
        options={departments}
        placeholder='Search department…'
        noOptionsText='No department matches'
      />
    </FormField>
  </div>
)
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

// #region MultiSelectVariants
export const MultiSelectVariants = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2'>
    <FormField label='maxChips={1}' description='Further values become "+n" (hover for the list)'>
      <Select multiple maxChips={1} options={departments} defaultValue={['hr', 'fin', 'it']} />
    </FormField>
    <FormField label='Clearable, placeholder'>
      <Select multiple clearable placeholder='All departments' options={departments} />
    </FormField>
    <FormField label='Disabled'>
      <Select multiple disabled options={departments} defaultValue={['hr', 'pay']} />
    </FormField>
    <FormField label='Read-only' description='Chips without remove buttons'>
      <Select multiple readOnly options={departments} defaultValue={['hr', 'pay']} />
    </FormField>
  </div>
)
// #endregion

const employees = [
  { value: 42, label: 'Anna Müller', description: 'EMP-00042 · Payroll' },
  { value: 43, label: 'Jonas Weber', description: 'EMP-00043 · Finance' },
  { value: 57, label: 'Lea Schmidt', description: 'EMP-00057 · IT' },
  { value: 61, label: 'Mehmet Yilmaz', description: 'EMP-00061 · Sales' },
  { value: 75, label: 'Sophie Wagner', description: 'EMP-00075 · Human Resources' },
]

// #region SelectServerSearch
export const SelectServerSearch = () => {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [options, setOptions] = useState<SelectOption<number>[]>(employees)
  const [value, setValue] = useState<number | null>(null)
  useEffect(() => {
    // simulates a request to the server
    setLoading(true)
    const t = window.setTimeout(() => {
      const q = query.toLowerCase()
      setOptions(employees.filter((e) => e.label.toLowerCase().includes(q)))
      setLoading(false)
    }, 600)
    return () => window.clearTimeout(t)
  }, [query])
  return (
    <div className='w-80'>
      <FormField label='Employee' description='Searched on the "server" while typing'>
        <Select
          searchable
          filterLocally={false}
          onSearchChange={setQuery}
          loading={loading}
          options={options}
          value={value}
          onChange={setValue}
          placeholder='Type a name…'
        />
      </FormField>
    </div>
  )
}
// #endregion

// #region SelectRenderOption
export const SelectRenderOption = () => (
  <div className='w-80'>
    <FormField label='Approver'>
      <Select
        options={employees}
        defaultValue={43}
        renderOption={(o, { selected }) => (
          <span className='flex w-full items-center gap-2'>
            <span className='flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-xs font-semibold text-primary-text'>
              {o.label
                .split(' ')
                .map((p) => p[0])
                .join('')}
            </span>
            <span className='flex min-w-0 flex-1 flex-col'>
              <span className={selected ? 'font-semibold' : ''}>{o.label}</span>
              <span className='text-xs text-fg-muted'>{o.description}</span>
            </span>
          </span>
        )}
      />
    </FormField>
  </div>
)
// #endregion

// #region SelectListSize
export const SelectListSize = () => (
  <div className='flex flex-wrap items-end gap-4'>
    <FormField label='Narrow control, wide list' description='minListWidth={320}'>
      <Select className='w-32' minListWidth={320} options={employees} defaultValue={42} />
    </FormField>
    <FormField label='Short list' description='maxListHeight={140}'>
      <Select className='w-56' maxListHeight={140} options={departments} defaultValue='hr' />
    </FormField>
  </div>
)
// #endregion

// #region SelectBehaviour
export const SelectBehaviour = () => {
  const [events, setEvents] = useState<string[]>([])
  const log = (e: string) => setEvents((l) => [e, ...l].slice(0, 4))
  return (
    <div className='flex w-full max-w-2xl flex-wrap items-start gap-4'>
      <FormField label='Opens on focus' className='w-64'>
        <Select
          openOnFocus
          options={statuses}
          placeholder='Tab here…'
          onOpenChange={(o) => log(o ? 'opened' : 'closed')}
          onBlur={() => log('blur')}
        />
      </FormField>
      <span className='pt-6 text-sm text-fg-muted'>Events: {events.join(', ') || '–'}</span>
    </div>
  )
}
// #endregion

// #region SelectObjectValues
export const SelectObjectValues = () => {
  // values from a server are new objects each time - Select compares them by content
  const [period, setPeriod] = useState<{ year: number; month: number } | null>({
    year: 2024,
    month: 4,
  })
  return (
    <div className='flex w-72 flex-col gap-2'>
      <FormField label='Payroll period'>
        <Select
          value={period}
          onChange={setPeriod}
          options={[3, 4, 5].map((m) => ({
            value: { year: 2024, month: m },
            label: `${String(m).padStart(2, '0')}/2024`,
          }))}
        />
      </FormField>
      <span className='text-sm text-fg-muted'>value = {JSON.stringify(period)}</span>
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

// #region SwitchValidation
export const SwitchValidation = () => {
  const [accepted, setAccepted] = useState(false)
  return (
    <div className='flex flex-col gap-3'>
      <FormField
        label='Terms of use'
        required
        error={accepted ? undefined : 'Please accept the terms to continue'}
      >
        <Switch label='I accept the terms' checked={accepted} onChange={setAccepted} />
      </FormField>
      <Switch label='Invalid without FormField' invalid />
      <Switch label='Required without FormField' required />
    </div>
  )
}
// #endregion

const pasteCountries: SelectOption<string>[] = [
  { value: 'DE', label: 'Germany' },
  { value: 'AT', label: 'Austria' },
  { value: 'CH', label: 'Switzerland' },
  { value: 'FR', label: 'France' },
  { value: 'IT', label: 'Italy' },
  { value: 'ES', label: 'Spain' },
  { value: 'NL', label: 'Netherlands' },
  { value: 'PL', label: 'Poland' },
]

// #region SelectCopyPaste
export const SelectCopyPaste = () => {
  const [values, setValues] = useState<string[]>(['DE'])
  return (
    <div className='flex w-full max-w-md flex-col gap-2'>
      <FormField
        label='Countries'
        description='Paste e.g. "AT, FR, Italy" or a column copied from Excel into the search field.'
      >
        <Select
          multiple
          copyPaste
          valueSeparator=','
          options={pasteCountries}
          value={values}
          onChange={setValues}
        />
      </FormField>
      <span className='text-xs text-fg-muted'>value: {JSON.stringify(values)}</span>
    </div>
  )
}
// #endregion

// #region SelectSelectedOnly
export const SelectSelectedOnly = () => (
  <FormField label='Countries' className='w-full max-w-md'>
    <Select
      multiple
      showSelectAll
      showSelectedOnlyToggle
      options={pasteCountries}
      defaultValue={['AT', 'NL']}
    />
  </FormField>
)
// #endregion

const channels = [
  { value: 'mail', label: 'E-mail' },
  { value: 'sms', label: 'SMS', description: 'Only for urgent messages' },
  { value: 'push', label: 'Push notification' },
  { value: 'letter', label: 'Letter', disabled: true },
]

// #region CheckboxGroupBasic
export const CheckboxGroupBasic = () => {
  const [selected, setSelected] = useState<string[]>(['mail'])
  return (
    <div className='flex flex-col gap-2'>
      <FormField label='Notify me by'>
        <CheckboxGroup options={channels} value={selected} onChange={setSelected} />
      </FormField>
      <span className='text-xs text-fg-muted'>value: {JSON.stringify(selected)}</span>
    </div>
  )
}
// #endregion

// #region CheckboxGroupHorizontal
export const CheckboxGroupHorizontal = () => (
  <FormField label='Weekdays'>
    <CheckboxGroup
      orientation='horizontal'
      defaultValue={[1, 2, 3, 4, 5]}
      options={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => ({
        value: i + 1,
        label: d,
      }))}
    />
  </FormField>
)
// #endregion

// #region CheckboxGroupSelectAll
export const CheckboxGroupSelectAll = () => (
  <FormField label='Countries' className='w-64'>
    <CheckboxGroup showSelectAll maxHeight={140} options={pasteCountries} defaultValue={['DE']} />
  </FormField>
)
// #endregion

// #region CheckboxGroupStates
export const CheckboxGroupStates = () => (
  <div className='grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3'>
    <FormField label='Disabled'>
      <CheckboxGroup options={channels.slice(0, 2)} defaultValue={['mail']} disabled />
    </FormField>
    <FormField label='Required, invalid' required error='Choose at least one channel'>
      <CheckboxGroup options={channels.slice(0, 2)} defaultValue={[]} />
    </FormField>
    <FormField label='No FormField label'>
      <CheckboxGroup label='Channels' options={channels.slice(0, 2)} />
    </FormField>
  </div>
)
// #endregion
