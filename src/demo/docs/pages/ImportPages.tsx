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
import * as ex from '../examples/ImportExamples'

const raw: string = require('!!raw-loader!../examples/ImportExamples.tsx').default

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

const commonRows = [
  {
    name: 'validate',
    type: '(values, isNew) => { [field]: text }',
    description:
      'Own rules for a row, in addition to the ones of the fields. For a change with all values of the record.',
  },
  {
    name: 'keyFields',
    type: 'string[]',
    description: 'Fields that identify a record; the user can choose others.',
  },
  {
    name: 'allowUpdate',
    type: 'boolean',
    default: 'false',
    description: 'Offers to change existing records. Otherwise they are skipped.',
  },
  {
    name: 'defaultExisting',
    type: "'skip' | 'update'",
    default: "'skip'",
    description: 'What is chosen at the start.',
  },
  {
    name: 'saveRows',
    type: '(rows, { signal, onProgress }) => Promise<failures>',
    description:
      'Stores all rows at once instead of one by one. An error means that nothing was stored.',
  },
  {
    name: 'file',
    type: 'File | null',
    description: 'A file that is chosen already, e.g. dropped somewhere else.',
  },
  {
    name: 'warnRows',
    type: 'number',
    default: '10000',
    description: 'Shows a hint above this number of rows.',
  },
  { name: 'fileDescription', type: 'ReactNode', description: 'Text in the field for the file.' },
  {
    name: 'onImported',
    type: '({ created, updated, skipped, failed }) => void',
    description: 'After every run that stored something, e.g. to load a table again.',
  },
  { name: 'onCancel / onClose', type: '() => void', description: 'Shows "Cancel" / "Close".' },
  { name: 'headingLevel', type: '2 | 3 | 4', default: '3', description: 'Of the step title.' },
  { name: 'locale', type: 'string', description: 'For numbers and dates in the table.' },
]

export const ImportWizardPage = () => (
  <DocPage
    title='ImportWizard'
    status='new'
    lead='Takes over CSV and Excel files: assign the columns, find and correct mistakes, store the rows.'
    imports={['ImportWizard']}
  >
    <Section title='Examples'>
      <E
        name='ImportBasic'
        title='Fields and a function that stores a row'
        description='The sample file has a date that does not exist, a missing name, a text instead of a number and a repeated row.'
        also='Fields'
      />
      <E
        name='ImportExisting'
        title='Existing records'
        description='1001 gets another city, 1002 stays the same (an empty cell changes nothing), 1003 is new.'
      />
      <E
        name='ImportRules'
        title='Choices, IBAN and own rules'
        description='All dates of the sample can be read in two ways. The wizard asks instead of guessing.'
      />
      <E
        name='ImportResolve'
        title='Names instead of keys'
        description='No match and several matches are errors of the row.'
      />
      <E
        name='ImportFailures'
        title='The server refuses a row'
        description='The others are stored. Correct the row and import again: nothing is stored twice.'
      />
      <E
        name='ImportAllAtOnce'
        title='All or nothing'
        description='One call for all rows. The first attempt fails here.'
      />
      <E name='ImportDialog' title='In a dialog' />
    </Section>
    <Section title='Good to know'>
      <Prose>
        <ul>
          <li>
            Files: .xlsx, .csv, .tsv, .txt, or cells copied in Excel (Ctrl+V). Old .xls files and
            files with a password have to be saved as .xlsx first.
          </li>
          <li>
            Separator, character set, headings and columns are recognized and can be changed.
            Numbers like 1.234 and dates like 01/02/2026 are never guessed: when the file does not
            make clear what is meant, the user chooses.
          </li>
          <li>
            Repeated rows: with key fields identical rows are taken once, the same key with other
            contents is an error. Without key fields the user is asked.
          </li>
          <li>
            &quot;Cancel the import&quot; stops after the current row. What is stored stays stored,
            and the import can go on.
          </li>
          <li>After 20 failures in a row the import stops by itself.</li>
          <li>
            &quot;Save rows with errors&quot; writes a CSV file with the reason in the last column.
            After a correction it can be imported as it is.
          </li>
        </ul>
      </Prose>
      <Callout title='Many rows'>
        <span>
          The file is read in the browser and every row is one request. That is made for some
          thousand rows. For more, upload the file and import it on the server.
        </span>
      </Callout>
      <Guidelines
        dos={[
          'Name the columns users know from their files in aliases.',
          'Set keyFields when records have a number or an e-mail address.',
        ]}
        donts={[
          'Do not build the list of fields in every render: use a constant or useMemo.',
          'Do not switch on allowUpdate without a reason: a wrong file changes many records.',
        ]}
      />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable
        rows={[
          ['Ctrl + V', 'In the first step: takes cells copied in Excel.'],
          ['Enter', 'On a row of the check: opens the correction.'],
          ['Tab', 'Stepper, content, buttons.'],
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'fields', type: 'ImportField[]', description: 'See below.' },
          {
            name: 'saveRow',
            type: '(row, signal) => void | Promise',
            description:
              'Stores one row: row.values, row.existing for a change. Throw an error or return false when it failed.',
          },
          {
            name: 'findExisting',
            type: '(keys, signal) => Promise<record[][]>',
            description: 'The records with these keys, one list per key.',
          },
          {
            name: 'primaryKey',
            type: 'string[]',
            description: 'Always the key when the file contains it.',
          },
          {
            name: 'readValue',
            type: '(record, field) => unknown',
            description: 'Reads a value of an existing record. Default: record[field].',
          },
          ...commonRows,
          {
            name: 'dataSourceManager',
            type: 'IDataSourceManagerWidget',
            description: 'For corrections of fields with lookupEntityName.',
          },
        ]}
      />
    </Section>
    <Section title='A field'>
      <PropsTable
        rows={[
          { name: 'name, label', type: 'string', description: 'Required.' },
          {
            name: 'kind',
            type: "'text' | 'integer' | 'number' | 'boolean' | 'date' | 'datetime' | 'choice' | ...",
            default: "'text'",
            description: 'Type of the value, as in forms.',
          },
          {
            name: 'aliases',
            type: 'string[]',
            description:
              'Other headings of the column. Upper case, umlauts and signs do not matter.',
          },
          {
            name: 'required, maxLength, min, max, pattern',
            type: '',
            description: 'Rules, as in forms.',
          },
          { name: 'choices', type: '{ value, label }[]', description: 'For kind "choice".' },
          {
            name: 'valueFormat',
            type: 'string',
            description: 'iban, taxId, percent, minutes ...: the notations of the business inputs.',
          },
          {
            name: 'resolve',
            type: '(texts, signal) => Promise<Map<text, { value, label }[]>>',
            description: 'Turns texts into keys. One match is expected.',
          },
          {
            name: 'defaultValue',
            type: 'unknown',
            description: 'Start value of "The same value for all".',
          },
          { name: 'description', type: 'string', description: 'Hint when assigning the columns.' },
        ]}
      />
    </Section>
  </DocPage>
)

export const DataSourceImportPage = () => (
  <DocPage
    title='DataSourceImport'
    status='new'
    lead='Import assistant for a FUSE-fx repository or any other data source: fields, checks and references come from the schema.'
    imports={['DataSourceImport']}
  >
    <Section title='Examples'>
      <E
        name='SourceImport'
        title='Import into a data source'
        description='Employees are recognized by their e-mail address (unique index), banks by name or BIC. Choose "Change" to update Miller.'
      />
      <E
        name='SourceFields'
        title='Adapt fields, fixed values, own key and rules'
        description='All new employees get the bank 1. The column "Mitarbeiter" is known by its alias.'
      />
    </Section>
    <Section title='Good to know'>
      <Prose>
        <ul>
          <li>
            References are found by their label, otherwise by the key, otherwise by an indexed or
            searchable text field such as a number or a code. Only complete matches count.
          </li>
          <li>
            Existing records are recognized by the primary key when the file contains it, otherwise
            by the first unique index the user can fill, or by <InlineCode>keyFields</InlineCode>.
          </li>
          <li>
            A change only touches the assigned fields. Empty cells and fixed values change nothing,
            and a record that already has all values is not stored again.
          </li>
          <li>
            Rows are stored one after the other with the insert and update methods of the data
            source, so rules and permissions of the server apply. There is no transaction; for that
            use <InlineCode>saveRows</InlineCode> with an own service.
          </li>
          <li>
            Without the permission to add records a hint is shown instead of the wizard; without the
            permission to change them <InlineCode>allowUpdate</InlineCode> has no effect.
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'dataSource', type: 'IDataSource', description: 'The repository of the entity.' },
          {
            name: 'dataSourceManager, schemaRoot, layout',
            type: '',
            description: 'References, labels, value formats, as in DataSourceForm.',
          },
          {
            name: 'fields',
            type: 'Partial<ImportField>[]',
            description: 'Changes of generated fields by name, e.g. aliases.',
          },
          {
            name: 'include, exclude',
            type: 'string[]',
            description: 'Which fields can be filled.',
          },
          {
            name: 'showParentKeys',
            type: 'boolean',
            description: 'Also offers the key of the parent record.',
          },
          {
            name: 'defaultValues',
            type: 'object',
            description:
              'Values of all new records, e.g. the parent. These fields are not offered.',
          },
          ...commonRows,
        ]}
      />
    </Section>
  </DocPage>
)

export const ReadTablePage = () => (
  <DocPage
    title='readTable'
    status='new'
    lead='Reads the rows of a CSV or Excel file in the browser, for own imports without the wizard.'
    imports={['readTable', 'parseCsv', 'detectSeparator']}
  >
    <Section title='Examples'>
      <E name='ReadTable' title='File or text' description='Shows the first five rows.' />
      <E name='ReadTableOptions' title='Given separator and character set' />
    </Section>
    <Section title='Good to know'>
      <Prose>
        <ul>
          <li>
            CSV cells are texts. Excel cells are texts, numbers or booleans; dates come as ISO text
            (<InlineCode>2026-12-31</InlineCode>), percentages as <InlineCode>19%</InlineCode>, so
            that the meaning is not lost.
          </li>
          <li>
            Of formulas the last calculated value is read. Colors, pictures and macros are ignored.
          </li>
          <li>
            Files that are no table, damaged or protected by a password throw an error with a text
            for users.
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='Parameters'>
      <PropsTable
        rows={[
          { name: 'source', type: 'Blob | string', description: 'File or text.' },
          {
            name: 'separator',
            type: "';' | ',' | '\\t' | '|'",
            description: 'CSV: recognized when it is missing.',
          },
          {
            name: 'encoding',
            type: "'utf-8' | 'windows-1252' | 'utf-16le' | 'utf-16be'",
            description: 'CSV: recognized when it is missing.',
          },
          {
            name: 'sheet',
            type: 'string',
            description: 'Excel: name of the sheet. Default: the first visible one.',
          },
        ]}
      />
    </Section>
    <Section title='Result'>
      <PropsTable
        rows={[
          { name: 'kind', type: "'csv' | 'xlsx'", description: '' },
          {
            name: 'rows',
            type: '(string | number | boolean | null)[][]',
            description: 'All rows with their position in the file; empty rows are empty lists.',
          },
          { name: 'separator, encoding', type: '', description: 'CSV: what was used.' },
          {
            name: 'sheet, sheets',
            type: '',
            description: 'Excel: the sheet read and all visible.',
          },
        ]}
      />
    </Section>
  </DocPage>
)
