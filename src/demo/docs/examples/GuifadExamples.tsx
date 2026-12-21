import React, { useMemo, useState } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import {
  EntityTable,
  EntityTable1,
  Guifad,
  GuifadBreadcrumbs,
  GuifadMiniDetails,
  GuifadStack,
  GuifadStackEntry,
  GuifadStructureTree,
  GuifadSubItemsList,
  LocalStoreDataSourceManager,
  LookupField,
  RecordUiProvider,
  getParentFilter,
  subEntitiesOf,
} from '../../../index'

// ------------------------------------------------------------------ demo database (browser storage)
// Customer 1:N Order 1:N OrderLine, Customer 1:1 Profile, Country as lookup (N:1, no navigation item)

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
const id = () => f('Id', 'Int32', { required: true, dbGeneratedIdentity: true, setabilityFlags: 0 })
const relation = (
  primary: string,
  foreign: string,
  index: string,
  navigation: string,
  multiple: boolean,
  lookup: boolean = false,
): any => ({
  name: primary + '_' + foreign,
  primaryEntityName: primary,
  foreignEntityName: foreign,
  foreignKeyIndexName: index,
  primaryNavigationName: navigation,
  foreignNavigationName: primary,
  primaryEntityIsOptional: lookup,
  foreignEntityIsMultiple: multiple,
  isLookupRelation: lookup,
  cascadeDelete: !lookup,
})

export const guifadSchema: SchemaRoot = {
  entities: [
    entity('Country', 'Countries', [
      id(),
      f('Name', 'String', { identityLabel: true, required: true }),
    ]),
    entity(
      'Customer',
      'Customers',
      [
        id(),
        f('Name', 'String', { identityLabel: true, required: true, filterable: 2 }),
        f('City', 'String', { filterable: 2 }),
        f('CountryId', 'Int32'),
        f('Active', 'Boolean', { required: true }),
      ],
      [{ name: 'FK_Country', unique: false, memberFieldNames: ['CountryId'] }],
    ),
    entity(
      'Profile',
      'Profiles',
      [
        id(),
        f('CustomerId', 'Int32', { required: true }),
        f('Motto', 'String'),
        f('Newsletter', 'Boolean'),
      ],
      [{ name: 'FK_Customer', unique: true, memberFieldNames: ['CustomerId'] }],
    ),
    entity('SalesRep', 'SalesReps', [
      id(),
      f('Name', 'String', { identityLabel: true, required: true, filterable: 2 }),
      f('Region', 'String', { filterable: 2 }),
    ]),
    entity(
      'Order',
      'Orders',
      [
        id(),
        f('Number', 'String', { identityLabel: true, required: true, filterable: 2 }),
        f('CustomerId', 'Int32', { required: true }),
        f('SalesRepId', 'Int32'),
        f('OrderDate', 'DateTime'),
        f('Total', 'Decimal'),
      ],
      [
        { name: 'FK_Customer', unique: false, memberFieldNames: ['CustomerId'] },
        { name: 'FK_SalesRep', unique: false, memberFieldNames: ['SalesRepId'] },
      ],
    ),
    entity(
      'OrderLine',
      'OrderLines',
      [
        id(),
        f('OrderId', 'Int32', { required: true }),
        f('Article', 'String', { identityLabel: true, required: true }),
        f('Quantity', 'Int32'),
        f('Price', 'Decimal'),
      ],
      [{ name: 'FK_Order', unique: false, memberFieldNames: ['OrderId'] }],
    ),
  ],
  relations: [
    relation('Country', 'Customer', 'FK_Country', 'Customers', true, true),
    relation('SalesRep', 'Order', 'FK_SalesRep', 'Orders', true, true),
    relation('Customer', 'Order', 'FK_Customer', 'Orders', true),
    relation('Customer', 'Profile', 'FK_Customer', 'Profile', false),
    relation('Order', 'OrderLine', 'FK_Order', 'Lines', true),
  ],
} as any

const countries = [
  { id: 1, name: 'Germany' },
  { id: 2, name: 'Austria' },
  { id: 3, name: 'France' },
]
const customerNames: string[] = [
  'Adler GmbH',
  'Berger AG',
  'Corvus KG',
  'Delta SE',
  'Ember & Co.',
  'Falk Group',
]
const cities: string[] = ['Berlin', 'Vienna', 'Paris', 'Munich', 'Graz', 'Lyon']
const articles: string[] = ['Desk', 'Chair', 'Lamp', 'Shelf', 'Monitor', 'Cable']

function seed() {
  const customers = customerNames.map((name, i) => ({
    id: i + 1,
    name,
    city: cities[i],
    countryId: (i % 3) + 1,
    active: i != 4,
  }))
  // customer 6 has no profile (1:0..1)
  const profiles = customers
    .filter((c) => c.id != 6)
    .map((c) => ({
      id: 100 + c.id,
      customerId: c.id,
      motto: 'Motto of ' + c.name,
      newsletter: c.id % 2 == 0,
    }))
  const orders: any[] = []
  const lines: any[] = []
  customers.forEach((c) => {
    // customer 5 has no orders (empty sub-items list)
    const count: number = c.id == 5 ? 0 : 1 + (c.id % 3)
    for (let k = 1; k <= count; k++) {
      const orderId: number = c.id * 10 + k
      let total: number = 0
      for (let l = 1; l <= 1 + ((orderId + l) % 3); l++) {
        const quantity: number = 1 + ((orderId * l) % 4)
        const price: number = 20 + ((orderId * 7 + l * 13) % 180)
        total += quantity * price
        lines.push({
          id: orderId * 10 + l,
          orderId,
          article: articles[(orderId + l) % articles.length],
          quantity,
          price,
        })
      }
      orders.push({
        id: orderId,
        salesRepId: 1 + ((orderId * 7) % 80),
        number: `SO-${2026}-${String(orderId).padStart(4, '0')}`,
        customerId: c.id,
        orderDate: new Date(Date.UTC(2026, (orderId * 5) % 12, 1 + (orderId % 27))).toISOString(),
        total,
      })
    }
  })
  const regions: string[] = ['North', 'South', 'East', 'West']
  const firstNames: string[] = [
    'Anna',
    'Ben',
    'Carla',
    'David',
    'Eva',
    'Felix',
    'Greta',
    'Hugo',
    'Ida',
    'Jonas',
  ]
  const lastNames: string[] = [
    'Adler',
    'Brandt',
    'Conrad',
    'Dietz',
    'Engel',
    'Fuchs',
    'Graf',
    'Hahn',
  ]
  // 80 sales reps: more than the lookup dialog threshold (50) - the lookup gets the [...] search dialog
  const salesReps = Array.from({ length: 80 }, (_, i) => ({
    id: i + 1,
    name: `${firstNames[i % firstNames.length]} ${lastNames[Math.floor(i / firstNames.length) % lastNames.length]}`,
    region: regions[i % regions.length],
  }))
  return { customers, profiles, orders, lines, salesReps }
}

let guifadManager: LocalStoreDataSourceManager | null = null
/** the guifad demo database of the docs: seeded once per page load */
export function useGuifadDatabase(): LocalStoreDataSourceManager {
  return useMemo(() => {
    if (guifadManager) return guifadManager
    guifadManager = new LocalStoreDataSourceManager(guifadSchema, 'docs-guifad-2')
    const data = seed()
    ;(guifadManager.tryGetDataSource('Country') as any).setAllRecords(countries)
    ;(guifadManager.tryGetDataSource('Customer') as any).setAllRecords(data.customers)
    ;(guifadManager.tryGetDataSource('Profile') as any).setAllRecords(data.profiles)
    ;(guifadManager.tryGetDataSource('Order') as any).setAllRecords(data.orders)
    ;(guifadManager.tryGetDataSource('OrderLine') as any).setAllRecords(data.lines)
    ;(guifadManager.tryGetDataSource('SalesRep') as any).setAllRecords(data.salesReps)
    return guifadManager
  }, [])
}

let salesManager: LocalStoreDataSourceManager | null = null
/** the same customers with orders of the last 14 months, for figures that compare periods */
export function useSalesDatabase(): LocalStoreDataSourceManager {
  return useMemo(() => {
    if (salesManager) return salesManager
    salesManager = new LocalStoreDataSourceManager(guifadSchema, 'docs-sales')
    const data = seed()
    const today = new Date()
    const orders = Array.from({ length: 140 }, (_, i) => ({
      id: i + 1,
      number: `SO-${String(i + 1).padStart(4, '0')}`,
      customerId: 1 + ((i * 5) % data.customers.length),
      salesRepId: 1 + ((i * 7) % 6),
      orderDate: new Date(
        Date.UTC(today.getFullYear(), today.getMonth() - 13, 1 + i * 3),
      ).toISOString(),
      total: 200 + ((i * 377) % 1900) + i * 6,
    })).filter((o) => o.orderDate <= today.toISOString())
    ;(salesManager.tryGetDataSource('Country') as any).setAllRecords(countries)
    ;(salesManager.tryGetDataSource('Customer') as any).setAllRecords(data.customers)
    ;(salesManager.tryGetDataSource('Order') as any).setAllRecords(orders)
    ;(salesManager.tryGetDataSource('SalesRep') as any).setAllRecords(data.salesReps)
    return salesManager
  }, [])
}

const Frame: React.FC<{ children: React.ReactNode; height?: number }> = ({
  children,
  height = 520,
}) => (
  <div className='overflow-hidden rounded-panel border border-border' style={{ height }}>
    {children}
  </div>
)

// #region GuifadBasic
export function GuifadBasic() {
  const db = useGuifadDatabase()
  return (
    <Frame>
      <Guifad dataSourceManager={db} rootEntityName='Customer' />
    </Frame>
  )
}
// #endregion

// #region GuifadLayout
export function GuifadLayout() {
  const db = useGuifadDatabase()
  // labels and the columns of the lists come from the layout
  const layoutDescription: any = {
    entityLayouts: [
      {
        entityName: 'Customer',
        displayLabel: 'Client',
        displayLabelPlural: 'Clients',
        tableFields: ['Name', 'City', 'Active'],
      },
      {
        entityName: 'Order',
        displayLabel: 'Sales order',
        displayLabelPlural: 'Sales orders',
        tableFields: ['Number', 'OrderDate', 'Total'],
      },
      {
        entityName: 'OrderLine',
        displayLabel: 'Position',
        displayLabelPlural: 'Positions',
        tableFields: ['Article', 'Quantity'],
      },
      { entityName: 'Profile', displayLabel: 'Client profile' },
    ],
  }
  return (
    <Frame>
      <Guifad
        dataSourceManager={db}
        rootEntityName='Customer'
        layoutDescription={layoutDescription}
      />
    </Frame>
  )
}
// #endregion

// #region GuifadRecord
export function GuifadRecord() {
  const db = useGuifadDatabase()
  // start with the details of a record (e.g. a use case "open customer 2")
  const record = useMemo(
    () => ({ id: 2, name: 'Berger AG', city: 'Vienna', countryId: 2, active: true }),
    [],
  )
  return (
    <Frame>
      <Guifad dataSourceManager={db} rootEntityName='Customer' record={record} />
    </Frame>
  )
}
// #endregion

// #region GuifadLabelsLeft
export function GuifadLabelsLeft() {
  const db = useGuifadDatabase()
  return (
    <Frame>
      <Guifad
        dataSourceManager={db}
        rootEntityName='Order'
        labelPosition='left'
        pageSizes={[5, 10]}
      />
    </Frame>
  )
}
// #endregion

// #region GuifadUnitOfWork
export function GuifadUnitOfWork() {
  const db = useGuifadDatabase()
  // the navigation state survives a remount (e.g. switching workspaces in the shell)
  const [uow] = useState<any>({})
  const [visible, setVisible] = useState(true)
  return (
    <div className='flex flex-col gap-2'>
      <label className='flex items-center gap-2 text-sm'>
        <input type='checkbox' checked={visible} onChange={(e) => setVisible(e.target.checked)} />{' '}
        mounted
      </label>
      <Frame>
        {visible ? (
          <Guifad
            dataSourceManager={db}
            rootEntityName='Customer'
            uow={uow}
            persistUow={() => {}}
          />
        ) : (
          <p className='p-3 text-sm text-fg-muted'>
            Unmounted - mount again: the navigation comes back.
          </p>
        )}
      </Frame>
    </div>
  )
}
// #endregion

// #region BreadcrumbsExample
export function BreadcrumbsExample() {
  const all = [
    { typeLabel: 'Customer', recordLabel: 'Berger AG' },
    { typeLabel: 'Order', recordLabel: 'SO-2026-0021' },
    { typeLabel: 'OrderLine', recordLabel: 'Lamp' },
  ]
  const [depth, setDepth] = useState(3)
  return (
    <div className='flex flex-col gap-3'>
      <GuifadBreadcrumbs levels={all.slice(0, depth)} onAscend={(i) => setDepth(i + 1)} />
      <GuifadBreadcrumbs
        levels={all}
        onAscend={() => {}}
        disabled
        disabledReason='Save or discard the changes first.'
      />
      <GuifadBreadcrumbs
        levels={[{ typeLabel: 'Customer', recordLabel: null }]}
        onAscend={() => {}}
      />
      <button
        type='button'
        className='self-start text-sm text-primary-text underline'
        onClick={() => setDepth(3)}
      >
        Reset
      </button>
    </div>
  )
}
// #endregion

// #region StructureTreeExample
export function StructureTreeExample() {
  const db = useGuifadDatabase()
  const customer = db.tryGetDataSource('Customer')!.entitySchema!
  const subs = subEntitiesOf(guifadSchema, customer)
  const [selected, setSelected] = useState('anchor')
  const [log, setLog] = useState('')
  return (
    <div className='grid gap-4 md:grid-cols-3'>
      <div className='rounded-panel border border-border'>
        <GuifadStructureTree
          typeLabel='Customer'
          anchorLabel='Berger AG'
          subEntities={subs}
          selectedId={selected}
          onSelect={setSelected}
          onDive={(s) => setLog('dive into ' + s.label)}
        />
        <p className='m-0 px-3 py-2 text-xs text-fg-muted'>
          selected: {selected} {log && '· ' + log}
        </p>
      </div>
      <div className='rounded-panel border border-border'>
        <GuifadStructureTree
          typeLabel='Customer'
          anchorLabel='Berger AG'
          subEntities={subs}
          selectedId='anchor'
          onSelect={() => {}}
          onDive={() => {}}
          diveDisabledReason='Save or discard the changes first.'
        />
      </div>
      <div className='rounded-panel border border-border'>
        <GuifadStructureTree
          typeLabel='Customer'
          anchorLabel={null}
          subEntities={subs}
          selectedId='anchor'
          onSelect={() => {}}
          onDive={() => {}}
        />
      </div>
    </div>
  )
}
// #endregion

// #region StackExample
export function StackExample() {
  const entries: GuifadStackEntry[] = customerNames.map((label, i) => ({
    key: String(i + 1),
    label,
    record: { id: i + 1 },
  }))
  const [current, setCurrent] = useState<string | null>('2')
  return (
    <div className='grid gap-4 md:grid-cols-3'>
      <div className='rounded-panel border border-border'>
        <GuifadStack
          entries={entries}
          currentKey={current}
          onSelect={(e) => setCurrent(e.key)}
          typeLabel='Customers'
        />
      </div>
      <div className='rounded-panel border border-border'>
        <GuifadStack
          entries={entries}
          currentKey='2'
          onSelect={() => {}}
          disabledReason='Save or discard the changes first.'
          typeLabel='Customers'
        />
      </div>
      <div className='rounded-panel border border-border'>
        <GuifadStack entries={[]} currentKey={null} onSelect={() => {}} typeLabel='Customers' />
      </div>
    </div>
  )
}
// #endregion

// #region MiniDetailsExample
export function MiniDetailsExample() {
  const db = useGuifadDatabase()
  const record = { id: 3, name: 'Corvus KG', city: 'Paris', countryId: 3, active: true }
  return (
    <div className='grid gap-4 md:grid-cols-3'>
      <div className='rounded-panel border border-border'>
        <GuifadMiniDetails
          dataSource={db.tryGetDataSource('Customer')!}
          dataSourceManager={db}
          schemaRoot={guifadSchema}
          record={record}
        />
      </div>
      <div className='rounded-panel border border-border'>
        <GuifadMiniDetails
          dataSource={db.tryGetDataSource('Customer')!}
          dataSourceManager={db}
          schemaRoot={guifadSchema}
          record={record}
          layout={{ entityName: 'Customer', tableFields: ['Name', 'City'] } as any}
        />
      </div>
      <div className='rounded-panel border border-border'>
        <GuifadMiniDetails
          dataSource={db.tryGetDataSource('Customer')!}
          record={null}
          emptyText='No customer selected.'
        />
      </div>
    </div>
  )
}
// #endregion

// #region SubItemsListExample
export function SubItemsListExample() {
  const db = useGuifadDatabase()
  const customer = db.tryGetDataSource('Customer')!.entitySchema!
  const orders = db.tryGetDataSource('Order')!
  const [customerId, setCustomerId] = useState(1)
  const [log, setLog] = useState('')
  const filter = getParentFilter(guifadSchema, customer, orders.entitySchema!, { id: customerId })
  return (
    <div className='flex flex-col gap-2'>
      <label className='flex items-center gap-2 text-sm'>
        Orders of customer
        <select value={customerId} onChange={(e) => setCustomerId(Number(e.target.value))}>
          {customerNames.map((n, i) => (
            <option key={n} value={i + 1}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className='max-w-md rounded-panel border border-border'>
        <GuifadSubItemsList
          key={customerId}
          aria-label='Orders'
          dataSource={orders}
          dataSourceManager={db}
          schemaRoot={guifadSchema}
          filter={filter}
          onDive={(r) => setLog('dive into ' + r.number)}
        />
      </div>
      <p className='m-0 text-xs text-fg-muted'>{log || 'Double click a row to dive.'}</p>
    </div>
  )
}
// #endregion

// #region SearchListRules
export function SearchListRules() {
  const db = useGuifadDatabase()
  const customer = db.tryGetDataSource('Customer')!
  const order = db.tryGetDataSource('Order')!
  const profile = db.tryGetDataSource('Profile')!
  // children of customer 5 (no orders) and the profile of customer 1 (1:1)
  const noOrders = { id: 5 }
  const withProfile = { id: 1 }
  return (
    <div className='grid gap-4 lg:grid-cols-3'>
      <div className='h-72 rounded-panel border border-border'>
        <EntityTable
          dataSource={order}
          entitySchema={order.entitySchema!}
          dataSourceManagerForNavigations={db}
          parentSchema={customer.entitySchema}
          parent={noOrders}
          enableQueryEditor={false}
        />
      </div>
      <div className='h-72 rounded-panel border border-border'>
        <EntityTable
          dataSource={profile}
          entitySchema={profile.entitySchema!}
          dataSourceManagerForNavigations={db}
          parentSchema={customer.entitySchema}
          parent={withProfile}
          maxRecords={1}
          enableQueryEditor={false}
        />
      </div>
      <div className='h-72 rounded-panel border border-border'>
        <EntityTable1
          dataSource={customer}
          dataSourcesForm={[customer, db.tryGetDataSource('Country')!]}
          enableQueryEditor={false}
          enableSearch={false}
        />
      </div>
    </div>
  )
}
// #endregion

// #region GuifadEmbedded
export function GuifadEmbedded() {
  const db = useGuifadDatabase()
  // the profile (1:0..1, a leaf entity) is embedded in the customer details instead of a 🗎 node
  const layoutDescription: any = {
    entityLayouts: [{ entityName: 'Customer', embeddedRelations: ['Profile'] }],
  }
  const record = useMemo(
    () => ({ id: 6, name: 'Falk Group', city: 'Lyon', countryId: 3, active: true }),
    [],
  )
  return (
    <Frame height={600}>
      <Guifad
        dataSourceManager={db}
        rootEntityName='Customer'
        layoutDescription={layoutDescription}
        record={record}
      />
    </Frame>
  )
}
// #endregion

// #region GuifadReferrers
export function GuifadReferrers() {
  const db = useGuifadDatabase()
  // Country is a lookup entity: its tree shows the referring customers (italic, dashed folder)
  return (
    <Frame>
      <Guifad dataSourceManager={db} rootEntityName='Country' />
    </Frame>
  )
}
// #endregion

// #region GuifadEnterRecord
export function GuifadEnterRecord() {
  const db = useGuifadDatabase()
  const [log, setLog] = useState<string[]>([])
  // a host (e.g. the shell) opens records as new use cases - here: a guifad started with a record, like the
  // use case the shell opens. Its lookups get open links, the sales rep lookup (80 entries) the [...] dialog.
  const [order, setOrder] = useState<any>(null)
  React.useEffect(() => {
    db.tryGetDataSource('Order')!
      .getRecord(21 as any)
      .then(setOrder)
  }, [db])
  const enterRecord = (record: any, schema: any) =>
    setLog((l) =>
      [`open ${schema.name} ${record.name ?? record.number ?? record.id}`, ...l].slice(0, 5),
    )
  return (
    <div className='flex flex-col gap-2'>
      <Frame height={600}>
        {order && (
          <Guifad
            dataSourceManager={db}
            rootEntityName='Order'
            record={order}
            enterRecord={enterRecord}
          />
        )}
      </Frame>
      <p className='m-0 text-xs text-fg-muted'>
        {log.length ? log.join(' · ') : 'Open the customer or the sales rep of the order.'}
      </p>
    </div>
  )
}
// #endregion

// #region LookupFieldFew
export function LookupFieldFew() {
  const db = useGuifadDatabase()
  const [value, setValue] = useState<unknown>(2)
  return (
    <div className='max-w-sm'>
      <LookupField
        dataSourceManager={db}
        entityName='Country'
        value={value}
        onChange={setValue}
        aria-label='Country'
      />
    </div>
  )
}
// #endregion

// #region LookupFieldMany
export function LookupFieldMany() {
  const db = useGuifadDatabase()
  const [value, setValue] = useState<unknown>(null)
  return (
    <div className='flex max-w-sm flex-col gap-1'>
      <LookupField
        dataSourceManager={db}
        entityName='SalesRep'
        entityLabel='Sales rep'
        value={value}
        onChange={setValue}
        aria-label='Sales rep'
      />
      <span className='text-xs text-fg-muted'>key: {String(value)}</span>
    </div>
  )
}
// #endregion

// #region LookupFieldThreshold
export function LookupFieldThreshold() {
  const db = useGuifadDatabase()
  const [value, setValue] = useState<unknown>(1)
  return (
    <div className='max-w-sm'>
      <LookupField
        dataSourceManager={db}
        entityName='Country'
        value={value}
        onChange={setValue}
        dialogThreshold={2}
        aria-label='Country'
      />
    </div>
  )
}
// #endregion

// #region LookupFieldLink
export function LookupFieldLink() {
  const db = useGuifadDatabase()
  const [value, setValue] = useState<unknown>(3)
  const [opened, setOpened] = useState('')
  return (
    <RecordUiProvider
      openRecord={(entity, key) => setOpened(`${entity} ${key}`)}
      canOpenRecord={(entity) => entity == 'Country'}
    >
      <div className='grid max-w-2xl gap-3 sm:grid-cols-2'>
        <LookupField
          dataSourceManager={db}
          entityName='Country'
          value={value}
          onChange={setValue}
          aria-label='Country'
        />
        <LookupField
          dataSourceManager={db}
          entityName='Country'
          value={value}
          onChange={() => {}}
          readOnly
          aria-label='Country (read only)'
        />
        <span className='text-xs text-fg-muted'>
          {opened ? 'opened: ' + opened : 'Click the open link.'}
        </span>
      </div>
    </RecordUiProvider>
  )
}
// #endregion
