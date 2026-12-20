import React, { useEffect, useMemo, useState } from 'react'
import {
  Button,
  DataTable,
  DataTableColumn,
  DataTablePaging,
  DataTableRowId,
  DataTableSort,
  SearchInput,
  Switch,
  TextInput,
  Toolbar,
  childrenFromFlatList,
  rootsOfFlatList,
  sortDataTableRecords,
} from '../../../index'
import { DownloadIcon, PlusIcon, TrashIcon } from './icons'

const Value: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className='text-xs text-fg-muted'>{children}</div>
)

// ------------------------------------------------------------------ sample data

interface Contract {
  id: number
  number: string
  customer: string
  city: string
  product: string
  amount: number
  rate: number
  signedAt: string
  active: boolean
  uid: string
  notes: string
}

const customers = [
  'Anna Becker',
  'Ben Schulz',
  'Carla Wolf',
  'David Krüger',
  'Eva Lang',
  'Felix Roth',
  'Greta Vogel',
]
const cities = ['Berlin', 'Hamburg', 'München', 'Köln', 'Leipzig']
const products = ['Household', 'Liability', 'Car', 'Legal protection', 'Travel']

/** 64 deterministic contracts */
export const contracts: Contract[] = Array.from({ length: 64 }, (_, i) => ({
  id: i + 1,
  number: `C-2026-${String(1001 + i)}`,
  customer: customers[(i * 3) % customers.length],
  city: cities[(i * 7) % cities.length],
  product: products[(i * 5) % products.length],
  amount: Math.round((120 + ((i * 7919) % 2400) + (i % 3) * 0.45) * 100) / 100,
  rate: ((i * 37) % 90) / 1000,
  signedAt: new Date(
    2025,
    (i * 5) % 12,
    1 + ((i * 11) % 27),
    8 + (i % 9),
    (i * 13) % 60,
  ).toISOString(),
  active: i % 4 != 0,
  uid: `3f2a${(1000 + i).toString(16)}-9c1e-4b7d-8a20-${(0x1f00a0 + i * 77).toString(16).padStart(12, '0')}`,
  notes:
    i % 3 == 0
      ? 'Customer asked for a call back about the renewal and a possible discount for a second contract.'
      : 'No notes.',
}))

const baseColumns: DataTableColumn<Contract>[] = [
  { key: 'number', header: 'No.', width: 140 },
  { key: 'customer', header: 'Customer' },
  { key: 'city', header: 'City' },
  { key: 'amount', header: 'Amount', type: 'currency', width: 120 },
  { key: 'signedAt', header: 'Signed', type: 'date', width: 130 },
  { key: 'active', header: 'Active', type: 'boolean', width: 80 },
]

// ================================================================== basics

// #region DataTableBasic
export const DataTableBasic = () => (
  <DataTable aria-label='Contracts' records={contracts} columns={baseColumns} defaultPageSize={5} />
)
// #endregion

// #region DataTableColumnTypes
export const DataTableColumnTypes = () => (
  <DataTable
    aria-label='Column types'
    records={contracts.slice(0, 4)}
    pagination={false}
    columns={[
      { key: 'customer', header: 'text' },
      { key: 'id', header: 'integer', type: 'integer', width: 90 },
      { key: 'amount', header: 'decimal', type: 'decimal', width: 110 },
      { key: 'price', field: 'amount', header: 'currency', type: 'currency', width: 120 },
      {
        key: 'usd',
        field: 'amount',
        header: 'currency USD',
        type: 'currency',
        currency: 'USD',
        width: 130,
      },
      { key: 'rate', header: 'percent', type: 'percent', width: 90 },
      { key: 'signedAt', header: 'date', type: 'date', width: 130 },
      { key: 'signedAtTime', field: 'signedAt', header: 'datetime', type: 'datetime', width: 180 },
      { key: 'time', field: 'signedAt', header: 'time', type: 'time', width: 90 },
      { key: 'active', header: 'boolean', type: 'boolean', width: 90 },
      { key: 'uid', header: 'guid', type: 'guid', width: 200 },
    ]}
  />
)
// #endregion

// #region DataTableFormatOptions
export const DataTableFormatOptions = () => (
  <DataTable
    aria-label='Format options'
    records={contracts.slice(0, 3)}
    pagination={false}
    locale='de-DE'
    columns={[
      { key: 'number', header: 'No.' },
      { key: 'amount', header: 'Amount (de-DE)', type: 'currency' },
      {
        key: 'compact',
        field: 'amount',
        header: 'Compact',
        type: 'number',
        formatOptions: { notation: 'compact' },
      },
      {
        key: 'signedAt',
        header: 'Month',
        type: 'date',
        formatOptions: { month: 'long', year: 'numeric' },
      },
      { key: 'city', header: 'City (centered)', align: 'center' },
    ]}
  />
)
// #endregion

// #region DataTableCustomCells
const productColors: { [p: string]: string } = {
  Household: 'bg-info-subtle text-info',
  Liability: 'bg-success-subtle text-success',
  Car: 'bg-warning-subtle text-warning',
  'Legal protection': 'bg-primary-subtle text-primary-text',
  Travel: 'bg-danger-subtle text-danger',
}
export const DataTableCustomCells = () => (
  <DataTable
    aria-label='Custom cells'
    records={contracts.slice(0, 5)}
    pagination={false}
    columns={[
      {
        key: 'customer',
        header: 'Customer',
        render: (name: string) => (
          <span className='flex items-center gap-2'>
            <span className='inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-[10px] font-semibold text-primary-text'>
              {name
                .split(' ')
                .map((p) => p[0])
                .join('')}
            </span>
            <span className='truncate'>{name}</span>
          </span>
        ),
      },
      {
        key: 'product',
        header: 'Product',
        render: (p: string) => (
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${productColors[p]}`}>
            {p}
          </span>
        ),
      },
      {
        key: 'amount',
        header: 'Amount',
        type: 'currency',
        render: (value: number, _record, ctx) => (
          <span className={value > 1500 ? 'font-semibold text-danger' : undefined}>
            {ctx.formatted}
          </span>
        ),
      },
      {
        key: 'number',
        header: 'Link',
        render: (n: string) => (
          <a
            className='text-primary-text underline'
            href={`#contract-${n}`}
            onClick={(e) => e.preventDefault()}
          >
            {n}
          </a>
        ),
      },
    ]}
  />
)
// #endregion

// ================================================================== sorting

// #region DataTableSorting
export const DataTableSorting = () => {
  const [sorting, setSorting] = useState<DataTableSort[]>([{ key: 'amount', descending: true }])
  return (
    <div className='flex w-full flex-col gap-2'>
      <DataTable
        aria-label='Sorted contracts'
        records={contracts}
        columns={baseColumns}
        defaultPageSize={5}
        sorting={sorting}
        onSortingChange={setSorting}
      />
      <Value>sorting: {JSON.stringify(sorting)} - Shift+click adds a column</Value>
    </div>
  )
}
// #endregion

// #region DataTableSortingOptions
export const DataTableSortingOptions = () => (
  <div className='flex w-full flex-col gap-4'>
    <DataTable
      aria-label='Only some columns sortable'
      records={contracts.slice(0, 4)}
      pagination={false}
      columns={baseColumns.map((c) =>
        c.key == 'customer' || c.key == 'amount' ? c : { ...c, sortable: false },
      )}
    />
    <DataTable
      aria-label='Sorting with one column only'
      records={contracts.slice(0, 4)}
      pagination={false}
      multiSort={false}
      columns={[
        ...baseColumns.slice(0, 3),
        {
          key: 'byLength',
          header: 'Own order (name length)',
          value: (c) => c.customer,
          compare: (a, b) => a.customer.length - b.customer.length,
        },
      ]}
    />
    <DataTable
      aria-label='Not sortable'
      records={contracts.slice(0, 3)}
      pagination={false}
      sortable={false}
      columns={baseColumns}
    />
  </div>
)
// #endregion

// ================================================================== paging

// #region DataTablePagingOptions
export const DataTablePagingOptions = () => (
  <div className='flex w-full flex-col gap-4'>
    <DataTable
      aria-label='Page size 10, own options'
      records={contracts}
      columns={baseColumns}
      defaultPageSize={10}
      pageSizeOptions={[10, 25, 64]}
    />
    <DataTable
      aria-label='All records, scrolling'
      records={contracts}
      columns={baseColumns}
      pagination={false}
      maxHeight={240}
    />
  </div>
)
// #endregion

// #region DataTableServer
/** simulates a backend: sorts and pages on the "server" with a delay */
function useFakeServer(sorting: DataTableSort[], paging: DataTablePaging) {
  const [result, setResult] = useState<{ page: Contract[]; total: number } | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => {
      const sorted = sortDataTableRecords(contracts, sorting, baseColumns)
      const start = (paging.page - 1) * paging.pageSize
      setResult({ page: sorted.slice(start, start + paging.pageSize), total: contracts.length })
      setLoading(false)
    }, 600)
    return () => clearTimeout(timer)
  }, [JSON.stringify(sorting), paging.page, paging.pageSize])
  return { result, loading }
}

export const DataTableServer = () => {
  const [sorting, setSorting] = useState<DataTableSort[]>([])
  const [paging, setPaging] = useState<DataTablePaging>({ page: 1, pageSize: 10 })
  const { result, loading } = useFakeServer(sorting, paging)
  return (
    <DataTable
      aria-label='Server paging'
      records={result?.page ?? []}
      total={result?.total}
      loading={loading}
      columns={baseColumns}
      manualSorting
      sorting={sorting}
      onSortingChange={setSorting}
      paging={paging}
      onPagingChange={setPaging}
    />
  )
}
// #endregion

// ================================================================== selection and rows

// #region DataTableSingleSelection
export const DataTableSingleSelection = () => {
  const [selected, setSelected] = useState<DataTableRowId[]>([3])
  return (
    <div className='flex w-full flex-col gap-2'>
      <DataTable
        aria-label='Single selection'
        records={contracts.slice(0, 6)}
        columns={baseColumns}
        pagination={false}
        selectionMode='single'
        selectedIds={selected}
        onSelectionChange={(ids) => setSelected(ids)}
      />
      <Value>selected: {JSON.stringify(selected)}</Value>
    </div>
  )
}
// #endregion

// #region DataTableMultiSelection
export const DataTableMultiSelection = () => {
  const [selected, setSelected] = useState<Contract[]>([])
  return (
    <div className='flex w-full flex-col gap-2'>
      <DataTable
        aria-label='Multiple selection'
        records={contracts}
        columns={baseColumns}
        defaultPageSize={5}
        selectionMode='multiple'
        onSelectionChange={(_ids, records) => setSelected(records)}
      />
      <Value>
        {selected.length} selected (also across pages): {selected.map((c) => c.number).join(', ')}
      </Value>
    </div>
  )
}
// #endregion

// #region DataTableActiveRow
export const DataTableActiveRow = () => {
  const [active, setActive] = useState<Contract>(contracts[1])
  const [opened, setOpened] = useState('')
  return (
    <div className='flex w-full flex-col gap-2'>
      <DataTable
        aria-label='Current record'
        records={contracts.slice(0, 6)}
        columns={baseColumns}
        pagination={false}
        activeId={active.id}
        onRowClick={(c) => setActive(c)}
        onRowOpen={(c) => setOpened(c.number)}
      />
      <Value>
        current: {active.number} - opened (double click / Enter): {opened}
      </Value>
    </div>
  )
}
// #endregion

// #region DataTableRowSelection
export const DataTableRowSelection = () => {
  const [ids, setIds] = useState<(string | number)[]>([contracts[1].id])
  const current = ids.length == 1 ? contracts.find((c) => c.id === ids[0]) : undefined
  return (
    <div className='flex w-full flex-col gap-2'>
      <DataTable
        aria-label='Row selection'
        records={contracts.slice(0, 8)}
        columns={baseColumns}
        pagination={false}
        selectionMode='multiple'
        selectionStyle='row'
        selectedIds={ids}
        onSelectionChange={(next) => setIds(next)}
        activeId={current?.id ?? null}
        activeStyle='strong'
      />
      <Value>
        {current ? `current: ${current.number}` : `${ids.length} selected, no current record`}
      </Value>
    </div>
  )
}
// #endregion

// #region DataTableActiveStrong
export const DataTableActiveStrong = () => {
  const [active, setActive] = useState<Contract>(contracts[2])
  return (
    <DataTable
      aria-label='Strong current row'
      records={contracts.slice(0, 5)}
      columns={baseColumns}
      pagination={false}
      activeId={active.id}
      activeStyle='strong'
      onRowClick={(c) => setActive(c)}
    />
  )
}
// #endregion

// #region DataTableRowActions
export const DataTableRowActions = () => {
  const [log, setLog] = useState('')
  return (
    <div className='flex w-full flex-col gap-2'>
      <DataTable
        aria-label='Row actions'
        records={contracts.slice(0, 5)}
        columns={baseColumns}
        pagination={false}
        rowActions={(c) => [
          { label: 'Open', onClick: () => setLog('open ' + c.number) },
          { label: 'Duplicate', onClick: () => setLog('duplicate ' + c.number) },
          {
            label: 'Terminate',
            disabled: !c.active,
            onClick: () => setLog('terminate ' + c.number),
          },
          {
            label: 'Delete',
            danger: true,
            separatorBefore: true,
            onClick: () => setLog('delete ' + c.number),
          },
        ]}
      />
      <Value>last action: {log}</Value>
    </div>
  )
}
// #endregion

// #region DataTableExpandable
export const DataTableExpandable = () => (
  <DataTable
    aria-label='Expandable rows'
    records={contracts.slice(0, 6)}
    columns={baseColumns}
    pagination={false}
    isExpandable={(c) => c.notes != 'No notes.'}
    renderExpanded={(c) => (
      <div className='flex flex-col gap-1 text-sm'>
        <span className='font-semibold'>Notes on {c.number}</span>
        <span className='text-fg-muted'>{c.notes}</span>
      </div>
    )}
  />
)
// #endregion

// #region DataTableTree
interface Account {
  id: string
  parentId?: string
  name: string
  balance: number
}
const accounts: Account[] = [
  { id: '1', name: 'Assets', balance: 182500 },
  { id: '10', parentId: '1', name: 'Fixed assets', balance: 120000 },
  { id: '100', parentId: '10', name: 'Buildings', balance: 95000 },
  { id: '101', parentId: '10', name: 'Machines', balance: 25000 },
  { id: '11', parentId: '1', name: 'Current assets', balance: 62500 },
  { id: '110', parentId: '11', name: 'Bank', balance: 48000 },
  { id: '111', parentId: '11', name: 'Cash', balance: 14500 },
  { id: '2', name: 'Liabilities', balance: 90000 },
  { id: '20', parentId: '2', name: 'Loans', balance: 90000 },
]
export const DataTableTree = () => (
  <DataTable
    aria-label='Chart of accounts'
    records={rootsOfFlatList(
      accounts,
      (a) => a.id,
      (a) => a.parentId,
    )}
    getChildren={childrenFromFlatList(
      accounts,
      (a) => a.id,
      (a) => a.parentId,
    )}
    defaultExpandedIds={['1']}
    pagination={false}
    columns={[
      { key: 'id', header: 'Account', width: 160 },
      { key: 'name', header: 'Name' },
      { key: 'balance', header: 'Balance', type: 'currency', width: 140 },
    ]}
  />
)
// #endregion

// ================================================================== look

// #region DataTableDensity
export const DataTableDensity = () => (
  <div className='flex w-full flex-col gap-4'>
    {(['compact', 'normal', 'comfortable'] as const).map((density) => (
      <div key={density} className='flex flex-col gap-1'>
        <Value>density='{density}'</Value>
        <DataTable
          aria-label={density}
          density={density}
          records={contracts.slice(0, 3)}
          columns={baseColumns}
          pagination={false}
        />
      </div>
    ))}
  </div>
)
// #endregion

// #region DataTableStyles
export const DataTableStyles = () => (
  <div className='flex w-full flex-col gap-4'>
    <Value>striped</Value>
    <DataTable
      aria-label='Striped'
      striped
      records={contracts.slice(0, 4)}
      columns={baseColumns}
      pagination={false}
    />
    <Value>gridLines</Value>
    <DataTable
      aria-label='Grid lines'
      gridLines
      records={contracts.slice(0, 4)}
      columns={baseColumns}
      pagination={false}
    />
    <Value>bordered=false (e.g. inside a Card)</Value>
    <DataTable
      aria-label='No frame'
      bordered={false}
      records={contracts.slice(0, 4)}
      columns={baseColumns}
      pagination={false}
    />
  </div>
)
// #endregion

// #region DataTablePinned
export const DataTablePinned = () => (
  <DataTable
    aria-label='Pinned columns'
    records={contracts}
    pagination={false}
    maxHeight={260}
    columns={[
      { key: 'number', header: 'No.', width: 130, pinned: true },
      { key: 'customer', header: 'Customer', width: 160, pinned: true },
      { key: 'city', header: 'City', width: 160 },
      { key: 'product', header: 'Product', width: 180 },
      { key: 'amount', header: 'Amount', type: 'currency', width: 160 },
      { key: 'rate', header: 'Rate', type: 'percent', width: 120 },
      { key: 'signedAt', header: 'Signed', type: 'datetime', width: 200 },
      { key: 'uid', header: 'Id', type: 'guid', width: 320 },
    ]}
  />
)
// #endregion

// #region DataTableWrap
export const DataTableWrap = () => (
  <div className='flex w-full flex-col gap-4'>
    <Value>default: cut off with … (full text as tooltip)</Value>
    <DataTable
      aria-label='Cut off'
      records={contracts.slice(0, 3)}
      pagination={false}
      columns={[
        { key: 'number', header: 'No.', width: 130 },
        { key: 'notes', header: 'Notes' },
      ]}
    />
    <Value>wrap on one column (or wrap on the table)</Value>
    <DataTable
      aria-label='Wrapped'
      records={contracts.slice(0, 3)}
      pagination={false}
      columns={[
        { key: 'number', header: 'No.', width: 130 },
        { key: 'notes', header: 'Notes', wrap: true },
      ]}
    />
  </div>
)
// #endregion

// ================================================================== columns

// #region DataTableColumnSettings
export const DataTableColumnSettings = () => (
  <div className='flex w-full flex-col gap-2'>
    <DataTable
      aria-label='Column settings'
      records={contracts}
      defaultPageSize={5}
      columnChooser
      storageKey='docs.dataTable.columns'
      columns={[
        ...baseColumns,
        { key: 'product', header: 'Product', defaultHidden: true },
        { key: 'uid', header: 'Id', type: 'guid', defaultHidden: true, hideable: true },
        {
          key: 'id',
          header: 'Internal no.',
          type: 'integer',
          hideable: false,
          width: 110,
          resizable: false,
        },
      ]}
    />
    <Value>
      Drag the header edges (double click resets), drag headers to reorder, choose columns with the
      button. All of it is remembered (storageKey) - reload the page.
    </Value>
  </div>
)
// #endregion

// #region DataTableColumnFilter
export const DataTableColumnFilter = () => {
  const [city, setCity] = useState('')
  const [onlyActive, setOnlyActive] = useState(false)
  const records = useMemo(
    () =>
      contracts.filter(
        (c) =>
          (!city || c.city.toLowerCase().includes(city.toLowerCase())) && (!onlyActive || c.active),
      ),
    [city, onlyActive],
  )
  return (
    <DataTable
      aria-label='Column filters'
      records={records}
      defaultPageSize={5}
      emptyTitle='No contract matches the filter'
      columns={baseColumns.map((c) =>
        c.key == 'city'
          ? {
              ...c,
              filter: {
                active: !!city,
                render: (close) => (
                  <div className='flex w-56 flex-col gap-2'>
                    <TextInput
                      aria-label='City contains'
                      placeholder='City contains …'
                      value={city}
                      onChange={(v) => setCity(v)}
                      autoFocus
                      onKeyDown={(e) => e.key == 'Enter' && close()}
                    />
                    <Button size='small' variant='subtle' onClick={() => (setCity(''), close())}>
                      Clear
                    </Button>
                  </div>
                ),
              },
            }
          : c.key == 'active'
            ? {
                ...c,
                filter: {
                  active: onlyActive,
                  render: () => (
                    <Switch label='Only active' checked={onlyActive} onChange={setOnlyActive} />
                  ),
                },
              }
            : c,
      )}
    />
  )
}
// #endregion

// #region DataTableFooter
export const DataTableFooter = () => (
  <DataTable
    aria-label='Footer'
    records={contracts.slice(0, 12)}
    defaultPageSize={6}
    pageSizeOptions={[6, 12]}
    columns={[
      { key: 'number', header: 'No.', footer: 'Sum of the page' },
      {
        key: 'customer',
        header: 'Customer',
        footer: (rs) => `${new Set(rs.map((r) => r.customer)).size} customers`,
      },
      {
        key: 'amount',
        header: 'Amount',
        type: 'currency',
        footer: (rs) =>
          new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR' }).format(
            rs.reduce((s, r) => s + r.amount, 0),
          ),
      },
    ]}
  />
)
// #endregion

// #region DataTableWithToolbar
export const DataTableWithToolbar = () => {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<DataTableRowId[]>([])
  const records = contracts.filter(
    (c) => !search || c.customer.toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <DataTable
      aria-label='Contracts with toolbar'
      records={records}
      columns={baseColumns}
      defaultPageSize={5}
      selectionMode='multiple'
      selectedIds={selected}
      onSelectionChange={(ids) => setSelected(ids)}
      columnChooser
      toolbar={
        <div className='flex items-center gap-2'>
          <Toolbar
            aria-label='Contract commands'
            className='min-w-0 flex-1'
            items={[
              { id: 'new', label: 'New', icon: <PlusIcon />, variant: 'primary' },
              { id: 'export', label: 'Export', icon: <DownloadIcon /> },
              {
                id: 'delete',
                label: `Delete (${selected.length})`,
                icon: <TrashIcon />,
                danger: true,
                disabled: selected.length == 0,
              },
            ]}
          />
          <SearchInput
            aria-label='Search customer'
            value={search}
            onChange={setSearch}
            className='w-56'
          />
        </div>
      }
    />
  )
}
// #endregion

// ================================================================== states

// #region DataTableLoading
export const DataTableLoading = () => {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className='flex w-full flex-col gap-2'>
      <Button size='small' className='self-start' onClick={() => setLoaded((l) => !l)}>
        {loaded ? 'Reload (records stay, progress line)' : 'Show records'}
      </Button>
      <DataTable
        aria-label='Loading'
        loading={!loaded}
        records={loaded ? contracts.slice(0, 4) : []}
        columns={baseColumns}
        pagination={false}
      />
      <DataTable
        aria-label='Reloading'
        loading
        records={contracts.slice(0, 3)}
        columns={baseColumns}
        pagination={false}
      />
    </div>
  )
}
// #endregion

// #region DataTableEmpty
export const DataTableEmpty = () => (
  <div className='flex w-full flex-col gap-4'>
    <DataTable
      aria-label='Empty'
      records={[]}
      columns={baseColumns}
      emptyTitle='No contracts yet'
    />
    <DataTable
      aria-label='Own empty state'
      records={[]}
      columns={baseColumns}
      empty={
        <div className='flex flex-col items-center gap-2 py-4 text-sm text-fg-muted'>
          No contracts for this customer.
          <Button size='small' variant='primary' icon={<PlusIcon />}>
            Create contract
          </Button>
        </div>
      }
    />
  </div>
)
// #endregion

// #region DataTableError
export const DataTableError = () => (
  <DataTable
    aria-label='Error'
    records={[]}
    columns={baseColumns}
    error='The server did not answer (504). Please try again later.'
  />
)
// #endregion
