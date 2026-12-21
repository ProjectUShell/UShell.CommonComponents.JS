import React from 'react'
import {
  Callout,
  CodeBlock,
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
import * as ex from '../examples/FormExamples'

const raw: string = require('!!raw-loader!../examples/FormExamples.tsx').default

const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
}> = ({ name, title, description }) => {
  const Component = ex[name] as React.FC
  return (
    <Example title={title} description={description} layout='free' code={region(raw, name)}>
      <Component />
    </Example>
  )
}

export const DataSourceFormPage = () => (
  <DocPage
    title='DataSourceForm'
    status='new'
    lead='A complete form for one record of a data source - e.g. a FUSE-fx repository: fields and sections from the entity schema and the layout, lookups, validation, Save / Discard / Cancel and server errors at the field.'
    imports={['DataSourceForm']}
  >
    <Callout title='One line per record'>
      Give it the data source and the key - or nothing for a new record. Everything else (controls,
      labels, required fields, what can be changed, sections) comes from the schema and the layout
      of the module. The examples run on a demo database in the browser; edits are kept until the
      page is reloaded.
    </Callout>
    <Section title='Records'>
      <E
        name='FormEditRecord'
        title='Edit a record'
        description='recordKey loads the record (getRecord). Save is enabled after a change, "Discard changes" goes back, Ctrl+S saves.'
      />
      <E
        name='FormNewRecord'
        title='Create a record'
        description='Without recordKey / record the form edits a new record (entityFactoryMethod + schema defaults) and the button says "Create". Values set by the server (the new key) are in the record of onSaved.'
      />
      <E
        name='FormDefaultValues'
        title='New record with values from the context'
        description='defaultValues fill a new record, e.g. the key of the selected parent. Customer number can only be set when the record is created (setability flags).'
      />
      <E
        name='FormLoadError'
        title='Record not found'
        description='Load errors replace the fields.'
      />
    </Section>
    <Section title='Sections'>
      <E
        name='FormLayoutCards'
        title='Sections as cards (default)'
        description='Each "group" partition of the layout is a section, "column" partitions stand side by side, the fields no partition covers form the last section.'
      />
      <E
        name='FormSectionsTabs'
        title='Sections as tabs'
        description="sectionsAs='tabs'; a tab counts the errors of its fields."
      />
      <E name='FormSectionsAccordion' title='Sections as accordion' description="sectionsAs='accordion'." />
      <E
        name='FormSectionsPlain'
        title='Sections with headings'
        description="sectionsAs='plain' - for forms inside a card or a dialog."
      />
    </Section>
    <Section title='Arrangement'>
      <E name='FormOneColumn' title='One column' description='columns={1} - narrow places, dialogs.' />
      <E
        name='FormColumns'
        title='Two or three columns'
        description="columns={2 | 3} follow the width of the form (container queries); 'auto' (default) fills the width with columns of at least 18rem."
      />
      <E name='FormLabelLeft' title='Labels left' description="labelPosition='left'." />
      <E
        name='FormToolbarTop'
        title='Title, toolbar on top, Cancel and own actions'
        description="toolbar='top' | 'bottom' | 'none'; onCancel shows Cancel and asks before changes are discarded."
      />
    </Section>
    <Section title='Fields'>
      <E
        name='FormAllKinds'
        title='All field kinds'
        description='Text, multi line text, number with unit, whole number, date, date and time, switch, Yes / No for nullable booleans, GUID with Generate, known values and a lookup.'
      />
      <E
        name='FormFieldsOverride'
        title='Override fields'
        description='fields changes label, help, required, kind, limits or setability of single fields.'
      />
      <E
        name='FormRenderControl'
        title='Own control for a field'
        description='renderControl returns an own control (or undefined for the default one).'
      />
      <E
        name='FormCreateLookup'
        title='"New ..." in a lookup'
        description='When the layout allows it (allowCrudForLookUp), onCreateLookupRecord creates the referenced record and returns its key.'
      />
    </Section>
    <Section title='Validation and errors'>
      <E
        name='FormValidation'
        title='Validation'
        description='From schema and layout (required, length, whole numbers and their range, min / max, pattern) plus own rules per field. Errors show when a field is left or on Save; the focus goes to the first invalid field.'
      />
      <E
        name='FormFieldApplies'
        title='Fields that do not always apply'
        description='fieldApplies: the e-mail address only appears with the newsletter. A hidden field is not checked and keeps the value it had before.'
      />
      <E
        name='FormServerErrors'
        title='Server errors'
        description='Field errors of the server (ASP.NET validation problem: errors by field name) appear at the field and disappear when it changes; other errors above the form.'
      />
      <E name='FormReadOnly' title='Read only' description='readOnly: no toolbar, nothing can be changed.' />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'dataSource', type: 'IDataSource', description: 'The data source of the entity.' },
          {
            name: 'dataSourceManager',
            type: 'IDataSourceManagerWidget',
            description: 'Lookups (foreign keys) and the schema root (known values, relations).',
          },
          {
            name: 'recordKey',
            type: 'key | { field: value }',
            description: 'The record to load. Neither recordKey nor record: a new record.',
          },
          { name: 'record', type: 'T', description: 'A record to edit without loading (a copy is edited).' },
          { name: 'defaultValues', type: '{ field: value }', description: 'Values of a new record.' },
          {
            name: 'layout',
            type: 'EntityLayout | LayoutDescriptionRoot',
            description: 'Labels, help texts, units, limits, date / time portion, partitions (sections).',
          },
          { name: 'include / exclude', type: 'string[]', description: 'Only these fields (in this order) / without these.' },
          {
            name: 'fields',
            type: 'Partial<SchemaFormField>[] | (generated) => SchemaFormField[]',
            description: 'Overrides of the generated fields by name.',
          },
          {
            name: 'validate',
            type: '{ field: (value, record) => error } | (record) => { field: error }',
            description: 'Own rules, in addition to schema and layout.',
          },
          {
            name: 'fieldApplies',
            type: '(fieldName, record) => boolean',
            description: 'false: the field is hidden, not checked and keeps the value it had before.',
          },
          {
            name: 'sectionsAs',
            type: "'cards' | 'tabs' | 'accordion' | 'plain'",
            default: "'cards'",
            description: 'How the sections are shown.',
          },
          { name: 'columns', type: "1 | 2 | 3 | 'auto'", default: "'auto'", description: 'Columns of the fields.' },
          { name: 'labelPosition', type: "'top' | 'left'", default: "'top'", description: 'Label above or left.' },
          {
            name: 'toolbar',
            type: "'top' | 'bottom' | 'none'",
            default: "'bottom'",
            description: 'Save / Discard / Cancel.',
          },
          { name: 'title / description', type: 'ReactNode', description: 'Heading of the form.' },
          { name: 'saveLabel', type: 'string', default: "'Save' / 'Create'", description: 'Label of the save button.' },
          { name: 'onSaved', type: '(record, wasNew) => void', description: 'After a successful save.' },
          { name: 'onCancel', type: '() => void', description: 'Shows Cancel (asks before changes are discarded).' },
          { name: 'actions', type: 'ReactNode', description: 'Extra buttons in the toolbar.' },
          { name: 'readOnly', type: 'boolean', default: 'false', description: 'Nothing can be changed.' },
          {
            name: 'warnOnUnload',
            type: 'boolean',
            default: 'true',
            description: 'The browser asks before a page with unsaved changes is left.',
          },
          {
            name: 'renderControl',
            type: '(field, props) => ReactNode | undefined',
            description: 'Own control for a field.',
          },
          {
            name: 'onCreateLookupRecord',
            type: '(field) => key | Promise<key>',
            description: '"New ..." in lookups whose layout allows it.',
          },
          { name: 'form', type: 'DataSourceFormState', description: 'State of an own useDataSourceForm.' },
          {
            name: 'showSystemInternal / showDbGenerated / showParentKeys',
            type: 'boolean',
            default: 'false',
            description: 'Show fields that are hidden by default.',
          },
        ]}
      />
    </Section>
    <Section title='What comes from where'>
      <Prose>
        <ul>
          <li>
            <b>Control</b>: the FUSE type (String, Int32, Decimal, DateTime, Boolean, Guid); a
            lookup relation makes a <InlineCode>LookupSelect</InlineCode>, known values or static
            dropdown entries a <InlineCode>Select</InlineCode>; texts with more than 500 characters
            or <InlineCode>textIsMultiLine</InlineCode> get several lines; DateTime with{' '}
            <InlineCode>showTimePortion: false</InlineCode> is a date.
          </li>
          <li>
            <b>Required</b>: the schema (non-nullable); the layout can only add{' '}
            <InlineCode>required: true</InlineCode>.
          </li>
          <li>
            <b>Changeable</b>: setability flags (1 = on creation, 2 = on update); keys cannot be
            changed; <InlineCode>readOnly</InlineCode> locks all.
          </li>
          <li>
            <b>Not shown</b>: identities filled by the database, <InlineCode>systemInternal</InlineCode>{' '}
            fields, the keys of the parent (non-lookup relations) and layout{' '}
            <InlineCode>hidden</InlineCode> fields - they stay part of the record.
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable
        rows={[
          ['Ctrl+S / Cmd+S', 'Save (also Create).'],
          ['Tab / Shift+Tab', 'Next / previous field.'],
        ]}
      />
    </Section>
    <Guidelines
      dos={[
        'Describe fields in the schema and the layout of the module - not in the form code.',
        'Group long forms with partitions; use tabs when sections are independent.',
        'Use defaultValues for the context (parent record), not hidden extra fields.',
      ]}
      donts={[
        'Do not validate only in the browser - map server errors to fields.',
        'Do not show technical keys: give referenced entities an identity label.',
      ]}
    />
  </DocPage>
)

export const UseDataSourceFormPage = () => (
  <DocPage
    title='useDataSourceForm'
    status='new'
    lead='The binding of DataSourceForm as a hook - for own layouts: fields, values, change tracking, validation, insert / update, server errors.'
    imports={['useDataSourceForm', 'SchemaFieldControl', 'fieldsFromSchema']}
  >
    <Section title='Examples'>
      <E
        name='UseDataSourceFormHook'
        title='Own layout'
        description='SchemaFieldControl renders the control of a field; confirmDiscard asks before another record replaces unsaved changes.'
      />
      <E
        name='FieldsFromSchemaExample'
        title='fieldsFromSchema'
        description='What the form derives from schema and layout - usable without rendering, e.g. for exports or own editors.'
      />
    </Section>
    <Section title='Usage'>
      <CodeBlock
        code={`const form = useDataSourceForm(dataSource, { dataSourceManager, recordKey: id, layout })
// form.fields / form.sections        what to show
// form.getValue(name) / setValue     values (FUSE camelCase or PascalCase, both work)
// form.errorOf(name)                 the error to show (after leaving the field or Save)
// form.isReadOnly(name)              setability, keys, readOnly
// form.save() / reset() / newRecord() / load(key) / confirmDiscard()
// form.dirty / dirtyFields / isNew / saving / loading / loadError / formError
<DataSourceForm form={form} />      // or render it yourself`}
      />
    </Section>
    <Section title='Returns'>
      <PropsTable
        rows={[
          { name: 'fields / visibleFields', type: 'SchemaFormField[]', description: 'All / shown fields.' },
          { name: 'sections', type: 'FormSection[]', description: 'Sections from the layout partitions.' },
          { name: 'record / original', type: 'T', description: 'Current values / as loaded or last saved.' },
          { name: 'isNew / dirty / dirtyFields', type: 'boolean / boolean / string[]', description: 'State of the record.' },
          { name: 'getValue / setValue / setValues / touch', type: 'functions', description: 'Values; touch shows the error of a field.' },
          { name: 'errors / errorOf', type: '{ field: text } / (name) => text', description: 'All errors / the error to show.' },
          { name: 'formError / setFormError', type: 'string | null', description: 'Error without field (server, connection).' },
          { name: 'isReadOnly', type: '(name) => boolean', description: 'Can the field be changed?' },
          { name: 'validate / save', type: '() => boolean / () => Promise<boolean>', description: 'Shows all errors / validates and saves.' },
          { name: 'reset / newRecord / load', type: 'functions', description: 'Back to the original / a new record / another record.' },
          { name: 'confirmDiscard', type: '() => Promise<boolean>', description: 'Asks when there are unsaved changes.' },
          { name: 'loading / loadError / saving / submitted', type: 'state', description: 'Progress.' },
          { name: 'capabilities', type: 'IDataSourceCapabilities', description: 'What the backend supports.' },
        ]}
      />
    </Section>
    <Section title='Options'>
      <Prose>
        <p>
          The same binding options as <InlineCode>DataSourceForm</InlineCode>:{' '}
          <InlineCode>dataSourceManager</InlineCode>, <InlineCode>schemaRoot</InlineCode>,{' '}
          <InlineCode>layout</InlineCode>, <InlineCode>recordKey</InlineCode>,{' '}
          <InlineCode>record</InlineCode>, <InlineCode>defaultValues</InlineCode>,{' '}
          <InlineCode>include</InlineCode> / <InlineCode>exclude</InlineCode>,{' '}
          <InlineCode>fields</InlineCode>, <InlineCode>validate</InlineCode>,{' '}
          <InlineCode>readOnly</InlineCode>, <InlineCode>onSaved</InlineCode>,{' '}
          <InlineCode>onLoaded</InlineCode>, <InlineCode>reloadKey</InlineCode>.
        </p>
      </Prose>
    </Section>
  </DocPage>
)
