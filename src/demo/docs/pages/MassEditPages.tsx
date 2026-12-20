import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/MassEditExamples'

const raw: string = require('!!raw-loader!../examples/MassEditExamples.tsx').default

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

export const MassEditPage = () => (
  <DocPage
    title='Mass edit'
    status='new'
    lead='Set the same values in several records at once: "Edit selected" in a DataSourceTable, the MassEditDialog on its own, or massUpdateRecords without UI.'
    imports={['DataSourceTable', 'MassEditDialog', 'massUpdateRecords']}
  >
    <Callout title='Mass update of the backend, or record by record'>
      When the data source reports <InlineCode>supportsMassupdate</InlineCode> (FUSE-fx{' '}
      <InlineCode>GetCapabilities</InlineCode>), one call changes all records (
      <InlineCode>MassupdateByKeys</InlineCode>, or <InlineCode>Massupdate</InlineCode> for all
      records of the filter). Otherwise every record is saved on its own, with progress and a count
      of the records that failed. Only fields with the setability flag "batch update" (4) can be
      chosen; keys and generated identities never.
    </Callout>
    <Section title='In a DataSourceTable'>
      <E
        name='MassEditTable'
        title='massEdit'
        description='Select rows, then "Edit selected": choose the fields, enter the values, apply. The demo database has no mass update, so the records are saved one by one.'
      />
      <E
        name='MassEditFields'
        title='massEditFields'
        description='Only these fields can be set for several records.'
      />
      <E
        name='MassEditBackend'
        title='Backend with mass update'
        description='The data source reports supportsMassupdate: one call for all records, and the dialog offers "All records of the current filter".'
      />
    </Section>
    <Section title='MassEditDialog'>
      <E
        name='MassEditDialogOwn'
        title='Own records'
        description='The dialog for records of your own choice; onDone gets the counts.'
      />
      <E
        name='MassEditDialogStates'
        title='States'
        description='All saves fail: the error stays in the dialog. No settable field: a hint instead of the field list.'
      />
    </Section>
    <Section title='massUpdateRecords'>
      <E
        name='MassUpdateFunction'
        title='Without UI'
        description='The same logic as a function: mass update of the backend or record by record, with progress.'
      />
    </Section>
    <Section title='Props'>
      <Prose>
        <p>
          <InlineCode>DataSourceTable</InlineCode>: <InlineCode>massEdit</InlineCode> (needs{' '}
          <InlineCode>selectionMode='multiple'</InlineCode>) and{' '}
          <InlineCode>massEditFields</InlineCode>.
        </p>
      </Prose>
      <PropsTable
        rows={[
          { name: 'open / onClose', type: 'boolean / () => void', description: 'The dialog state.' },
          { name: 'dataSource', type: 'IDataSource', description: 'The data source of the records.' },
          { name: 'records', type: 'any[]', description: 'The records to change.' },
          {
            name: 'dataSourceManager',
            type: 'IDataSourceManagerWidget',
            description: 'For the schema and the lookups of the fields.',
          },
          { name: 'schemaRoot / layout', type: 'SchemaRoot / EntityLayout', description: 'Labels, lookups, known values.' },
          { name: 'fields', type: 'string[]', description: 'Only these fields can be chosen.' },
          {
            name: 'capabilities',
            type: 'IDataSourceCapabilities',
            description: 'supportsMassupdate: one call, and the choice "all records of the filter".',
          },
          { name: 'filter / total', type: 'LogicalExpression / number', description: 'The current filter of the table and the number of its records.' },
          { name: 'onDone', type: '(result: { updated, failed }) => void', description: 'After the update (e.g. reload).' },
          { name: 'entityLabel', type: 'string', description: "Name of the records in texts (default 'records')." },
          { name: 'entityLabelSingular', type: 'string', description: 'Name of one record (default: entityLabel).' },
        ]}
      />
    </Section>
    <Guidelines
      dos={[
        'Mark the fields that may be set for many records with the setability flag 4 in the schema.',
        'Let the backend report supportsMassupdate - one call instead of hundreds.',
      ]}
      donts={[
        'Do not offer keys, identities or fields whose value must differ per record.',
        'Do not hide failures: show how many records could not be changed.',
      ]}
    />
  </DocPage>
)
