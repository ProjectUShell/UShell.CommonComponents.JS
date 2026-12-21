import React, { useMemo, useRef, useState } from 'react'
import { SchemaRoot } from 'fusefx-modeldescription'
import {
  Alert,
  Button,
  DataSourceImport,
  DataSourceTable,
  Dialog,
  FileDropZone,
  ImportField,
  ImportMatch,
  ImportWizard,
  LocalStoreDataSourceManager,
  readTable,
  showToast,
  TableFile,
  validateIban,
} from '../../../index'

const csvFile = (text: string, name = 'people.csv') => new File([text], name, { type: 'text/csv' })

/** for all examples: a file with typical mistakes */
const SampleButton: React.FC<{ text: string; onFile: (file: File) => void }> = ({
  text,
  onFile,
}) => (
  <div>
    <Button size='small' onClick={() => onFile(csvFile(text))}>
      Use a sample file
    </Button>
  </div>
)

// #region Fields
// outside of the component or in useMemo: a new list starts the detection again
const peopleFields: ImportField[] = [
  { name: 'name', label: 'Name', required: true, maxLength: 40, aliases: ['Surname', 'Nachname'] },
  { name: 'born', label: 'Date of birth', kind: 'date' },
  { name: 'salary', label: 'Salary', kind: 'number', min: 0 },
  { name: 'active', label: 'Active', kind: 'boolean' },
]
// #endregion

const peopleCsv =
  'Surname;Date of birth;Salary;Active;Remark\n' +
  'Miller;24.12.1985;4.250,50;yes;\n' +
  'Smith;31.02.1990;3.100,00;yes;date does not exist\n' +
  ';01.05.1979;2.900,00;no;name missing\n' +
  'Brown;07.03.1988;much;no;no number\n' +
  'Miller;24.12.1985;4.250,50;yes;\n'

// #region ImportBasic
export const ImportBasic = () => {
  const [file, setFile] = useState<File | null>(null)
  return (
    <div className='flex flex-col gap-4'>
      <SampleButton text={peopleCsv} onFile={setFile} />
      <ImportWizard
        file={file}
        fields={peopleFields}
        saveRow={async (row) => {
          // call your server here; an error marks the row and the others go on
          await new Promise((done) => setTimeout(done, 300))
          console.log('saved', row.values)
        }}
        onImported={(r) => showToast(`${r.created} people imported`)}
      />
    </div>
  )
}
// #endregion

// #region ImportExisting
const customers = [
  { number: '1001', name: 'Miller Ltd', city: 'Bonn' },
  { number: '1002', name: 'Smith Inc', city: 'Ulm' },
]
const customerFields: ImportField[] = [
  { name: 'number', label: 'Number', required: true },
  { name: 'name', label: 'Name', required: true },
  { name: 'city', label: 'City' },
]
export const ImportExisting = () => {
  const [file, setFile] = useState<File | null>(null)
  return (
    <div className='flex flex-col gap-4'>
      <SampleButton
        text={'Number,Name,City\n1001,Miller Ltd,Berlin\n1002,Smith Inc,\n1003,Brown & Co,Kiel\n'}
        onFile={setFile}
      />
      <ImportWizard
        file={file}
        fields={customerFields}
        keyFields={['number']}
        // one list of records per key
        findExisting={async (keys) =>
          keys.map((k) => customers.filter((c) => c.number == k.number))
        }
        allowUpdate
        defaultExisting='update'
        saveRow={(row) => {
          const isNew: boolean = !row.existing
          showToast(`${isNew ? 'New' : 'Changed'}: ${JSON.stringify(row.values)}`)
        }}
      />
    </div>
  )
}
// #endregion

// #region ImportRules
const accountFields: ImportField[] = [
  { name: 'owner', label: 'Owner', required: true },
  { name: 'iban', label: 'IBAN', valueFormat: 'iban', required: true },
  {
    name: 'kind',
    label: 'Kind',
    kind: 'choice',
    choices: [
      { value: 1, label: 'Private' },
      { value: 2, label: 'Business' },
    ],
  },
  { name: 'from', label: 'Valid from', kind: 'date' },
  { name: 'to', label: 'Valid to', kind: 'date' },
]
export const ImportRules = () => {
  const [file, setFile] = useState<File | null>(null)
  return (
    <div className='flex flex-col gap-4'>
      <SampleButton
        text={
          'Owner;IBAN;Kind;Valid from;Valid to\n' +
          'Miller;DE89 3704 0044 0532 0130 00;private;01/02/2026;05/03/2026\n' +
          'Smith;DE89 3704 0044 0532 0130 01;Business;01/02/2026;\n' +
          'Brown;DE89 3704 0044 0532 0130 00;Secret;03/02/2026;01/02/2026\n'
        }
        onFile={setFile}
      />
      <ImportWizard
        file={file}
        fields={accountFields}
        // rules over several fields, or that the field does not know
        validate={(v) => ({
          iban: v.iban ? validateIban(v.iban) : null,
          to: v.from && v.to && v.to < v.from ? 'Is before the start' : null,
        })}
        saveRow={async () => undefined}
      />
    </div>
  )
}
// #endregion

// #region ImportResolve
const cities = [
  { id: 1, name: 'Berlin' },
  { id: 2, name: 'Frankfurt (Main)' },
  { id: 3, name: 'Frankfurt (Oder)' },
]
const personFields: ImportField[] = [
  { name: 'name', label: 'Name', required: true },
  {
    name: 'cityId',
    label: 'City',
    // called once with all different texts of the column
    resolve: async (texts) => {
      const result = new Map<string, ImportMatch[]>()
      texts.forEach((text) =>
        result.set(
          text,
          cities
            .filter((c) => c.name.toLowerCase().startsWith(text.toLowerCase()))
            .map((c) => ({ value: c.id, label: c.name })),
        ),
      )
      return result
    },
  },
]
export const ImportResolve = () => {
  const [file, setFile] = useState<File | null>(null)
  return (
    <div className='flex flex-col gap-4'>
      <SampleButton
        text={'Name;City\nMiller;berlin\nSmith;Frankfurt\nBrown;Atlantis\n'}
        onFile={setFile}
      />
      <ImportWizard
        file={file}
        fields={personFields}
        saveRow={(row) => showToast(`${row.values.name}: city ${row.values.cityId}`)}
      />
    </div>
  )
}
// #endregion

// #region ImportAllAtOnce
export const ImportAllAtOnce = () => {
  const [file, setFile] = useState<File | null>(null)
  const attempts = useRef(0)
  return (
    <div className='flex flex-col gap-4'>
      <SampleButton text={'Name;Salary\nMiller;4250,5\nSmith;3100,5\n'} onFile={setFile} />
      <ImportWizard
        file={file}
        fields={peopleFields}
        saveRows={async (rows, { signal, onProgress }) => {
          await new Promise((done) => setTimeout(done, 1000))
          signal.throwIfAborted()
          onProgress(rows.length)
          // an error means: nothing was stored. Rows that failed alone can be returned
          if (attempts.current++ == 0) throw new Error('The server is busy, nothing was stored.')
        }}
      />
    </div>
  )
}
// #endregion

// #region ImportFailures
export const ImportFailures = () => {
  const [file, setFile] = useState<File | null>(null)
  return (
    <div className='flex flex-col gap-4'>
      <SampleButton
        text={'Name;Salary\nMiller;4250,5\nSmith;9900,5\nBrown;1,5\n'}
        onFile={setFile}
      />
      <ImportWizard
        file={file}
        fields={peopleFields}
        saveRow={async (row) => {
          await new Promise((done) => setTimeout(done, 400))
          // also { errors: { salary: '...' } } of a server leads to the field
          if (Number(row.values.salary) > 9000)
            throw { errors: { salary: ['Needs an approval above 9,000'] } }
        }}
      />
    </div>
  )
}
// #endregion

// #region ImportDialog
export const ImportDialog = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Import people</Button>
      {open && (
        <Dialog
          title='Import people'
          size='xlarge'
          closeOnBackdrop={false}
          onClose={() => setOpen(false)}
        >
          <ImportWizard
            fields={peopleFields}
            fileDescription='The export of the payroll, as CSV'
            warnRows={500}
            saveRow={async () => undefined}
            onCancel={() => setOpen(false)}
            onClose={() => setOpen(false)}
          />
        </Dialog>
      )}
    </>
  )
}
// #endregion

const field = (name: string, type: string, more: object = {}) => ({
  name,
  type,
  required: false,
  ...more,
})
const entity = (name: string, namePlural: string, unique: string, fields: any[]) => ({
  name,
  namePlural,
  primaryKeyIndexName: 'PK',
  inheritedEntityName: null,
  indices: [
    { name: 'PK', unique: true, memberFieldNames: ['Id'] },
    { name: unique, unique: true, memberFieldNames: [unique] },
    { name: 'Bank', unique: false, memberFieldNames: ['BankId'] },
  ],
  fields: [field('Id', 'Int32', { required: true, dbGeneratedIdentity: true }), ...fields],
})
const root: SchemaRoot = {
  entities: [
    entity('Bank', 'Banks', 'Bic', [
      field('Name', 'String', { required: true, identityLabel: true }),
      field('Bic', 'String', { required: true }),
    ]),
    entity('Employee', 'Employees', 'Email', [
      field('LastName', 'String', { required: true, identityLabel: true }),
      field('Email', 'String', { required: true, maxLength: 60 }),
      field('Salary', 'Decimal'),
      field('Start', 'DateTime'),
      field('BankId', 'Int32'),
    ]),
  ],
  relations: [
    {
      name: 'Bank_Employee',
      primaryEntityName: 'Bank',
      foreignEntityName: 'Employee',
      foreignKeyIndexName: 'Bank',
      isLookupRelation: true,
      primaryEntityIsOptional: true,
      foreignEntityIsMultiple: true,
      primaryNavigationName: 'Employees',
      foreignNavigationName: 'Bank',
    },
  ],
  knownValueRanges: [],
} as any

export const employeesCsv =
  'Last name;E-Mail;Salary;Start;Bank\n' +
  'Miller;miller@example.com;4.500,00;01.04.2026;First Bank\n' +
  'Smith;smith@example.com;3.100,00;15.04.2026;SECOXX22\n' +
  'Brown;brown@example.com;2.900,00;01.05.2026;Unknown Bank\n' +
  'Jones;;3.000,00;01.05.2026;First Bank\n'

let manager: LocalStoreDataSourceManager | null = null
export function useImportData() {
  return useMemo(() => {
    if (!manager) {
      manager = new LocalStoreDataSourceManager(root, 'docs-import')
      ;(manager.tryGetDataSource('Bank') as any).setAllRecords([
        { Id: 1, Name: 'First Bank', Bic: 'FIRSXX11' },
        { Id: 2, Name: 'Second Bank', Bic: 'SECOXX22' },
      ])
      ;(manager.tryGetDataSource('Employee') as any).setAllRecords([
        {
          Id: 1,
          LastName: 'Miller',
          Email: 'miller@example.com',
          Salary: 4250,
          Start: null,
          BankId: 2,
        },
      ])
    }
    return { manager, employees: manager.tryGetDataSource('Employee')! }
  }, [])
}

// #region SourceImport
export const SourceImport = () => {
  const { manager, employees } = useImportData()
  const [file, setFile] = useState<File | null>(null)
  const [version, setVersion] = useState(0)
  return (
    <div className='flex flex-col gap-4'>
      <SampleButton text={employeesCsv} onFile={setFile} />
      <DataSourceImport
        file={file}
        dataSource={employees}
        dataSourceManager={manager}
        allowUpdate
        onImported={() => setVersion((v) => v + 1)}
      />
      <DataSourceTable key={version} dataSource={employees} dataSourceManager={manager} />
    </div>
  )
}
// #endregion

// #region SourceFields
const importFields = [{ name: 'LastName', label: 'Name', aliases: ['Employee', 'Mitarbeiter'] }]
export const SourceFields = () => {
  const { manager, employees } = useImportData()
  const [file, setFile] = useState<File | null>(null)
  return (
    <div className='flex flex-col gap-4'>
      <SampleButton
        text={'Mitarbeiter;E-Mail\nGreen;green@example.com\nWhite;white@sample.org\n'}
        onFile={setFile}
      />
      <DataSourceImport
        file={file}
        dataSource={employees}
        dataSourceManager={manager}
        fields={importFields}
        exclude={['Salary']}
        defaultValues={{ BankId: 1 }}
        keyFields={['LastName', 'Email']}
        validate={(e) => ({
          Email: e.Email?.endsWith('@example.com') ? null : 'Only addresses of example.com',
        })}
      />
    </div>
  )
}
// #endregion

// #region ReadTable
export const ReadTable = () => {
  const [table, setTable] = useState<TableFile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const read = (source: File | string) =>
    readTable(source).then(
      (t) => {
        setTable(t)
        setError(null)
      },
      (e) => setError(e.message),
    )
  return (
    <div className='flex flex-col gap-3'>
      <FileDropZone accept='.csv,.xlsx' multiple={false} onFiles={([f]) => void read(f)} />
      <div>
        <Button size='small' onClick={() => void read('Name;Amount\nMiller;"1.234,50"')}>
          Read a text
        </Button>
      </div>
      {error && <Alert level='danger'>{error}</Alert>}
      {table && (
        <pre className='m-0 max-h-60 overflow-auto rounded-panel bg-surface-sunken p-3 text-xs'>
          {JSON.stringify({ ...table, rows: table.rows.slice(0, 5) }, null, 2)}
        </pre>
      )}
    </div>
  )
}
// #endregion

// #region ReadTableOptions
export const ReadTableOptions = () => {
  const [rows, setRows] = useState<unknown>(null)
  const read = async () => {
    // "ü" of an old Windows program, separated by "|"
    const file = new Blob([new Uint8Array([0x4d, 0xfc, 0x6c, 0x6c, 0x7c, 0x31])])
    setRows((await readTable(file, { separator: '|', encoding: 'windows-1252' })).rows)
  }
  return (
    <div className='flex items-center gap-3'>
      <Button size='small' onClick={() => void read()}>
        Read
      </Button>
      <code className='text-sm'>{JSON.stringify(rows)}</code>
    </div>
  )
}
// #endregion
