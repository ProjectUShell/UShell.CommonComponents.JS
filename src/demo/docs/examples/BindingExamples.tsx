import React, { useMemo, useState } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource } from 'ushell-modulebase'
import {
  Button,
  DataSourceTable,
  FilterBuilder,
  FilterField,
  SavedFilters,
  columnsFromSchema,
  combineExpressions,
  describeExpression,
  filterFieldsOf,
  lookupOptionsLoader,
  DataTable,
  LocalStoreDataSourceManager,
  LookupSelect,
  FormField,
  Select,
  useDataSourceTable,
} from '../../../index'
import { PlusIcon, TrashIcon } from './icons'

// ------------------------------------------------------------------ demo database (browser storage)
// The examples run without a backend: a LocalStoreDataSourceManager is an IDataSourceManager like
// the FuseDataStore of a module - the tables do not see the difference.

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

const entity = (
  name: string,
  namePlural: string,
  fields: any[],
  indices: any[] = [],
): EntitySchema =>
  ({
    name,
    namePlural,
    inheritedEntityName: null,
    summary: '',
    isBlEntrypoint: true,
    primaryKeyIndexName: 'PK',
    indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }, ...indices],
    fields,
  }) as any

export const demoSchema: SchemaRoot = {
  entities: [
    entity('Country', 'Countries', [
      f('Id', 'Int32', { required: true }),
      f('Name', 'String', { identityLabel: true, required: true }),
      f('IsoCode', 'String'),
    ]),
    entity(
      'Customer',
      'Customers',
      [
        f('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
        f('Name', 'String', { identityLabel: true, required: true, filterable: 2 }),
        f('City', 'String', { filterable: 2 }),
        f('CountryId', 'Int32'),
        f('Segment', 'Int32', { knownValueRangeName: 'Segment' }),
        f('Revenue', 'Decimal'),
        f('CustomerSince', 'DateTime'),
        f('Active', 'Boolean', { required: true }),
        f('ExternalKey', 'Guid', { systemInternal: true }),
      ],
      [{ name: 'FK_Country', unique: false, memberFieldNames: ['CountryId'] }],
    ),
    entity('Department', 'Departments', [
      f('Id', 'Int32', { required: true }),
      f('Name', 'String', { identityLabel: true, required: true }),
      f('ParentId', 'Int32'),
      f('Budget', 'Decimal'),
    ]),
  ],
  relations: [
    {
      name: 'Country_Customer',
      primaryEntityName: 'Country',
      foreignEntityName: 'Customer',
      foreignKeyIndexName: 'FK_Country',
      isLookupRelation: true,
      primaryEntityIsOptional: true,
      foreignEntityIsMultiple: true,
      primaryNavigationName: 'Customers',
      foreignNavigationName: 'Country',
      primaryNavigationSummary: '',
      foreignNavigationSummary: '',
      cascadeDelete: false,
    },
  ],
  knownValueRanges: [
    {
      name: 'Segment',
      knownValues: [
        { valueSerialized: '1', label: 'Small business' },
        { valueSerialized: '2', label: 'Mid-market' },
        { valueSerialized: '3', label: 'Enterprise' },
        { valueSerialized: '4', label: 'Public sector' },
      ],
    },
  ],
} as any

const departments = [
  { Id: 1, Name: 'Management', ParentId: null, Budget: 120000 },
  { Id: 2, Name: 'Sales', ParentId: 1, Budget: 80000 },
  { Id: 3, Name: 'Sales North', ParentId: 2, Budget: 30000 },
  { Id: 4, Name: 'Sales South', ParentId: 2, Budget: 35000 },
  { Id: 5, Name: 'Engineering', ParentId: 1, Budget: 150000 },
  { Id: 6, Name: 'Platform', ParentId: 5, Budget: 70000 },
  { Id: 7, Name: 'Facilities', ParentId: null, Budget: 20000 },
]

const countries = [
  { id: 1, name: 'Germany', isoCode: 'DE' },
  { id: 2, name: 'Austria', isoCode: 'AT' },
  { id: 3, name: 'Switzerland', isoCode: 'CH' },
  { id: 4, name: 'France', isoCode: 'FR' },
  { id: 5, name: 'Netherlands', isoCode: 'NL' },
]
const cities: [string, number][] = [
  ['Berlin', 1],
  ['Hamburg', 1],
  ['Munich', 1],
  ['Cologne', 1],
  ['Vienna', 2],
  ['Graz', 2],
  ['Zurich', 3],
  ['Basel', 3],
  ['Paris', 4],
  ['Lyon', 4],
  ['Amsterdam', 5],
  ['Utrecht', 5],
]
const names: string[] = [
  'Adler',
  'Berger',
  'Conrad',
  'Dietrich',
  'Ebert',
  'Falk',
  'Graf',
  'Hoffmann',
  'Imhof',
  'Jansen',
  'Keller',
  'Lorenz',
  'Maurer',
  'Neumann',
  'Otto',
  'Peters',
  'Quandt',
  'Roth',
  'Sauer',
  'Thiel',
  'Ulrich',
  'Vogel',
  'Winter',
  'Xander',
  'Young',
  'Zeller',
]
const forms: string[] = ['GmbH', 'AG', 'KG', 'SE', '& Co.', 'Group']

function demoCustomers() {
  const result: any[] = []
  for (let i = 1; i <= 64; i++) {
    const [city, countryId] = cities[(i * 7) % cities.length]
    result.push({
      id: i,
      name: `${names[(i * 5) % names.length]} ${forms[i % forms.length]}`,
      city,
      // a few customers without country (lookup filter "empty")
      countryId: i % 13 == 0 ? null : countryId,
      segment: (i % 4) + 1,
      revenue: Math.round(((i * 7919) % 250000) * 100 + 5000_00) / 100,
      customerSince: new Date(Date.UTC(2014 + (i % 12), (i * 3) % 12, 1 + (i % 27))).toISOString(),
      active: i % 5 != 0,
      externalKey: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    })
  }
  return result
}

/** the demo database of the docs: seeded once per page load (edits in the examples are kept until reload) */
let demoManager: LocalStoreDataSourceManager | null = null
export function useDemoDatabase(): LocalStoreDataSourceManager {
  return useMemo(() => {
    if (demoManager) return demoManager
    demoManager = new LocalStoreDataSourceManager(demoSchema, 'docs-binding')
    ;(demoManager.tryGetDataSource('Country') as any).setAllRecords(countries)
    ;(demoManager.tryGetDataSource('Customer') as any).setAllRecords(demoCustomers())
    ;(demoManager.tryGetDataSource('Department') as any).setAllRecords(departments)
    return demoManager
  }, [])
}

const Value: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className='text-xs text-fg-muted'>{children}</div>
)

// #region DataSourceTableBasic
export function DataSourceTableBasic() {
  // in a module: const dataStore = widgetHost (or a FuseDataStore) - the same interface
  const dataStore = useDemoDatabase()
  const customers: IDataSource = dataStore.tryGetDataSource('Customer')
  return (
    <DataSourceTable dataSource={customers} dataSourceManager={dataStore} defaultPageSize={8} />
  )
}
// #endregion DataSourceTableBasic

// #region DataSourceTableSchemaOnly
export function DataSourceTableSchemaOnly() {
  // without dataSourceManager: no lookup labels (keys are shown) and no known values -
  // pass schemaRoot for the known values
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      aria-label='Customers (no manager)'
      dataSource={dataStore.tryGetDataSource('Customer')}
      defaultPageSize={5}
    />
  )
}
// #endregion DataSourceTableSchemaOnly

// #region DataSourceTableLayout
export function DataSourceTableLayout() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Customer')}
      dataSourceManager={dataStore}
      defaultPageSize={5}
      // an EntityLayout (module.json / layout description): order and labels
      layout={
        {
          entityName: 'Customer',
          tableFields: ['Name', 'CountryId', 'Revenue', 'Active'],
          fieldLayouts: [
            { fieldName: 'Name', displayLabel: 'Company' },
            { fieldName: 'CountryId', displayLabel: 'Home country' },
          ],
        } as any
      }
    />
  )
}
// #endregion DataSourceTableLayout

// #region DataSourceTableIncludeExclude
export function DataSourceTableIncludeExclude() {
  const dataStore = useDemoDatabase()
  const customers = dataStore.tryGetDataSource('Customer')
  return (
    <div className='flex flex-col gap-6'>
      <DataSourceTable
        aria-label='Customers (include)'
        dataSource={customers}
        dataSourceManager={dataStore}
        include={['Name', 'City', 'Segment']}
        defaultPageSize={4}
        showSearch={false}
      />
      <DataSourceTable
        aria-label='Customers (exclude)'
        dataSource={customers}
        dataSourceManager={dataStore}
        exclude={['Id', 'CustomerSince', 'Revenue']}
        defaultPageSize={4}
        showSearch={false}
      />
    </div>
  )
}
// #endregion DataSourceTableIncludeExclude

// #region DataSourceTableColumns
export function DataSourceTableColumns() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Customer')}
      dataSourceManager={dataStore}
      include={['Name', 'Segment', 'Revenue', 'Active']}
      defaultPageSize={5}
      // same key: overrides properties of the generated column; new key: an extra column
      columns={[
        { key: 'Revenue', type: 'currency', currency: 'EUR', header: 'Revenue (EUR)' },
        {
          key: 'Active',
          render: (active: boolean) => (
            <span
              className={
                'rounded-full px-2 py-0.5 text-xs font-medium ' +
                (active ? 'bg-success-subtle text-success' : 'bg-surface-sunken text-fg-muted')
              }
            >
              {active ? 'Active' : 'Inactive'}
            </span>
          ),
        },
        {
          key: 'Initials',
          header: 'Initials',
          value: (c: any) => c.name.slice(0, 2).toUpperCase(),
          sortable: false,
        },
      ]}
    />
  )
}
// #endregion DataSourceTableColumns

// #region DataSourceTableColumnsFunction
export function DataSourceTableColumnsFunction() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Customer')}
      dataSourceManager={dataStore}
      defaultPageSize={5}
      // a function gets the generated columns: reorder, pin, remove ...
      columns={(generated) =>
        generated
          .filter((c) => c.key != 'Id')
          .map((c) => (c.key == 'Name' ? { ...c, pinned: true, width: 200 } : c))
      }
    />
  )
}
// #endregion DataSourceTableColumnsFunction

// #region DataSourceTableFixedFilter
export function DataSourceTableFixedFilter() {
  const dataStore = useDemoDatabase()
  const [countryId, setCountryId] = useState<number>(1)
  // the parent record of a detail table, "only active", the permissions of a user ...:
  // combined with AND, the user does not see it as a chip and cannot remove it
  const filter: LogicalExpression = useMemo(
    () => ({
      matchAll: true,
      negate: false,
      subTree: [],
      predicates: [
        { fieldName: 'CountryId', operator: '==', valueSerialized: JSON.stringify(countryId) },
        { fieldName: 'Active', operator: '==', valueSerialized: 'true' },
      ],
    }),
    [countryId],
  )
  return (
    <div className='flex flex-col gap-3'>
      <div className='w-56'>
        <Select
          aria-label='Country'
          options={countries.map((c) => ({ value: c.id, label: c.name }))}
          value={countryId}
          onChange={(v) => v && setCountryId(v)}
        />
      </div>
      <DataSourceTable
        aria-label='Active customers of the country'
        dataSource={dataStore.tryGetDataSource('Customer')}
        dataSourceManager={dataStore}
        filter={filter}
        exclude={['CountryId', 'Active']}
        defaultPageSize={5}
      />
    </div>
  )
}
// #endregion DataSourceTableFixedFilter

// #region DataSourceTableDefaultFilters
export function DataSourceTableDefaultFilters() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Customer')}
      dataSourceManager={dataStore}
      defaultPageSize={5}
      // initial column filters: visible as chips, the user can change or remove them
      defaultFilters={{
        Segment: { kind: 'choice', values: [3, 4] },
        Revenue: { kind: 'range', from: 1000 },
      }}
      defaultSorting={[{ key: 'Revenue', descending: true }]}
    />
  )
}
// #endregion DataSourceTableDefaultFilters

// #region DataSourceTableSearch
export function DataSourceTableSearch() {
  const dataStore = useDemoDatabase()
  const [search, setSearch] = useState('')
  return (
    <div className='flex flex-col gap-2'>
      <DataSourceTable
        dataSource={dataStore.tryGetDataSource('Customer')}
        dataSourceManager={dataStore}
        defaultPageSize={5}
        searchPlaceholder='Name or city'
        onSearchChange={setSearch}
      />
      <Value>
        search text: '{search}' - searched in the fields with filterable = Substring (Name, City)
      </Value>
    </div>
  )
}
// #endregion DataSourceTableSearch

// #region DataSourceTableNoToolbar
export function DataSourceTableNoToolbar() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Country')}
      dataSourceManager={dataStore}
      showSearch={false}
      showFilterChips={false}
      filterable={false}
      columnChooser={false}
      pagination={false}
      clientSide
    />
  )
}
// #endregion DataSourceTableNoToolbar

// #region DataSourceTableClientSide
export function DataSourceTableClientSide() {
  const dataStore = useDemoDatabase()
  // loads all records once; sorting and paging happen in the browser (small lists)
  return (
    <DataSourceTable
      aria-label='Countries'
      dataSource={dataStore.tryGetDataSource('Country')}
      dataSourceManager={dataStore}
      clientSide
      defaultPageSize={3}
    />
  )
}
// #endregion DataSourceTableClientSide

// #region DataSourceTableSelection
export function DataSourceTableSelection() {
  const dataStore = useDemoDatabase()
  const [selected, setSelected] = useState<(string | number)[]>([])
  return (
    <div className='flex flex-col gap-2'>
      <DataSourceTable
        dataSource={dataStore.tryGetDataSource('Customer')}
        dataSourceManager={dataStore}
        include={['Name', 'City', 'CountryId']}
        defaultPageSize={5}
        selectionMode='multiple'
        selectedIds={selected}
        onSelectionChange={(ids) => setSelected(ids)}
      />
      <Value>selected ids (the primary key of the schema): {JSON.stringify(selected)}</Value>
    </div>
  )
}
// #endregion DataSourceTableSelection

// #region DataSourceTableCommands
export function DataSourceTableCommands() {
  const dataStore = useDemoDatabase()
  const customers = dataStore.tryGetDataSource('Customer')
  const [opened, setOpened] = useState<string>('')
  return (
    <div className='flex flex-col gap-2'>
      <DataSourceTable
        dataSource={customers}
        dataSourceManager={dataStore}
        include={['Name', 'City', 'Active']}
        defaultPageSize={5}
        // own commands left of the search; the state gives reload(), the records, the filter ...
        toolbar={(table) => (
          <div className='flex gap-2'>
            <Button
              size='small'
              icon={<PlusIcon />}
              onClick={() => {
                const record = customers.entityFactoryMethod()
                record.name = `New customer ${new Date().toLocaleTimeString()}`
                record.active = true
                customers.entityInsertMethod(record).then(() => table.reload())
              }}
            >
              Add
            </Button>
            <Button size='small' variant='subtle' onClick={table.reload}>
              Reload
            </Button>
          </div>
        )}
        rowActions={(record: any) => [
          { label: 'Open', onClick: () => setOpened('opened ' + record.name) },
          {
            label: 'Delete',
            icon: <TrashIcon />,
            danger: true,
            separatorBefore: true,
            onClick: () =>
              customers
                .entityDeleteMethod([record])
                .then(() => setOpened('deleted ' + record.name)),
          },
        ]}
        onRowOpen={(record: any) => setOpened('opened ' + record.name)}
        reloadKey={opened}
      />
      <Value>last action: {opened || '-'}</Value>
    </div>
  )
}
// #endregion DataSourceTableCommands

// #region DataSourceTableStates
export function DataSourceTableStates() {
  const failing: IDataSource = useMemo(
    () =>
      ({
        dataSourceUid: 'failing',
        entitySchema: demoSchema.entities[0],
        getRecords: () =>
          Promise.reject(new Error('503 Service Unavailable - the repository did not answer')),
        getEntityRefs: () => Promise.reject(new Error('503')),
      }) as any,
    [],
  )
  const loading: IDataSource = useMemo(
    () =>
      ({
        dataSourceUid: 'loading',
        entitySchema: demoSchema.entities[0],
        getRecords: () => new Promise(() => undefined),
        getEntityRefs: () => new Promise(() => undefined),
      }) as any,
    [],
  )
  const empty: IDataSource = useMemo(
    () =>
      ({
        dataSourceUid: 'empty',
        entitySchema: demoSchema.entities[0],
        getRecords: () => Promise.resolve({ page: [], total: 0 }),
        getEntityRefs: () => Promise.resolve({ page: [], total: 0 }),
      }) as any,
    [],
  )
  return (
    <div className='flex flex-col gap-6'>
      <DataSourceTable
        aria-label='Loading'
        dataSource={loading}
        showSearch={false}
        defaultPageSize={3}
      />
      <DataSourceTable aria-label='Empty' dataSource={empty} showSearch={false} />
      <DataSourceTable aria-label='Error' dataSource={failing} showSearch={false} />
      <DataSourceTable aria-label='No data source' dataSource={null} showSearch={false} />
    </div>
  )
}
// #endregion DataSourceTableStates

// #region DataSourceTableDensity
export function DataSourceTableDensity() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Customer')}
      dataSourceManager={dataStore}
      include={['Name', 'City', 'Revenue', 'CustomerSince']}
      defaultPageSize={5}
      density='compact'
      striped
      storageKey='docs.binding.density'
    />
  )
}
// #endregion DataSourceTableDensity

// #region UseDataSourceTableHook
export function UseDataSourceTableHook() {
  const dataStore = useDemoDatabase()
  const customers = dataStore.tryGetDataSource('Customer')
  // the hook alone: own toolbar, own filter chips, a plain DataTable
  const table = useDataSourceTable(customers, {
    dataSourceManager: dataStore,
    include: ['Name', 'Segment', 'CountryId', 'Revenue'],
    defaultPageSize: 5,
  })
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex flex-wrap items-center gap-2'>
        {[1, 2, 3, 4].map((segment) => {
          const active: boolean =
            table.filters.Segment?.kind == 'choice' &&
            table.filters.Segment.values.includes(segment)
          return (
            <Button
              key={segment}
              size='small'
              variant={active ? 'primary' : 'secondary'}
              onClick={() =>
                table.setFilter('Segment', active ? null : { kind: 'choice', values: [segment] })
              }
            >
              {demoSchema.knownValueRanges[0].knownValues[segment - 1].label}
            </Button>
          )
        })}
        <span className='ml-auto text-sm text-fg-muted'>{table.total} customers</span>
      </div>
      <DataTable aria-label='Customers' {...table.tableProps} />
      <Value>expression sent to the data source: {JSON.stringify(table.expression ?? null)}</Value>
    </div>
  )
}
// #endregion UseDataSourceTableHook

// #region ColumnsFromSchemaExample
export function ColumnsFromSchemaExample() {
  const dataStore = useDemoDatabase()
  const customers = dataStore.tryGetDataSource('Customer')
  // the generated columns can also feed a DataTable with own records
  const table = useDataSourceTable(customers, { dataSourceManager: dataStore, clientSide: true })
  return (
    <ul className='m-0 flex flex-col gap-1 p-0 text-sm'>
      {table.columns.map((c) => (
        <li key={c.key} className='flex gap-3'>
          <span className='w-36 font-semibold'>{c.headerText}</span>
          <span className='w-24 text-fg-muted'>{c.type}</span>
          <span className='text-fg-muted'>
            filter: {c.filterKind ?? '-'}
            {c.lookupEntityName ? ` → ${c.lookupEntityName}` : ''}
            {c.defaultHidden ? ' (hidden)' : ''}
          </span>
        </li>
      ))}
    </ul>
  )
}
// #endregion ColumnsFromSchemaExample

// ------------------------------------------------------------------ FilterBuilder

/** the filterable fields of the demo customers (from the schema) */
function useCustomerFields() {
  const dataStore = useDemoDatabase()
  return useMemo(() => {
    const customer = demoSchema.entities.find((e) => e.name == 'Customer')!
    return filterFieldsOf(columnsFromSchema(customer, { schemaRoot: demoSchema }))
  }, [dataStore])
}
const ExpressionView: React.FC<{ expression: LogicalExpression | null; fields: FilterField[] }> = ({
  expression,
  fields,
}) => (
  <div className='flex flex-col gap-1 text-xs text-fg-muted'>
    <div>
      <span className='font-semibold'>Text:</span> {describeExpression(expression, fields) || '-'}
    </div>
    <details>
      <summary className='cursor-pointer'>LogicalExpression</summary>
      <pre className='m-0 max-h-48 overflow-auto rounded-control bg-surface-sunken p-2'>
        {JSON.stringify(expression, null, 2)}
      </pre>
    </details>
  </div>
)

// #region FilterBuilderBasic
export function FilterBuilderBasic() {
  const dataStore = useDemoDatabase()
  // the fields from the schema: kinds, known values, lookups
  const fields: FilterField[] = useCustomerFields()
  const [expression, setExpression] = useState<LogicalExpression | null>(null)
  return (
    <div className='flex w-full flex-col gap-3'>
      <FilterBuilder
        fields={fields}
        onChange={(e) => setExpression(e)}
        // lookup values (Country) are searched in the referenced data source
        loadLookupOptions={(field, text) =>
          lookupOptionsLoader(dataStore, field.lookupEntityName!)(text)
        }
      />
      <ExpressionView expression={expression} fields={fields} />
    </div>
  )
}
// #endregion FilterBuilderBasic

// #region FilterBuilderInitial
export function FilterBuilderInitial() {
  const fields: FilterField[] = useCustomerFields()
  const dataStore = useDemoDatabase()
  // an existing expression is shown as tree: segment Enterprise and (revenue >= 100000 or not active)
  const [expression, setExpression] = useState<LogicalExpression | null>({
    matchAll: true,
    negate: false,
    predicates: [{ fieldName: 'Segment', operator: 'in', valueSerialized: '[3,4]' }],
    subTree: [
      {
        matchAll: false,
        negate: false,
        subTree: [],
        predicates: [
          { fieldName: 'Revenue', operator: '>=', valueSerialized: '100000' },
          { fieldName: 'Active', operator: '==', valueSerialized: 'false' },
        ],
      },
    ],
  })
  return (
    <div className='flex w-full flex-col gap-3'>
      <FilterBuilder
        fields={fields}
        value={expression}
        onChange={(e) => setExpression(e)}
        loadLookupOptions={(field, text) =>
          lookupOptionsLoader(dataStore, field.lookupEntityName!)(text)
        }
      />
      <ExpressionView expression={expression} fields={fields} />
    </div>
  )
}
// #endregion FilterBuilderInitial

// #region FilterBuilderWithTable
export function FilterBuilderWithTable() {
  const dataStore = useDemoDatabase()
  const fields: FilterField[] = useCustomerFields()
  const [draft, setDraft] = useState<LogicalExpression | null>(null)
  const [applied, setApplied] = useState<LogicalExpression | null>(null)
  return (
    <div className='flex w-full flex-col gap-3'>
      <FilterBuilder
        fields={fields}
        onChange={(e) => setDraft(e)}
        loadLookupOptions={(field, text) =>
          lookupOptionsLoader(dataStore, field.lookupEntityName!)(text)
        }
      />
      <div className='flex gap-2'>
        <Button size='small' variant='primary' onClick={() => setApplied(draft)}>
          Apply
        </Button>
        <span className='self-center text-xs text-fg-muted'>
          applied: {describeExpression(applied, fields) || 'nothing'}
        </span>
      </div>
      {/* a FilterBuilder result is a fixed filter of a DataSourceTable */}
      <DataSourceTable
        aria-label='Filtered customers'
        dataSource={dataStore.tryGetDataSource('Customer')}
        dataSourceManager={dataStore}
        filter={applied}
        include={['Name', 'City', 'CountryId', 'Segment', 'Revenue', 'Active']}
        defaultPageSize={5}
        showSearch={false}
      />
    </div>
  )
}
// #endregion FilterBuilderWithTable

// #region FilterBuilderFlat
export function FilterBuilderFlat() {
  const fields: FilterField[] = useCustomerFields()
  // maxDepth 1: one level of conditions (all / any), no sub groups; no "not"
  return <FilterBuilder fields={fields} maxDepth={1} allowNegation={false} />
}
// #endregion FilterBuilderFlat

// #region FilterBuilderOwnFields
export function FilterBuilderOwnFields() {
  // fields without schema: any IDataSource (or an own query) can be described like this
  const fields: FilterField[] = [
    { name: 'Subject', label: 'Subject', kind: 'text', required: true },
    {
      name: 'Priority',
      label: 'Priority',
      kind: 'choice',
      choices: [
        { value: 1, label: 'Low' },
        { value: 2, label: 'Normal' },
        { value: 3, label: 'High' },
      ],
    },
    { name: 'Due', label: 'Due', kind: 'date' },
    {
      name: 'Done',
      label: 'Done',
      kind: 'boolean',
      required: true,
      choices: [
        { value: true, label: 'Yes' },
        { value: false, label: 'No' },
      ],
    },
    { name: 'Effort', label: 'Effort (h)', kind: 'number' },
  ]
  const [expression, setExpression] = useState<LogicalExpression | null>(null)
  return (
    <div className='flex w-full flex-col gap-3'>
      <FilterBuilder fields={fields} onChange={(e) => setExpression(e)} />
      <ExpressionView expression={expression} fields={fields} />
    </div>
  )
}
// #endregion FilterBuilderOwnFields

// #region FilterBuilderSizes
export function FilterBuilderSizes() {
  const fields: FilterField[] = useCustomerFields()
  const value: LogicalExpression = {
    matchAll: true,
    negate: false,
    subTree: [],
    predicates: [{ fieldName: 'City', operator: '|*', valueSerialized: '"B"' }],
  }
  return (
    <div className='flex w-full flex-col gap-4'>
      <FilterBuilder aria-label='Medium' fields={fields} size='medium' defaultValue={value} />
      <FilterBuilder aria-label='Disabled' fields={fields} disabled defaultValue={value} />
    </div>
  )
}
// #endregion FilterBuilderSizes

// #region SavedFiltersExample
export function SavedFiltersExample() {
  const fields: FilterField[] = useCustomerFields()
  const [expression, setExpression] = useState<LogicalExpression | null>(null)
  const [loaded, setLoaded] = useState<{
    expression: LogicalExpression | null
    name: string
  } | null>(null)
  return (
    <div className='flex w-full flex-col gap-3'>
      <div className='flex items-center gap-2'>
        {/* per entity in the browser storage ('QueryLib_<entity>' - the format of the former QueryLibrary) */}
        <SavedFilters
          entityName='DocsCustomer'
          current={expression}
          onApply={(parts, name) => {
            // a saved filter may have several parts (one chip each in a DataSourceTable)
            const e: LogicalExpression | null = combineExpressions(parts) ?? null
            setLoaded({ expression: e, name })
            setExpression(e)
          }}
        />
        <span className='text-xs text-fg-muted'>
          {loaded ? `applied: ${loaded.name}` : 'save the filter below, then apply it'}
        </span>
      </div>
      <FilterBuilder
        key={loaded?.name ?? ''}
        fields={fields}
        value={expression}
        onChange={(e) => setExpression(e)}
      />
    </div>
  )
}
// #endregion SavedFiltersExample

// #region DataSourceTableAdvancedFilter
export function DataSourceTableAdvancedFilter() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Customer')}
      dataSourceManager={dataStore}
      include={['Name', 'City', 'CountryId', 'Segment', 'Revenue', 'Active']}
      defaultPageSize={5}
      // "Filter": adds a filter built in a FilterBuilder (AND / OR groups); one chip per filter,
      // click a chip to edit it - all filters and the column filters are combined with AND
      advancedFilter
      // the menu of saved filters of the entity (stores all current filters together)
      savedFilters
      defaultAdvancedFilters={[
        {
          matchAll: false,
          negate: false,
          subTree: [],
          predicates: [
            { fieldName: 'CountryId', operator: 'in', valueSerialized: '[2,3]' },
            { fieldName: 'Revenue', operator: '>=', valueSerialized: '200000' },
          ],
        },
        {
          matchAll: true,
          negate: false,
          subTree: [],
          predicates: [{ fieldName: 'Active', operator: '==', valueSerialized: 'true' }],
        },
      ]}
    />
  )
}
// #endregion DataSourceTableAdvancedFilter

// #region DataSourceTableTree
export function DataSourceTableTree() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Department')}
      dataSourceManager={dataStore}
      defaultPageSize={20}
      // the records of a page as tree: parents start expanded
      isParent={(child: any, parent: any) => child.ParentId == parent.Id}
    />
  )
}
// #endregion DataSourceTableTree

// #region DataSourceTableTreeSwitch
export function DataSourceTableTreeSwitch() {
  const dataStore = useDemoDatabase()
  const [showTree, setShowTree] = useState(false)
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Department')}
      dataSourceManager={dataStore}
      defaultPageSize={20}
      isParent={(child: any, parent: any) => child.ParentId == parent.Id}
      // false: the flat list (e.g. switched by the user)
      showTree={showTree}
      toolbar={
        <Button size='small' variant='secondary' onClick={() => setShowTree((x) => !x)}>
          {showTree ? 'Show as list' : 'Show as tree'}
        </Button>
      }
    />
  )
}
// #endregion DataSourceTableTreeSwitch

// #region LookupSelectBasic
export function LookupSelectBasic() {
  const dataStore = useDemoDatabase()
  const [countryId, setCountryId] = useState<unknown>(1)
  return (
    <div className='flex w-72 flex-col gap-2'>
      <FormField label='Country'>
        <LookupSelect
          dataSourceManager={dataStore}
          entityName='Country'
          value={countryId}
          onChange={setCountryId}
        />
      </FormField>
      <span className='text-xs text-fg-muted'>value: {JSON.stringify(countryId)}</span>
    </div>
  )
}
// #endregion

// #region LookupSelectMultiple
export function LookupSelectMultiple() {
  const dataStore = useDemoDatabase()
  const [ids, setIds] = useState<unknown[]>([1, 2])
  return (
    <div className='flex w-96 flex-col gap-2'>
      <FormField label='Countries' description='Paste a list of keys or names to select them.'>
        <LookupSelect
          multiple
          copyPaste
          showSelectAll
          dataSource={dataStore.tryGetDataSource('Country')}
          value={ids}
          onChange={setIds}
        />
      </FormField>
      <span className='text-xs text-fg-muted'>value: {JSON.stringify(ids)}</span>
    </div>
  )
}
// #endregion

// #region LookupSelectPaging
export function LookupSelectPaging() {
  const dataStore = useDemoDatabase()
  return (
    <FormField
      label='Customer'
      description='pageSize 5: "Load more" fetches the next entries.'
      className='w-72'
    >
      <LookupSelect dataSourceManager={dataStore} entityName='Customer' pageSize={5} />
    </FormField>
  )
}
// #endregion

// #region LookupSelectFilter
export function LookupSelectFilter() {
  const dataStore = useDemoDatabase()
  return (
    <FormField label='Country in the EU (fixed filter: not CH)' className='w-72'>
      <LookupSelect
        dataSourceManager={dataStore}
        entityName='Country'
        filter={{
          matchAll: true,
          negate: false,
          subTree: [],
          predicates: [
            {
              fieldName: 'IsoCode',
              operator: 'in',
              valueSerialized: '["DE","AT","FR","NL"]',
            },
          ],
        }}
      />
    </FormField>
  )
}
// #endregion

// #region LookupSelectCreateNew
export function LookupSelectCreateNew() {
  const dataStore = useDemoDatabase()
  const [countryId, setCountryId] = useState<unknown>(null)
  return (
    <FormField label='Country' className='w-72'>
      <LookupSelect
        dataSourceManager={dataStore}
        entityName='Country'
        value={countryId}
        onChange={setCountryId}
        createNewLabel='New country ...'
        onCreateNew={async () => {
          // e.g. open a form; here: insert a record and return its key to select it
          const ds = dataStore.tryGetDataSource('Country')!
          const id: number = 900 + Math.floor(Math.random() * 99)
          await ds.entityInsertMethod({ id, name: 'New country ' + id, isoCode: 'NC' } as any)
          return id
        }}
      />
    </FormField>
  )
}
// #endregion

// #region LookupSelectStates
export function LookupSelectStates() {
  const dataStore = useDemoDatabase()
  return (
    <div className='grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3'>
      <FormField label='Disabled'>
        <LookupSelect dataSourceManager={dataStore} entityName='Country' value={1} disabled />
      </FormField>
      <FormField label='Read-only'>
        <LookupSelect dataSourceManager={dataStore} entityName='Country' value={4} readOnly />
      </FormField>
      <FormField label='Required, invalid' required error='Please choose a country'>
        <LookupSelect dataSourceManager={dataStore} entityName='Country' value={null} />
      </FormField>
    </div>
  )
}
// #endregion
