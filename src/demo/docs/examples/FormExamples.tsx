import React, { useMemo, useState } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSource } from 'ushell-modulebase'
import {
  Button,
  DataSourceForm,
  FormField,
  LocalStoreDataSourceManager,
  RadioGroup,
  SchemaFieldControl,
  fieldsFromSchema,
  showToast,
  useDataSourceForm,
} from '../../../index'

// ------------------------------------------------------------------ demo database (browser storage)
// A "Contact" with one field of every kind; like the table examples it runs without a backend.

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

const entity = (name: string, fields: any[], indices: any[] = []): EntitySchema =>
  ({
    name,
    namePlural: name + 's',
    inheritedEntityName: null,
    summary: '',
    isBlEntrypoint: true,
    primaryKeyIndexName: 'PK',
    indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }, ...indices],
    fields,
  }) as any

export const formDemoSchema: SchemaRoot = {
  entities: [
    entity('Country', [
      f('Id', 'Int32', { required: true }),
      f('Name', 'String', { identityLabel: true, required: true, filterable: 2 }),
    ]),
    entity(
      'Contact',
      [
        f('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
        f('LastName', 'String', { identityLabel: true, required: true, maxLength: 40 }),
        f('FirstName', 'String', { maxLength: 40 }),
        f('Email', 'String', { maxLength: 120, summary: 'Used for invoices' }),
        f('Kind', 'Int32', { required: true, knownValueRangeName: 'ContactKind', defaultValue: '1' }),
        f('CountryId', 'Int32'),
        f('BirthDay', 'DateTime'),
        f('CallBackAt', 'DateTime'),
        f('Age', 'Int32'),
        f('Salary', 'Decimal'),
        f('Newsletter', 'Boolean', { required: true }),
        f('Verified', 'Boolean'),
        f('Notes', 'String', { maxLength: 2000 }),
        f('ExternalId', 'Guid'),
        f('CustomerNumber', 'String', { maxLength: 12, setabilityFlags: 1 }),
      ],
      [{ name: 'FK_Country', unique: false, memberFieldNames: ['CountryId'] }],
    ),
  ],
  relations: [
    {
      name: 'Country_Contact',
      primaryEntityName: 'Country',
      foreignEntityName: 'Contact',
      foreignKeyIndexName: 'FK_Country',
      isLookupRelation: true,
      primaryEntityIsOptional: true,
      foreignEntityIsMultiple: true,
      primaryNavigationName: 'Contacts',
      foreignNavigationName: 'Country',
      primaryNavigationSummary: '',
      foreignNavigationSummary: '',
      cascadeDelete: false,
    },
  ],
  knownValueRanges: [
    {
      name: 'ContactKind',
      knownValues: [
        { valueSerialized: '1', label: 'Customer' },
        { valueSerialized: '2', label: 'Supplier' },
        { valueSerialized: '3', label: 'Partner' },
      ],
    },
  ],
} as any

const contacts = [
  {
    Id: 1,
    LastName: 'Müller',
    FirstName: 'Anna',
    Email: 'anna.mueller@example.com',
    Kind: 1,
    CountryId: 1,
    BirthDay: '1990-07-25T00:00:00',
    CallBackAt: '2026-12-22T14:30:00',
    Age: 36,
    Salary: 4250.5,
    Newsletter: true,
    Verified: null,
    Notes: 'Prefers calls in the afternoon.',
    ExternalId: '3f2b8c1e-6a4d-4c1b-9e2f-7a8b9c0d1e2f',
    CustomerNumber: 'C-1001',
  },
  {
    Id: 2,
    LastName: 'Berger',
    FirstName: 'Lukas',
    Email: 'lukas@example.at',
    Kind: 2,
    CountryId: 2,
    BirthDay: '1984-02-11T00:00:00',
    CallBackAt: null,
    Age: 42,
    Salary: 5100,
    Newsletter: false,
    Verified: true,
    Notes: null,
    ExternalId: null,
    CustomerNumber: 'S-2002',
  },
]

/** the demo database of the form examples: seeded once per page load */
let manager: LocalStoreDataSourceManager | null = null
export function useFormDemoDatabase(): LocalStoreDataSourceManager {
  return useMemo(() => {
    if (manager) return manager
    manager = new LocalStoreDataSourceManager(formDemoSchema, 'docs-forms')
    ;(manager.tryGetDataSource('Country') as any).setAllRecords([
      { Id: 1, Name: 'Germany' },
      { Id: 2, Name: 'Austria' },
      { Id: 3, Name: 'Switzerland' },
      { Id: 4, Name: 'France' },
    ])
    ;(manager.tryGetDataSource('Contact') as any).setAllRecords(contacts.map((c) => ({ ...c })))
    return manager
  }, [])
}

/** an entity layout as it comes from module.json: labels, units, help texts, sections */
export const contactLayout: any = {
  entityName: 'Contact',
  fieldLayouts: [
    { fieldName: 'LastName', displayLabel: 'Last name' },
    { fieldName: 'FirstName', displayLabel: 'First name' },
    {
      fieldName: 'Email',
      displayLabel: 'E-mail',
      textValidationRegex: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
    },
    { fieldName: 'BirthDay', displayLabel: 'Birthday', showTimePortion: false },
    { fieldName: 'CallBackAt', displayLabel: 'Call back at', summary: 'Date and time' },
    { fieldName: 'Salary', displayLabel: 'Monthly salary', unit: 'EUR', numberMin: 0, numberDecimals: 2 },
    { fieldName: 'Age', numberMin: 0, numberMax: 130 },
    { fieldName: 'Newsletter', displayLabel: 'Newsletter', summary: 'Receives the monthly newsletter' },
    { fieldName: 'Verified', displayLabel: 'Identity verified' },
    { fieldName: 'ExternalId', displayLabel: 'External ID' },
    { fieldName: 'CustomerNumber', displayLabel: 'Customer number', summary: 'Only set when created' },
  ],
  partitions: [
    { name: 'Person', type: 'group', fields: ['FirstName', 'LastName', 'BirthDay', 'Age'] },
    { name: 'Contact', type: 'group', fields: ['Email', 'CountryId', 'CallBackAt', 'Newsletter'] },
    { name: 'Business', type: 'column', fields: ['Kind', 'CustomerNumber', 'Salary'] },
    { name: 'Identity', type: 'column', fields: ['Verified', 'ExternalId'] },
  ],
}

const useContacts = () => {
  const db = useFormDemoDatabase()
  return { db, contacts: db.tryGetDataSource('Contact') as IDataSource }
}

const saved = (r: any, isNew: boolean) =>
  showToast({
    level: 'success',
    title: isNew ? 'Created' : 'Saved',
    message: `${r.FirstName ?? ''} ${r.LastName} (#${r.Id})`,
  })

// #region FormEditRecord
export function FormEditRecord() {
  const { db, contacts } = useContacts()
  // recordKey loads the record with getRecord; Save is enabled after a change
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      recordKey={1}
      onSaved={saved}
      aria-label='Contact'
    />
  )
}
// #endregion FormEditRecord

// #region FormNewRecord
export function FormNewRecord() {
  const { db, contacts } = useContacts()
  const [round, setRound] = useState(0)
  // without recordKey / record: a new record (entityFactoryMethod + schema defaults); "Create" inserts
  return (
    <DataSourceForm
      key={round}
      dataSource={contacts}
      dataSourceManager={db}
      include={['FirstName', 'LastName', 'Email', 'Kind', 'CountryId', 'Newsletter']}
      columns={2}
      onSaved={(r, isNew) => {
        saved(r, isNew)
        setRound((n) => n + 1) // start the next new record
      }}
      aria-label='New contact'
    />
  )
}
// #endregion FormNewRecord

// #region FormLayoutCards
export function FormLayoutCards() {
  const { db, contacts } = useContacts()
  // the partitions of the layout: groups are sections, 'column' partitions side by side,
  // the fields no partition covers form the last section ("General")
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      layout={contactLayout}
      recordKey={1}
      onSaved={saved}
      aria-label='Contact with layout'
    />
  )
}
// #endregion FormLayoutCards

// #region FormSectionsTabs
export function FormSectionsTabs() {
  const { db, contacts } = useContacts()
  // a tab shows the number of errors of its fields
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      layout={contactLayout}
      recordKey={2}
      sectionsAs='tabs'
      onSaved={saved}
      aria-label='Contact in tabs'
    />
  )
}
// #endregion FormSectionsTabs

// #region FormSectionsAccordion
export function FormSectionsAccordion() {
  const { db, contacts } = useContacts()
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      layout={contactLayout}
      recordKey={2}
      sectionsAs='accordion'
      onSaved={saved}
      aria-label='Contact in an accordion'
    />
  )
}
// #endregion FormSectionsAccordion

// #region FormSectionsPlain
export function FormSectionsPlain() {
  const { db, contacts } = useContacts()
  // headings instead of cards - for forms inside a card or a dialog
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      layout={contactLayout}
      recordKey={1}
      sectionsAs='plain'
      onSaved={saved}
      aria-label='Contact with headings'
    />
  )
}
// #endregion FormSectionsPlain

// #region FormOneColumn
export function FormOneColumn() {
  const { db, contacts } = useContacts()
  return (
    <div className='max-w-md'>
      <DataSourceForm
        dataSource={contacts}
        dataSourceManager={db}
        recordKey={1}
        columns={1}
        include={['FirstName', 'LastName', 'Email', 'CountryId']}
        aria-label='Contact, one column'
      />
    </div>
  )
}
// #endregion FormOneColumn

// #region FormColumns
export function FormColumns() {
  const { db, contacts } = useContacts()
  // 2 and 3 columns follow the width of the form (container queries), 'auto' (default) fills it
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      recordKey={1}
      columns={3}
      include={['FirstName', 'LastName', 'Email', 'Kind', 'CountryId', 'Age']}
      aria-label='Contact, three columns'
    />
  )
}
// #endregion FormColumns

// #region FormLabelLeft
export function FormLabelLeft() {
  const { db, contacts } = useContacts()
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      recordKey={2}
      columns={1}
      labelPosition='left'
      include={['FirstName', 'LastName', 'Email', 'Kind', 'Newsletter', 'Notes']}
      aria-label='Contact, labels left'
    />
  )
}
// #endregion FormLabelLeft

// #region FormToolbarTop
export function FormToolbarTop() {
  const { db, contacts } = useContacts()
  // toolbar on top, a title and an own action; Cancel asks before changes are discarded
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      recordKey={2}
      toolbar='top'
      title='Lukas Berger'
      description='Supplier since 2019'
      include={['FirstName', 'LastName', 'Email', 'Kind']}
      onCancel={() => showToast('Cancelled')}
      actions={<Button variant='subtle' onClick={() => showToast('History ...')}>History</Button>}
      onSaved={saved}
    />
  )
}
// #endregion FormToolbarTop

// #region FormAllKinds
export function FormAllKinds() {
  const { db, contacts } = useContacts()
  // every control kind: text, multi line (more than 500 characters), number with unit, whole
  // number, date, date and time, switch (non-nullable boolean), Yes/No (nullable boolean), GUID,
  // known values and a lookup
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      layout={{ ...contactLayout, partitions: [] }}
      recordKey={1}
      onSaved={saved}
      aria-label='All field kinds'
    />
  )
}
// #endregion FormAllKinds

// #region FormValidation
export function FormValidation() {
  const { db, contacts } = useContacts()
  // from the schema / layout: required, length, whole numbers, min / max, the e-mail pattern;
  // own rules per field and for the whole record. Errors show after the field was left or on Save
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      layout={contactLayout}
      include={['FirstName', 'LastName', 'Email', 'Age', 'Salary', 'Newsletter']}
      columns={2}
      validate={{
        Age: (age) => (age !== null && age < 18 ? 'Contacts must be adults' : null),
        Newsletter: (on, record: any) =>
          on && !record.Email ? 'The newsletter needs an e-mail address' : null,
      }}
      aria-label='Validation'
    />
  )
}
// #endregion FormValidation

// #region FormFieldApplies
export function FormFieldApplies() {
  const { db, contacts } = useContacts()
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      layout={contactLayout}
      include={['LastName', 'Newsletter', 'Email']}
      columns={2}
      fieldApplies={(name, record: any) => name != 'Email' || !!record.Newsletter}
      aria-label='Fields that apply'
    />
  )
}
// #endregion FormFieldApplies

// #region FormServerErrors
export function FormServerErrors() {
  const { db, contacts } = useContacts()
  // the server rejects a duplicate e-mail: an ASP.NET validation problem ({ title, errors }) is
  // shown at the field, other errors above the form
  const strict: IDataSource = useMemo(
    () =>
      ({
        ...contacts,
        dataSourceUid: 'strict-contacts',
        entitySchema: contacts.entitySchema,
        getRecord: (k: any) => contacts.getRecord(k),
        getCapabilities: undefined,
        entityUpdateMethod: async (e: any) => {
          if (String(e.Email ?? '').endsWith('@example.com'))
            throw { title: 'Validation failed', errors: { Email: ['This e-mail is already used'] } }
          if (!e.FirstName) throw new Error('Connection lost (simulated)')
          return contacts.entityUpdateMethod(e)
        },
      }) as any,
    [contacts],
  )
  return (
    <DataSourceForm
      dataSource={strict}
      dataSourceManager={db}
      recordKey={2}
      columns={2}
      include={['FirstName', 'LastName', 'Email']}
      aria-label='Server errors'
      description='Try an address ending with @example.com, or an empty first name.'
    />
  )
}
// #endregion FormServerErrors

// #region FormReadOnly
export function FormReadOnly() {
  const { db, contacts } = useContacts()
  // readOnly: no toolbar, all controls read only (still focusable and copyable)
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      layout={contactLayout}
      recordKey={1}
      readOnly
      sectionsAs='plain'
      aria-label='Read only contact'
    />
  )
}
// #endregion FormReadOnly

// #region FormDefaultValues
export function FormDefaultValues() {
  const { db, contacts } = useContacts()
  // a new record with values from the context (e.g. the country of the selected parent);
  // schema defaults apply too (Kind = Customer)
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      defaultValues={{ CountryId: 3, Newsletter: true }}
      include={['FirstName', 'LastName', 'Kind', 'CountryId', 'Newsletter', 'CustomerNumber']}
      columns={2}
      onSaved={saved}
      aria-label='New contact with defaults'
    />
  )
}
// #endregion FormDefaultValues

// #region FormRenderControl
export function FormRenderControl() {
  const { db, contacts } = useContacts()
  // own control for one field: Kind as radio buttons (undefined = the default control)
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      recordKey={1}
      include={['LastName', 'Kind']}
      columns={2}
      renderControl={(field, p) =>
        field.name == 'Kind' ? (
          <RadioGroup
            orientation='horizontal'
            options={(field.choices ?? []).map((c) => ({ value: c.value, label: c.label }))}
            value={p.value}
            onChange={p.onChange}
          />
        ) : undefined
      }
      aria-label='Own control'
    />
  )
}
// #endregion FormRenderControl

// #region FormFieldsOverride
export function FormFieldsOverride() {
  const { db, contacts } = useContacts()
  // fields: change what schema and layout say - per field by name
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      recordKey={2}
      include={['FirstName', 'LastName', 'Email', 'Notes']}
      columns={2}
      fields={[
        { name: 'FirstName', required: true, description: 'Required in this dialog' },
        { name: 'Email', label: 'Business e-mail', settableOnUpdate: false },
        { name: 'Notes', kind: 'text', maxLength: 80 },
      ]}
      aria-label='Overridden fields'
    />
  )
}
// #endregion FormFieldsOverride

// #region FormCreateLookup
export function FormCreateLookup() {
  const { db, contacts } = useContacts()
  // the layout allows "New ..." in the lookup (allowCrudForLookUp); onCreateLookupRecord
  // creates the record (usually in a dialog) and returns its key, which is selected
  return (
    <DataSourceForm
      dataSource={contacts}
      dataSourceManager={db}
      recordKey={1}
      include={['LastName', 'CountryId']}
      columns={2}
      layout={{ entityName: 'Contact', fieldLayouts: [{ fieldName: 'CountryId', allowCrudForLookUp: true }] } as any}
      onCreateLookupRecord={async (field) => {
        const countries: IDataSource = db.tryGetDataSource(field.lookupEntityName!)
        const record: any = { Name: `New country ${Math.floor(Math.random() * 900 + 100)}` }
        await countries.entityInsertMethod(record)
        return record.Id
      }}
      aria-label='Create in lookup'
    />
  )
}
// #endregion FormCreateLookup

// #region FormLoadError
export function FormLoadError() {
  const { db, contacts } = useContacts()
  // a key that does not exist: the form shows the error instead of fields
  return (
    <DataSourceForm dataSource={contacts} dataSourceManager={db} recordKey={999} aria-label='Missing' />
  )
}
// #endregion FormLoadError

// #region UseDataSourceFormHook
export function UseDataSourceFormHook() {
  const { db, contacts } = useContacts()
  const [key, setKey] = useState<number>(1)
  // the hook for an own layout: fields, values, errors, save / reset - here a compact card
  const form = useDataSourceForm(contacts, { dataSourceManager: db, recordKey: key, layout: contactLayout })
  const field = (name: string) => form.fields.find((x) => x.name == name)!
  const control = (name: string) => (
    <FormField label={field(name).label} error={form.errorOf(name)} required={field(name).required}>
      <SchemaFieldControl
        field={field(name)}
        value={form.getValue(name)}
        onChange={(v) => form.setValue(name, v)}
        onBlur={() => form.touch(name)}
        readOnly={form.isReadOnly(name)}
        dataSourceManager={db}
      />
    </FormField>
  )
  return (
    <div className='flex max-w-xl flex-col gap-3 rounded-panel border border-border p-4'>
      <div className='flex gap-2'>
        {[1, 2].map((k) => (
          <Button
            key={k}
            size='small'
            variant={k == key ? 'primary' : 'subtle'}
            onClick={async () => (await form.confirmDiscard()) && setKey(k)}
          >
            Contact {k}
          </Button>
        ))}
      </div>
      <div className='grid grid-cols-2 gap-3'>
        {control('FirstName')}
        {control('LastName')}
        {control('Email')}
        {control('CountryId')}
      </div>
      <div className='flex items-center gap-2'>
        <Button variant='primary' disabled={!form.dirty} loading={form.saving} onClick={form.save}>
          Save
        </Button>
        <Button variant='subtle' disabled={!form.dirty} onClick={form.reset}>
          Reset
        </Button>
        <span className='text-sm text-fg-muted'>
          {form.dirty ? `Changed: ${form.dirtyFields.join(', ')}` : 'No changes'}
        </span>
      </div>
    </div>
  )
}
// #endregion UseDataSourceFormHook

// #region FieldsFromSchemaExample
export function FieldsFromSchemaExample() {
  // what the form derives from schema + layout (without rendering anything)
  const fields = fieldsFromSchema(formDemoSchema.entities[1], {
    schemaRoot: formDemoSchema,
    layout: contactLayout,
  })
  return (
    <table className='w-full border-collapse text-sm'>
      <thead>
        <tr className='text-left text-fg-muted'>
          {['name', 'label', 'kind', 'required', 'create / update', 'extras'].map((h) => (
            <th key={h} className='border-b border-border py-1 pr-3 font-medium'>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {fields.map((x) => (
          <tr key={x.name}>
            <td className='border-b border-border py-1 pr-3 font-mono'>{x.name}</td>
            <td className='border-b border-border py-1 pr-3'>{x.label}</td>
            <td className='border-b border-border py-1 pr-3 font-mono'>{x.kind}</td>
            <td className='border-b border-border py-1 pr-3'>{x.required ? 'yes' : ''}</td>
            <td className='border-b border-border py-1 pr-3'>
              {x.settableOnCreate ? 'yes' : 'no'} / {x.settableOnUpdate ? 'yes' : 'no'}
            </td>
            <td className='border-b border-border py-1 pr-3 text-fg-muted'>
              {[
                x.unit && `unit ${x.unit}`,
                x.maxLength && `max ${x.maxLength}`,
                x.min !== undefined && `min ${x.min}`,
                x.max !== undefined && `max ${x.max}`,
                x.lookupEntityName && `lookup ${x.lookupEntityName}`,
                x.choices && `${x.choices.length} choices`,
                x.pattern && 'pattern',
                x.booleanAsSelect && 'Yes/No select',
                x.defaultValue !== undefined && `default ${String(x.defaultValue)}`,
              ]
                .filter(Boolean)
                .join(', ')}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
// #endregion FieldsFromSchemaExample
