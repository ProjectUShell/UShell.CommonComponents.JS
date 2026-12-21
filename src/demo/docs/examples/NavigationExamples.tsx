import React, { useRef, useState } from 'react'
import {
  Icon,
  Accordion,
  Breadcrumb,
  Button,
  FormField,
  IconButton,
  NavMenu,
  NavMenuItem,
  Pagination,
  SearchInput,
  TableOfContents,
  Tabs,
  TextInput,
  TocItem,
  useTableOfContents,
  MenuButton,
  Select,
  TreeItem,
  TreeView,
} from '../../../index'

/** small helpers for the examples */
const Value: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className='text-sm text-fg-muted'>{children}</span>
)

// ================================================================== Tabs

const employeeTabs = [
  { id: 'general', label: 'General', content: <p className='m-0 py-3 text-sm'>Master data</p> },
  { id: 'contracts', label: 'Contracts', content: <p className='m-0 py-3 text-sm'>Contracts</p> },
  { id: 'history', label: 'History', content: <p className='m-0 py-3 text-sm'>Changes</p> },
]

// #region TabsLine
export const TabsLine = () => <Tabs aria-label='Employee' items={employeeTabs} />
// #endregion

// #region TabsPill
export const TabsPill = () => (
  <Tabs
    variant='pill'
    aria-label='Period'
    defaultValue='month'
    items={[
      { id: 'week', label: 'Week' },
      { id: 'month', label: 'Month' },
      { id: 'quarter', label: 'Quarter' },
      { id: 'year', label: 'Year' },
    ]}
  />
)
// #endregion

// #region TabsSizes
export const TabsSizes = () => (
  <div className='flex w-full flex-col gap-4'>
    <Tabs size='small' aria-label='Small' items={employeeTabs} />
    <Tabs size='medium' aria-label='Medium' items={employeeTabs} />
    <Tabs size='small' variant='pill' aria-label='Small pill' items={employeeTabs} />
  </div>
)
// #endregion

// #region TabsIconsBadges
export const TabsIconsBadges = () => (
  <Tabs
    aria-label='Inbox'
    items={[
      { id: 'mail', label: 'Messages', icon: <Icon name='mail' />, badge: 12 },
      { id: 'people', label: 'Contacts', icon: <Icon name='user' /> },
      { id: 'settings', label: 'Settings', icon: <Icon name='settings' />, badge: '!' },
    ]}
  />
)
// #endregion

// #region TabsDisabled
export const TabsDisabled = () => (
  <Tabs
    aria-label='Contract'
    items={[
      { id: 'data', label: 'Data', content: <p className='m-0 py-3 text-sm'>Contract data</p> },
      { id: 'audit', label: 'Audit (no permission)', disabled: true },
      { id: 'docs', label: 'Documents', content: <p className='m-0 py-3 text-sm'>Documents</p> },
    ]}
  />
)
// #endregion

// #region TabsClosable
export const TabsClosable = () => {
  const [tabs, setTabs] = useState([
    {
      id: 'p42',
      label: 'P-2026-0042',
      closable: true,
      content: <p className='m-0 py-3 text-sm'>Policy 42</p>,
    },
    {
      id: 'p57',
      label: 'P-2026-0057',
      closable: true,
      content: <p className='m-0 py-3 text-sm'>Policy 57</p>,
    },
    {
      id: 'p103',
      label: 'P-2026-0103',
      closable: true,
      content: <p className='m-0 py-3 text-sm'>Policy 103</p>,
    },
  ])
  const [active, setActive] = useState('p42')
  return (
    <div className='w-full'>
      <Tabs
        aria-label='Open policies'
        items={tabs}
        value={active}
        onChange={setActive}
        onClose={(id) => {
          const rest = tabs.filter((t) => t.id !== id)
          setTabs(rest)
          if (id == active && rest.length > 0) setActive(rest[0].id)
        }}
        actions={
          <IconButton
            size='small'
            label='Open policy'
            icon={<Icon name='plus' />}
            onClick={() => {
              const id = 'new' + Date.now()
              setTabs([
                ...tabs,
                {
                  id,
                  label: 'New policy',
                  closable: true,
                  content: <p className='m-0 py-3 text-sm'>New</p>,
                },
              ])
              setActive(id)
            }}
          />
        }
      />
      {tabs.length == 0 && <Value>All tabs closed.</Value>}
    </div>
  )
}
// #endregion

// #region TabsActions
export const TabsActions = () => (
  <Tabs
    aria-label='Employees'
    items={employeeTabs}
    actions={
      <>
        <Button size='small' variant='subtle' icon={<Icon name='pencil' />}>
          Edit
        </Button>
        <Button size='small' variant='primary' icon={<Icon name='plus' />}>
          New
        </Button>
      </>
    }
  />
)
// #endregion

// #region TabsControlled
export const TabsControlled = () => {
  const [tab, setTab] = useState('contracts')
  return (
    <div className='flex w-full flex-col gap-2'>
      <Tabs aria-label='Employee' items={employeeTabs} value={tab} onChange={setTab} />
      <div className='flex items-center gap-2'>
        <Button size='small' onClick={() => setTab('history')}>
          Show history
        </Button>
        <Value>value: {tab}</Value>
      </div>
    </div>
  )
}
// #endregion

// #region TabsFill
export const TabsFill = () => (
  <div className='flex h-48 w-full flex-col rounded-panel border border-border'>
    <Tabs
      fill
      aria-label='Log'
      listClassName='px-2'
      items={[
        {
          id: 'log',
          label: 'Log',
          content: (
            <ul className='m-0 p-3 text-sm'>
              {Array.from({ length: 30 }, (_, i) => (
                <li key={i}>
                  08:{String(i).padStart(2, '0')} Import of batch {i + 1} finished
                </li>
              ))}
            </ul>
          ),
        },
        {
          id: 'errors',
          label: 'Errors',
          badge: 0,
          content: <p className='m-0 p-3 text-sm'>No errors</p>,
        },
      ]}
    />
  </div>
)
// #endregion

// #region TabsKeepMounted
export const TabsKeepMounted = () => (
  <div className='grid w-full grid-cols-2 gap-6'>
    {[false, true].map((keep) => (
      <div key={String(keep)} className='flex flex-col gap-1'>
        <Value>keepMounted={String(keep)}</Value>
        <Tabs
          keepMounted={keep}
          aria-label='Draft'
          items={[
            {
              id: 'a',
              label: 'Note',
              content: <TextInput className='mt-3' placeholder='Type, then switch tabs' />,
            },
            { id: 'b', label: 'Other', content: <p className='m-0 py-3 text-sm'>Switch back</p> },
          ]}
        />
      </div>
    ))}
  </div>
)
// #endregion

// #region TabsOverflow
const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export const TabsOverflow = () => (
  <div className='w-full max-w-md'>
    <Tabs aria-label='Months' items={months.map((m) => ({ id: m, label: m }))} />
  </div>
)
// #endregion

// ================================================================== NavMenu

const hrMenu: NavMenuItem[] = [
  {
    id: 'hr',
    type: 'group',
    label: 'Human resources',
    children: [
      { id: 'employees', label: 'Employees', icon: <Icon name='user' />, badge: 12 },
      {
        id: 'payroll',
        label: 'Payroll',
        icon: <Icon name='file-text' />,
        children: [
          { id: 'runs', label: 'Payroll runs' },
          {
            id: 'reports',
            label: 'Reports',
            children: [
              { id: 'monthly', label: 'Monthly' },
              { id: 'yearly', label: 'Yearly' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'admin',
    type: 'group',
    label: 'Administration',
    children: [
      { id: 'settings', label: 'Settings', icon: <Icon name='settings' /> },
      {
        id: 'archive',
        label: 'Archive (no permission)',
        icon: <Icon name='folder' />,
        disabled: true,
      },
    ],
  },
]

// #region NavMenuVertical
export const NavMenuVertical = () => {
  const [current, setCurrent] = useState('employees')
  return (
    <div className='flex items-start gap-4'>
      <div className='w-64 rounded-panel border border-border bg-surface p-2'>
        <NavMenu
          aria-label='Main'
          items={hrMenu}
          value={current}
          onSelect={(id) => setCurrent(id)}
        />
      </div>
      <Value>current: {current}</Value>
    </div>
  )
}
// #endregion

// #region NavMenuOverflow
export const NavMenuOverflow = () => (
  <div className='flex w-96 rounded-panel border border-border bg-surface p-1'>
    <NavMenu
      aria-label='Areas'
      orientation='horizontal'
      overflow
      className='min-w-0 flex-1'
      defaultValue='sales'
      items={['Sales', 'Purchasing', 'Production', 'Warehouse', 'Accounting'].map((label) => ({
        id: label.toLowerCase(),
        label,
      }))}
    />
  </div>
)
// #endregion

// #region NavMenuFlat
export const NavMenuFlat = () => (
  <div className='w-56 rounded-panel border border-border bg-surface p-2'>
    <NavMenu
      aria-label='Settings'
      defaultValue='profile'
      items={[
        { id: 'profile', label: 'Profile' },
        { id: 'security', label: 'Security' },
        { id: 'notifications', label: 'Notifications', badge: 3 },
        { id: 'billing', label: 'Billing' },
      ]}
    />
  </div>
)
// #endregion

// #region NavMenuExpanded
export const NavMenuExpanded = () => {
  const [open, setOpen] = useState<string[]>(['payroll', 'reports'])
  return (
    <div className='flex items-start gap-4'>
      <div className='w-64 rounded-panel border border-border bg-surface p-2'>
        <NavMenu
          aria-label='Main'
          items={hrMenu}
          defaultValue='monthly'
          expanded={open}
          onExpandedChange={setOpen}
        />
      </div>
      <div className='flex flex-col gap-2'>
        <Button size='small' onClick={() => setOpen([])}>
          Collapse all
        </Button>
        <Value>expanded: {JSON.stringify(open)}</Value>
      </div>
    </div>
  )
}
// #endregion

// #region NavMenuLinks
export const NavMenuLinks = () => {
  const [clicks, setClicks] = useState(0)
  return (
    <div className='flex items-start gap-4'>
      <div className='w-56 rounded-panel border border-border bg-surface p-2'>
        <NavMenu
          aria-label='Help'
          items={[
            { id: 'docs', label: 'Documentation', href: '#/introduction' },
            { id: 'tokens', label: 'Design tokens', href: '#/tokens' },
            {
              id: 'feedback',
              label: 'Send feedback',
              selectable: false,
              onClick: () => setClicks((c) => c + 1),
            },
          ]}
        />
      </div>
      <Value>feedback clicks: {clicks}</Value>
    </div>
  )
}
// #endregion

// #region NavMenuHorizontal
export const NavMenuHorizontal = () => {
  const [current, setCurrent] = useState('dashboard')
  return (
    <div className='flex w-full flex-col gap-2'>
      <NavMenu
        orientation='horizontal'
        aria-label='Main'
        value={current}
        onSelect={(id) => setCurrent(id)}
        items={[
          { id: 'dashboard', label: 'Dashboard', icon: <Icon name='house' /> },
          { id: 'hr-top', label: 'Human resources', children: hrMenu[0].children },
          { id: 'admin-top', label: 'Administration', children: hrMenu[1].children },
          { id: 'reports-top', label: 'Reports', disabled: true },
        ]}
      />
      <Value>current: {current}</Value>
    </div>
  )
}
// #endregion

// ================================================================== Accordion

const sections = [
  {
    id: 'address',
    title: 'Address',
    content: (
      <FormField label='Street'>
        <TextInput defaultValue='Hauptstraße 1' />
      </FormField>
    ),
  },
  { id: 'bank', title: 'Bank account', content: 'IBAN and account holder' },
  { id: 'tax', title: 'Tax data', content: 'Tax class and tax ID' },
]

// #region AccordionSingle
export const AccordionSingle = () => (
  <div className='w-full max-w-lg'>
    <Accordion items={sections} />
  </div>
)
// #endregion

// #region AccordionMultiple
export const AccordionMultiple = () => (
  <div className='w-full max-w-lg'>
    <Accordion multiple defaultValue={['address', 'bank']} items={sections} />
  </div>
)
// #endregion

// #region AccordionPlain
export const AccordionPlain = () => (
  <div className='w-full max-w-lg'>
    <Accordion variant='plain' defaultValue={['address']} items={sections} />
  </div>
)
// #endregion

// #region AccordionDisabled
export const AccordionDisabled = () => (
  <div className='w-full max-w-lg'>
    <Accordion
      items={[
        ...sections.slice(0, 2),
        { id: 'salary', title: 'Salary (no permission)', content: 'hidden', disabled: true },
      ]}
    />
  </div>
)
// #endregion

// #region AccordionControlled
export const AccordionControlled = () => {
  const [open, setOpen] = useState<string[]>(['bank'])
  return (
    <div className='flex w-full max-w-lg flex-col gap-2'>
      <div className='flex items-center gap-2'>
        <Button size='small' onClick={() => setOpen(sections.map((s) => s.id))}>
          Open all
        </Button>
        <Button size='small' onClick={() => setOpen([])}>
          Close all
        </Button>
        <Value>value: {JSON.stringify(open)}</Value>
      </div>
      <Accordion multiple value={open} onChange={setOpen} items={sections} />
    </div>
  )
}
// #endregion

// ================================================================== Breadcrumb

// #region BreadcrumbBasic
export const BreadcrumbBasic = () => (
  <Breadcrumb
    items={[
      { label: 'Human resources', onClick: () => console.log('hr') },
      { label: 'Employees', onClick: () => console.log('employees') },
      { label: 'Anna Müller' },
    ]}
  />
)
// #endregion

// #region BreadcrumbIcons
export const BreadcrumbIcons = () => (
  <Breadcrumb
    items={[
      { label: 'Home', icon: <Icon name='house' />, onClick: () => {} },
      { label: 'Documents', icon: <Icon name='folder' />, onClick: () => {} },
      { label: 'Contract.pdf', icon: <Icon name='file-text' /> },
    ]}
  />
)
// #endregion

// #region BreadcrumbCollapsed
export const BreadcrumbCollapsed = () => (
  <div className='flex flex-col gap-3'>
    {[3, 4, 10].map((max) => (
      <div key={max} className='flex items-center gap-3'>
        <Value>maxItems={max}</Value>
        <Breadcrumb
          maxItems={max}
          items={[
            { label: 'Home', onClick: () => {} },
            { label: 'Accounting', onClick: () => {} },
            { label: 'Chart of accounts', onClick: () => {} },
            { label: '4000 Revenue', onClick: () => {} },
            { label: '4100 Domestic', onClick: () => {} },
            { label: '4110 Services' },
          ]}
        />
      </div>
    ))}
  </div>
)
// #endregion

// #region BreadcrumbLinks
export const BreadcrumbLinks = () => (
  <Breadcrumb
    items={[
      { label: 'Docs', href: '#/introduction' },
      { label: 'Navigation', href: '#/tabs' },
      { label: 'Breadcrumb' },
    ]}
  />
)
// #endregion

// ================================================================== SearchInput

// #region SearchDebounced
export const SearchDebounced = () => {
  const [query, setQuery] = useState('')
  return (
    <div className='flex w-80 flex-col gap-2'>
      <SearchInput placeholder='Search employees' onSearch={setQuery} />
      <Value>onSearch: "{query}"</Value>
    </div>
  )
}
// #endregion

// #region SearchEnter
export const SearchEnter = () => {
  const [query, setQuery] = useState('')
  const [blurQuery, setBlurQuery] = useState('')
  return (
    <div className='grid w-full grid-cols-2 gap-6'>
      <div className='flex flex-col gap-2'>
        <SearchInput debounceMs={0} placeholder='Press Enter' onSearch={setQuery} />
        <Value>debounceMs=0: "{query}"</Value>
      </div>
      <div className='flex flex-col gap-2'>
        <SearchInput
          debounceMs={0}
          searchOnBlur
          placeholder='Enter or leave the field'
          onSearch={setBlurQuery}
        />
        <Value>searchOnBlur: "{blurQuery}"</Value>
      </div>
    </div>
  )
}
// #endregion

// #region SearchSizes
export const SearchSizes = () => (
  <div className='flex flex-wrap items-center gap-3'>
    <SearchInput size='small' placeholder='Small' />
    <SearchInput size='medium' placeholder='Medium' />
    <SearchInput size='large' placeholder='Large' />
  </div>
)
// #endregion

// #region SearchStates
export const SearchStates = () => (
  <div className='flex flex-wrap items-start gap-4'>
    <SearchInput disabled placeholder='Disabled' />
    <SearchInput defaultValue='Müller' placeholder='With value' />
    <FormField label='Customer' description='Name, customer number or city'>
      <SearchInput placeholder='Search customers' />
    </FormField>
  </div>
)
// #endregion

// #region SearchControlled
export const SearchControlled = () => {
  const [text, setText] = useState('Anna')
  return (
    <div className='flex items-center gap-3'>
      <SearchInput value={text} onChange={setText} placeholder='Search' />
      <Button size='small' onClick={() => setText('')}>
        Reset
      </Button>
      <Value>value: "{text}"</Value>
    </div>
  )
}
// #endregion

// ================================================================== Pagination

// #region PaginationTotal
export const PaginationTotal = () => {
  const [page, setPage] = useState(3)
  return <Pagination page={page} onPageChange={setPage} total={1250} pageSize={50} />
}
// #endregion

// #region PaginationPageSize
export const PaginationPageSize = () => {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  return (
    <Pagination
      page={page}
      onPageChange={setPage}
      total={1250}
      pageSize={pageSize}
      pageSizeOptions={[10, 25, 50, 100]}
      onPageSizeChange={(s) => {
        setPageSize(s)
        setPage(1)
      }}
    />
  )
}
// #endregion

// #region PaginationPageCount
export const PaginationPageCount = () => {
  const [page, setPage] = useState(1)
  const [few, setFew] = useState(2)
  return (
    <div className='flex w-full flex-col gap-3'>
      <Pagination page={page} onPageChange={setPage} pageCount={40} />
      <Pagination page={few} onPageChange={setFew} pageCount={4} />
      <Pagination page={1} onPageChange={() => {}} pageCount={1} />
    </div>
  )
}
// #endregion

// #region PaginationCompact
export const PaginationCompact = () => {
  const [page, setPage] = useState(7)
  return <Pagination page={page} onPageChange={setPage} pageCount={25} compact />
}
// #endregion

// #region PaginationOptions
export const PaginationOptions = () => {
  const [page, setPage] = useState(2)
  return (
    <div className='flex w-full flex-col gap-3'>
      <Pagination page={page} onPageChange={setPage} total={12500} pageSize={100} locale='de-DE' />
      <Pagination
        page={page}
        onPageChange={setPage}
        total={12500}
        pageSize={100}
        showRange={false}
      />
    </div>
  )
}
// #endregion

// ================================================================== TreeView

const units: TreeItem[] = [
  {
    id: 'hq',
    label: 'Head Office',
    children: [
      {
        id: 'fin',
        label: 'Finance',
        children: [
          { id: 'acc', label: 'Accounting' },
          { id: 'ctl', label: 'Controlling' },
          { id: 'tax', label: 'Tax' },
        ],
      },
      {
        id: 'hr',
        label: 'Human Resources',
        children: [
          { id: 'pay', label: 'Payroll' },
          { id: 'rec', label: 'Recruiting' },
        ],
      },
      { id: 'it', label: 'IT' },
    ],
  },
  {
    id: 'br',
    label: 'Branches',
    children: [
      { id: 'muc', label: 'Munich' },
      { id: 'ham', label: 'Hamburg' },
    ],
  },
]

// #region TreeBasic
export const TreeBasic = () => {
  const [unit, setUnit] = useState<string | null>('fin')
  return (
    <div className='flex w-full items-start gap-6'>
      <div className='w-72 rounded-panel border border-border p-1'>
        <TreeView
          aria-label='Org units'
          items={units}
          value={unit}
          onSelect={setUnit}
          defaultExpanded={['hq']}
        />
      </div>
      <Value>value: {unit}</Value>
    </div>
  )
}
// #endregion

// #region TreeExpandedAll
export const TreeExpandedAll = () => (
  <div className='w-72 rounded-panel border border-border p-1'>
    <TreeView aria-label='Org units' items={units} defaultExpanded='all' />
  </div>
)
// #endregion

// #region TreeIcons
export const TreeIcons = () => (
  <div className='w-80 rounded-panel border border-border p-1'>
    <TreeView
      aria-label='Documents'
      defaultExpanded='all'
      items={[
        {
          id: 'contracts',
          label: 'Contracts',
          icon: <Icon name='folder' />,
          badge: 3,
          children: [
            { id: 'c1', label: 'Lease 2026.pdf', icon: <Icon name='file-text' /> },
            { id: 'c2', label: 'Service agreement.pdf', icon: <Icon name='file-text' /> },
            {
              id: 'c3',
              label: 'NDA (archived).pdf',
              icon: <Icon name='file-text' />,
              disabled: true,
            },
          ],
        },
        {
          id: 'invoices',
          label: 'Invoices',
          icon: <Icon name='folder' />,
          badge: 128,
          children: [{ id: 'i1', label: '2026-11.pdf', icon: <Icon name='file-text' /> }],
        },
      ]}
    />
  </div>
)
// #endregion

// #region TreeMultiple
export const TreeMultiple = () => {
  const [checked, setChecked] = useState<string[]>(['acc', 'ctl'])
  return (
    <div className='flex w-full items-start gap-6'>
      <div className='w-72 rounded-panel border border-border p-1'>
        <TreeView
          aria-label='Permissions'
          selectionMode='multiple'
          defaultExpanded='all'
          items={units}
          checked={checked}
          onCheckedChange={setChecked}
        />
      </div>
      <Value>checked: {JSON.stringify(checked)}</Value>
    </div>
  )
}
// #endregion

// #region TreeLazy
const loadArchive = (item: TreeItem) =>
  new Promise<TreeItem[]>((resolve) =>
    setTimeout(
      () =>
        resolve(
          [1, 2, 3].map((n) => ({
            id: item.id + '/' + n,
            label: `${item.text ?? item.label} / ${n}`,
            text: `${item.text ?? item.label} / ${n}`,
            hasChildren: n == 1,
          })),
        ),
      800,
    ),
  )

export const TreeLazy = () => (
  <div className='w-72 rounded-panel border border-border p-1'>
    <TreeView
      aria-label='Archive'
      loadChildren={loadArchive}
      items={[
        { id: '2025', label: 'Archive 2025', hasChildren: true },
        { id: '2026', label: 'Archive 2026', hasChildren: true },
      ]}
    />
  </div>
)
// #endregion

// #region TreeFilter
export const TreeFilter = () => {
  const [filter, setFilter] = useState('pay')
  return (
    <div className='flex w-72 flex-col gap-2'>
      <SearchInput
        size='small'
        value={filter}
        onChange={setFilter}
        debounceMs={0}
        placeholder='Filter units'
      />
      <div className='rounded-panel border border-border p-1'>
        <TreeView aria-label='Org units' items={units} filter={filter} />
      </div>
    </div>
  )
}
// #endregion

// #region TreeActions
export const TreeActions = () => {
  const [last, setLast] = useState('')
  return (
    <div className='flex w-full items-start gap-6'>
      <div className='w-80 rounded-panel border border-border p-1'>
        <TreeView
          aria-label='Org units'
          items={units}
          defaultExpanded={['hq']}
          renderActions={(item) => (
            <>
              <IconButton
                size='small'
                variant='subtle'
                label={`Add below ${item.text ?? item.label}`}
                icon={<Icon name='plus' />}
                onClick={() => setLast('add below ' + item.id)}
              />
              <IconButton
                size='small'
                variant='subtle'
                label={`Delete ${item.text ?? item.label}`}
                icon={<Icon name='trash-2' />}
                onClick={() => setLast('delete ' + item.id)}
              />
            </>
          )}
          onItemContextMenu={(e, item) => {
            e.preventDefault()
            setLast('context menu on ' + item.id)
          }}
        />
      </div>
      <Value>{last || 'Hover a row or right-click'}</Value>
    </div>
  )
}
// #endregion

// #region TreeOptions
export const TreeOptions = () => (
  <div className='grid w-full grid-cols-3 gap-4'>
    <div className='flex flex-col gap-1'>
      <Value>size='small'</Value>
      <div className='rounded-panel border border-border p-1'>
        <TreeView size='small' items={units} defaultExpanded='all' />
      </div>
    </div>
    <div className='flex flex-col gap-1'>
      <Value>expandTrigger='icon'</Value>
      <div className='rounded-panel border border-border p-1'>
        <TreeView expandTrigger='icon' items={units} defaultExpanded={['hq']} />
      </div>
    </div>
    <div className='flex flex-col gap-1'>
      <Value>indent=28, selectionMode='none'</Value>
      <div className='rounded-panel border border-border p-1'>
        <TreeView indent={28} selectionMode='none' items={units} defaultExpanded='all' />
      </div>
    </div>
  </div>
)
// #endregion

// #region TreeCustomLabel
export const TreeCustomLabel = () => (
  <div className='w-96 rounded-panel border border-border p-1'>
    <TreeView
      aria-label='Accounts'
      defaultExpanded='all'
      items={[
        {
          id: '4000',
          label: 'Revenue',
          data: { no: '4000', balance: 182400 },
          children: [
            { id: '4100', label: 'Domestic', data: { no: '4100', balance: 120000 } },
            { id: '4200', label: 'Export', data: { no: '4200', balance: 62400 } },
          ],
        },
      ]}
      renderLabel={(item) => (
        <span className='flex w-full items-center gap-2'>
          <span className='w-10 tabular-nums text-fg-muted'>{item.data.no}</span>
          <span className='grow'>{item.label}</span>
          <span className='tabular-nums'>{item.data.balance.toLocaleString('de-DE')} €</span>
        </span>
      )}
    />
  </div>
)
// #endregion

// #region TreeEmpty
export const TreeEmpty = () => (
  <div className='w-72 rounded-panel border border-border p-1'>
    <TreeView items={[]} emptyText='No org units yet' />
  </div>
)
// #endregion

// ------------------------------------------------------------------ TableOfContents

/** a long scrolling content for the examples (own scroll area) */
const longContent = (prefix: string, withSubsections: boolean) => (
  <>
    {['General', 'Address', 'Contracts', 'Payments', 'Documents', 'History'].map((title) => (
      <section key={title} className='flex flex-col gap-2 pb-6'>
        <h2 id={`${prefix}-${title.toLowerCase()}`} className='m-0 text-base font-semibold'>
          {title}
        </h2>
        {(withSubsections ? ['Overview', 'Details'] : ['']).map((sub) => (
          <div key={sub} className='flex flex-col gap-1'>
            {sub && (
              <h3
                id={`${prefix}-${title.toLowerCase()}-${sub.toLowerCase()}`}
                className='m-0 text-sm font-semibold'
              >
                {title} {sub.toLowerCase()}
              </h3>
            )}
            <p className='m-0 text-sm text-fg-muted'>
              Content of the section "{title}". The list on the right follows the scroll position; a
              click scrolls to the section and moves the focus there.
            </p>
            <div className='h-24 rounded-control bg-surface-sunken' />
          </div>
        ))}
      </section>
    ))}
  </>
)

// #region TocAuto
export function TocAuto() {
  // collects the headings (h2[id], h3[id]) of the container and follows its scroll area
  const content = useRef<HTMLDivElement>(null)
  return (
    <div className='flex h-72 w-full gap-6'>
      <div ref={content} className='min-w-0 flex-1 overflow-y-auto pr-2'>
        {longContent('auto', false)}
      </div>
      <TableOfContents container={content} className='w-44 shrink-0' />
    </div>
  )
}
// #endregion TocAuto

// #region TocLevels
export function TocLevels() {
  const content = useRef<HTMLDivElement>(null)
  return (
    <div className='flex h-72 w-full gap-6'>
      <div ref={content} className='min-w-0 flex-1 overflow-y-auto pr-2'>
        {longContent('levels', true)}
      </div>
      {/* h2 = level 1, h3 = level 2 (the position in the selector) */}
      <TableOfContents container={content} className='w-48 shrink-0' />
    </div>
  )
}
// #endregion TocLevels

// #region TocCollapse
export function TocCollapse() {
  const content = useRef<HTMLDivElement>(null)
  return (
    <div className='flex h-72 w-full gap-6'>
      <div ref={content} className='min-w-0 flex-1 overflow-y-auto pr-2'>
        {longContent('collapse', true)}
      </div>
      {/* sub entries only for the section in view - for pages with many examples */}
      <TableOfContents container={content} collapseInactive className='w-48 shrink-0' />
    </div>
  )
}
// #endregion TocCollapse

// #region TocMaxLevel
export function TocMaxLevel() {
  const content = useRef<HTMLDivElement>(null)
  return (
    <div className='flex h-72 w-full gap-6'>
      <div ref={content} className='min-w-0 flex-1 overflow-y-auto pr-2'>
        {longContent('max', true)}
      </div>
      <TableOfContents container={content} maxLevel={1} className='w-44 shrink-0' />
    </div>
  )
}
// #endregion TocMaxLevel

// #region TocItems
export function TocItems() {
  // fixed entries (e.g. sections of a form that are not headings); the targets need the ids
  const items: TocItem[] = [
    { id: 'items-general', label: 'General data' },
    { id: 'items-address', label: 'Postal address' },
    { id: 'items-payments', label: 'Payment terms' },
    { id: 'items-history', label: 'Change history' },
  ]
  return (
    <div className='flex h-72 w-full gap-6'>
      <div className='min-w-0 flex-1 overflow-y-auto pr-2'>{longContent('items', false)}</div>
      <TableOfContents items={items} title='Sections' className='w-44 shrink-0' />
    </div>
  )
}
// #endregion TocItems

// #region TocSizes
export function TocSizes() {
  const content = useRef<HTMLDivElement>(null)
  return (
    <div className='flex h-72 w-full gap-6'>
      <div ref={content} className='min-w-0 flex-1 overflow-y-auto pr-2'>
        {longContent('sizes', false)}
      </div>
      <TableOfContents container={content} size='small' className='w-36 shrink-0' />
      <TableOfContents
        container={content}
        title={null}
        aria-label='Sections'
        className='w-36 shrink-0'
      />
    </div>
  )
}
// #endregion TocSizes

// #region TocHook
export function TocHook() {
  // the hook alone: the same entries and scroll spy in a MenuButton and a Select (narrow layouts)
  const content = useRef<HTMLDivElement>(null)
  const toc = useTableOfContents({ container: content })
  return (
    <div className='flex w-full flex-col gap-3'>
      <div className='flex items-center gap-3'>
        <MenuButton
          label='On this page'
          size='small'
          variant='secondary'
          items={toc.items.map((i) => ({ label: i.label, onClick: () => toc.scrollTo(i.id) }))}
        />
        <div className='w-48'>
          <Select
            aria-label='Jump to section'
            size='small'
            options={toc.items.map((i) => ({ value: i.id, label: String(i.label) }))}
            value={toc.activeId ?? undefined}
            onChange={(id) => id && toc.scrollTo(id)}
          />
        </div>
        <span className='text-xs text-fg-muted'>in view: {toc.activeId}</span>
      </div>
      <div ref={content} className='h-60 overflow-y-auto pr-2'>
        {longContent('hook', false)}
      </div>
    </div>
  )
}
// #endregion TocHook
