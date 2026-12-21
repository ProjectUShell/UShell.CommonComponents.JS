import React, { useMemo, useState } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import {
  Alert,
  Button,
  CurrencyInput,
  DataSourceWizard,
  Dialog,
  EmptyState,
  FormField,
  IbanInput,
  LocalStoreDataSourceManager,
  RadioGroup,
  Select,
  showToast,
  Stepper,
  StepperStep,
  TextInput,
  useWizard,
  validateIban,
  Wizard,
  WizardProgress,
  WizardStep,
  WizardSummary,
} from '../../../index'

// #region Steps
interface Hiring {
  name: string
  nationality: string
  permit: string
  salary: number | null
  iban: string
}

const start: Hiring = { name: '', nationality: 'eu', permit: '', salary: null, iban: '' }

const steps: WizardStep<Hiring>[] = [
  {
    id: 'person',
    title: 'Person',
    description: 'Who starts working here?',
    fields: ['name', 'nationality'],
    validate: (v) => ({ name: v.name ? null : 'Enter a name' }),
    render: (w) => (
      <div className='flex max-w-md flex-col gap-3'>
        <FormField label='Name' required error={w.errorOf('name')}>
          <TextInput {...w.bind('name')} />
        </FormField>
        <FormField label='Nationality'>
          <Select
            {...w.bind('nationality')}
            options={[
              { value: 'eu', label: 'EU' },
              { value: 'other', label: 'Other' },
            ]}
          />
        </FormField>
      </div>
    ),
    summaryItems: (v) => [
      { label: 'Name', value: v.name },
      { label: 'Nationality', value: v.nationality == 'eu' ? 'EU' : 'Other' },
    ],
  },
  {
    id: 'permit',
    title: 'Work permit',
    fields: ['permit'],
    // only for some persons
    when: (v) => v.nationality == 'other',
    validate: (v) => ({ permit: v.permit ? null : 'Enter the number of the permit' }),
    render: (w) => (
      <FormField label='Number' required error={w.errorOf('permit')} className='max-w-md'>
        <TextInput {...w.bind('permit')} />
      </FormField>
    ),
  },
  {
    id: 'bank',
    title: 'Bank account',
    fields: ['iban'],
    // can follow later
    optional: true,
    validate: (v) => ({ iban: v.iban ? validateIban(v.iban) : 'Enter the IBAN or skip this step' }),
    render: (w) => (
      <FormField label='IBAN' error={w.errorOf('iban')} className='max-w-md'>
        <IbanInput {...w.bind('iban')} />
      </FormField>
    ),
  },
  { id: 'check', title: 'Check', description: 'Is everything correct?', summary: true },
]
// #endregion

// #region WizardBasic
export const WizardBasic = () => (
  <Wizard
    steps={steps}
    initialValues={start}
    onFinish={(values) => showToast(`${values.name} was created`)}
    onCancel={() => showToast('Cancelled')}
    finishedContent={(wizard) => (
      <EmptyState
        title={`${wizard.values.name} can start`}
        actions={<Button onClick={wizard.reset}>Next person</Button>}
      />
    )}
  />
)
// #endregion

// #region WizardCheck
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const WizardCheck = () => (
  <Wizard
    initialValues={{ number: '100' }}
    steps={[
      {
        id: 'number',
        title: 'Personnel number',
        fields: ['number'],
        validate: (v) => ({ number: v.number ? null : 'Enter a number' }),
        // asks the server
        check: async (v) => {
          await wait(800)
          return v.number == '100' ? { number: '100 is already used, try 101' } : null
        },
        render: (w) => (
          <FormField label='Number' error={w.errorOf('number')} className='max-w-xs'>
            <TextInput {...w.bind('number')} />
          </FormField>
        ),
      },
      { id: 'check', title: 'Check', summary: true },
    ]}
  />
)
// #endregion

// #region WizardServerError
export const WizardServerError = () => (
  <Wizard
    initialValues={{ name: 'Anna', team: '' }}
    steps={[
      {
        id: 'person',
        title: 'Person',
        fields: ['name'],
        render: (w) => (
          <FormField label='Name' error={w.errorOf('name')} className='max-w-xs'>
            <TextInput {...w.bind('name')} />
          </FormField>
        ),
      },
      {
        id: 'team',
        title: 'Team',
        fields: ['team'],
        render: (w) => (
          <FormField label='Team' className='max-w-xs'>
            <TextInput {...w.bind('team')} />
          </FormField>
        ),
      },
    ]}
    onFinish={async (values) => {
      await wait(500)
      // the format of ASP.NET validation errors; a normal Error shows its message
      if (values.name == 'Anna') throw { errors: { name: ['Anna already exists'] } }
    }}
  />
)
// #endregion

// #region WizardVertical
export const WizardVertical = () => (
  <Wizard
    orientation='vertical'
    initialValues={start}
    steps={steps}
    labels={{ next: 'Continue', finish: 'Create employee', skip: 'Later' }}
    onCancel={() => undefined}
  />
)
// #endregion

// #region WizardFree
export const WizardFree = () => (
  <Wizard
    navigation='free'
    steps={steps.map((s, i) => ({
      ...s,
      icon: ['user', 'file-text', 'credit-card', 'list-checks'][i],
    }))}
    initialValues={{ ...start, name: 'Anna Müller', iban: 'DE89370400440532013000' }}
    labels={{ finish: 'Save' }}
  />
)
// #endregion

// #region WizardProgressExample
export const WizardProgressExample = () => {
  // in a widget: the unit of work of the use case
  const [saved, setSaved] = useState<WizardProgress<Hiring> | null>(null)
  const [open, setOpen] = useState(true)
  return (
    <div className='flex flex-col items-start gap-4'>
      <Button onClick={() => setOpen(!open)}>{open ? 'Leave the page' : 'Come back'}</Button>
      {open ? (
        <Wizard
          steps={steps}
          initialValues={start}
          initialProgress={saved}
          onProgressChange={setSaved}
        />
      ) : (
        <code className='text-xs'>{JSON.stringify(saved)}</code>
      )}
    </div>
  )
}
// #endregion

// #region WizardStorage
export const WizardStorage = () => (
  <Wizard
    storageKey='docs-hiring'
    steps={steps}
    initialValues={start}
    onCancel={() => showToast('The stored entry was removed')}
  />
)
// #endregion

// #region WizardDialog
export const WizardDialog = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant='primary' onClick={() => setOpen(true)}>
        New employee
      </Button>
      {open && (
        // no close button: "Cancel" of the wizard asks before entries are lost
        <Dialog title='New employee' size='large' dismissible={false}>
          <Wizard
            steps={steps}
            initialValues={start}
            onCancel={() => setOpen(false)}
            onFinish={(values) => {
              showToast(`${values.name} was created`)
              setOpen(false)
            }}
          />
        </Dialog>
      )}
    </>
  )
}
// #endregion

// #region WizardOwnSummary
export const WizardOwnSummary = () => (
  <Wizard
    initialValues={{ amount: 500, interval: 'monthly' }}
    steps={[
      {
        id: 'plan',
        title: 'Plan',
        fields: ['amount', 'interval'],
        render: (w) => (
          <div className='flex max-w-xs flex-col gap-3'>
            <FormField label='Amount'>
              <CurrencyInput {...w.bind('amount')} />
            </FormField>
            <FormField label='Interval'>
              <RadioGroup
                {...w.bind('interval')}
                options={[
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'yearly', label: 'Yearly' },
                ]}
              />
            </FormField>
          </div>
        ),
      },
      {
        id: 'check',
        title: 'Check',
        nextLabel: 'Order with costs',
        render: (w) => (
          <div className='flex flex-col gap-4'>
            <WizardSummary wizard={w} />
            <Alert level='info'>
              {w.values.amount * (w.values.interval == 'monthly' ? 12 : 1)} EUR per year
            </Alert>
          </div>
        ),
      },
    ]}
  />
)
// #endregion

// #region WizardHook
export const WizardHook = () => {
  const wizard = useWizard<Hiring>({ steps, initialValues: start })
  if (wizard.finished) return <Button onClick={wizard.reset}>Again</Button>
  return (
    <div className='flex w-full max-w-md flex-col gap-3'>
      <progress className='w-full' value={wizard.index + 1} max={wizard.steps.length} />
      <b>{wizard.current.title}</b>
      {wizard.current.summary ? (
        <WizardSummary wizard={wizard} editable={false} />
      ) : (
        wizard.current.render?.(wizard)
      )}
      <div className='flex gap-2'>
        <Button size='small' onClick={wizard.back} disabled={wizard.isFirst}>
          Back
        </Button>
        <Button size='small' onClick={wizard.next} loading={wizard.busy}>
          {wizard.isLast ? 'Finish' : 'Next'}
        </Button>
        {wizard.current.optional && (
          <Button size='small' variant='subtle' onClick={wizard.skip}>
            Skip
          </Button>
        )}
      </div>
    </div>
  )
}
// #endregion

// ------------------------------------------------------------------ data source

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
const entity = (name: string, namePlural: string, indices: string[][], fields: any[]) =>
  ({
    name,
    namePlural,
    inheritedEntityName: null,
    summary: '',
    isBlEntrypoint: true,
    primaryKeyIndexName: 'PK',
    indices: indices.map(([index, field], i) => ({
      name: index,
      unique: i == 0,
      memberFieldNames: [field],
    })),
    fields,
  }) as any as EntitySchema

const root: SchemaRoot = {
  entities: [
    entity(
      'Country',
      'Countries',
      [['PK', 'Id']],
      [
        f('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
        f('Name', 'String', { required: true, identityLabel: true }),
        f('NeedsPermit', 'Boolean', { required: true }),
      ],
    ),
    entity(
      'Employee',
      'Employees',
      [
        ['PK', 'Id'],
        ['FK_Country', 'CountryId'],
      ],
      [
        f('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
        f('FirstName', 'String', { required: true }),
        f('LastName', 'String', { required: true, identityLabel: true }),
        f('CountryId', 'Int32', { required: true }),
        f('WorkPermit', 'String', { required: true }),
        f('Salary', 'Decimal', { required: true }),
        f('ValidFrom', 'DateTime', { required: true }),
        f('ValidTo', 'DateTime'),
        f('Iban', 'String'),
      ],
    ),
  ],
  relations: [
    {
      name: 'Country_Employee',
      primaryEntityName: 'Country',
      foreignEntityName: 'Employee',
      foreignKeyIndexName: 'FK_Country',
      isLookupRelation: true,
      primaryEntityIsOptional: false,
      foreignEntityIsMultiple: true,
      primaryNavigationName: 'Employees',
      foreignNavigationName: 'Country',
      primaryNavigationSummary: '',
      foreignNavigationSummary: '',
      cascadeDelete: false,
    },
  ],
  knownValueRanges: [],
} as any

let manager: LocalStoreDataSourceManager | null = null
export function useStaffData() {
  return useMemo(() => {
    if (!manager) {
      manager = new LocalStoreDataSourceManager(root, 'docs-wizard')
      ;(manager.tryGetDataSource('Country') as any).setAllRecords([
        { Id: 1, Name: 'Germany', NeedsPermit: false },
        { Id: 2, Name: 'Austria', NeedsPermit: false },
        { Id: 3, Name: 'Brazil', NeedsPermit: true },
      ])
      ;(manager.tryGetDataSource('Employee') as any).setAllRecords([
        {
          Id: 1,
          FirstName: 'Anna',
          LastName: 'Müller',
          CountryId: 1,
          WorkPermit: '',
          Salary: 4250.5,
          ValidFrom: '2026-01-01T00:00:00',
          ValidTo: null,
          Iban: 'DE89370400440532013000',
        },
      ])
    }
    return { manager, employees: manager.tryGetDataSource('Employee')! }
  }, [])
}

// #region RecordSteps
const recordSteps: WizardStep[] = [
  { id: 'person', title: 'Person', fields: ['FirstName', 'LastName', 'CountryId'] },
  {
    id: 'permit',
    title: 'Work permit',
    fields: ['WorkPermit'],
    // 3 = Brazil
    when: (employee) => employee.CountryId == 3,
  },
  { id: 'contract', title: 'Contract', fields: ['Salary', 'ValidFrom'] },
  { id: 'bank', title: 'Bank account', fields: ['Iban'], optional: true },
  { id: 'check', title: 'Check', summary: true },
]

// the same layout as for forms and tables
const layout: any = {
  entityName: 'Employee',
  fieldLayouts: [
    { fieldName: 'Salary', valueFormat: 'currency', currency: 'EUR' },
    {
      fieldName: 'ValidFrom',
      displayLabel: 'Valid',
      valueFormat: 'period',
      periodEndField: 'ValidTo',
      showTimePortion: false,
    },
    { fieldName: 'Iban', displayLabel: 'IBAN', valueFormat: 'iban' },
  ],
}
// #endregion

// #region RecordNew
export const RecordNew = () => {
  const { manager, employees } = useStaffData()
  return (
    <DataSourceWizard
      dataSource={employees}
      dataSourceManager={manager}
      layout={layout}
      steps={recordSteps}
      labels={{ finish: 'Create' }}
      onSaved={(employee) => showToast(`${employee.LastName} has the number ${employee.Id}`)}
      finishedContent={(wizard) => <Button onClick={wizard.reset}>Create another one</Button>}
    />
  )
}
// #endregion

// #region RecordEdit
export const RecordEdit = () => {
  const { manager, employees } = useStaffData()
  return (
    <DataSourceWizard
      dataSource={employees}
      dataSourceManager={manager}
      layout={layout}
      steps={recordSteps}
      recordKey={1}
      navigation='free'
      labels={{ finish: 'Save' }}
    />
  )
}
// #endregion

// #region RecordMixed
export const RecordMixed = () => {
  const { manager, employees } = useStaffData()
  const mixed: WizardStep[] = [
    {
      id: 'person',
      title: 'Person',
      fields: ['FirstName', 'LastName', 'CountryId'],
      // in addition to the rules of the schema
      validate: (e) => ({ LastName: e.LastName == 'Test' ? 'Enter the real name' : null }),
    },
    {
      id: 'salary',
      title: 'Salary',
      fields: ['Salary'],
      // own content that edits the record
      render: (w) => (
        <FormField label='Salary group' error={w.errorOf('Salary')}>
          <RadioGroup
            value={w.values.Salary}
            onChange={(v) => w.setValue('Salary', v)}
            options={[
              { value: 3500, label: 'E5' },
              { value: 4800, label: 'E10' },
            ]}
          />
        </FormField>
      ),
    },
    { id: 'contract', title: 'Contract', fields: ['ValidFrom'] },
  ]
  return (
    <DataSourceWizard
      dataSource={employees}
      dataSourceManager={manager}
      layout={layout}
      steps={mixed}
      exclude={['WorkPermit']}
      defaultValues={{ CountryId: 1 }}
    />
  )
}
// #endregion

// ------------------------------------------------------------------ stepper

// #region StepperStates
const states: StepperStep[] = [
  { id: 'request', label: 'Request', description: '12 Dec', state: 'done' },
  { id: 'manager', label: 'Manager', description: 'Not needed', state: 'skipped' },
  { id: 'budget', label: 'Budget', description: 'Exceeded', state: 'error' },
  { id: 'hr', label: 'HR', description: 'Since yesterday' },
  { id: 'done', label: 'Approved' },
]

export const StepperStates = () => <Stepper steps={states} current='hr' />
// #endregion

// #region StepperFinished
export const StepperFinished = () => (
  <Stepper steps={states.map((s) => ({ ...s, description: undefined, state: 'done' }))} />
)
// #endregion

// #region StepperIcons
export const StepperIcons = () => (
  <Stepper
    current='sent'
    steps={[
      { id: 'packed', label: 'Packed', icon: 'package', state: 'done' },
      { id: 'sent', label: 'Sent', icon: 'truck' },
      { id: 'arrived', label: 'Arrived', icon: 'house' },
    ]}
  />
)
// #endregion

// #region StepperVertical
export const StepperVertical = () => <Stepper orientation='vertical' steps={states} current='hr' />
// #endregion

// #region StepperCompact
export const StepperCompact = () => (
  <div className='flex w-full flex-col gap-6'>
    <Stepper compact steps={states} current='hr' />
    <div className='w-72 resize-x overflow-auto border border-dashed border-border p-3'>
      <Stepper steps={states} current='hr' />
    </div>
  </div>
)
// #endregion

// #region StepperSelect
export const StepperSelect = () => {
  const [step, setStep] = useState('request')
  return (
    <Stepper
      current={step}
      onSelect={setStep}
      steps={states.map((s) => ({ ...s, state: undefined, disabled: s.id == 'done' }))}
    />
  )
}
// #endregion
