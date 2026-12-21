import React, { useState } from 'react'
import {
  AppFrame,
  AppFrameProps,
  Icon,
  IconButton,
  MenuSearch,
  NavMenuItem,
  PageHeader,
  PageTemplatePreview,
  showToast,
} from '../../..'

const icon = (name: string) => <Icon name={name} size={16} />

const menu: NavMenuItem[] = [
  {
    id: 'sales',
    label: 'Sales',
    icon: icon('users'),
    children: [
      { id: 'customers', label: 'Customers', icon: icon('users') },
      { id: 'orders', label: 'Orders', icon: icon('file-text'), badge: 3 },
      {
        id: 'evaluate',
        label: 'Evaluate',
        type: 'group',
        children: [{ id: 'turnover', label: 'Turnover', icon: icon('chart-bar') }],
      },
    ],
  },
  {
    id: 'staff',
    label: 'Staff',
    icon: icon('calendar'),
    children: [
      { id: 'employees', label: 'Employees', icon: icon('user') },
      { id: 'absences', label: 'Absences', icon: icon('calendar') },
      {
        id: 'masterdata',
        label: 'Master data',
        icon: icon('database'),
        children: [
          { id: 'departments', label: 'Departments' },
          { id: 'locations', label: 'Locations' },
        ],
      },
    ],
  },
  {
    id: 'system',
    label: 'System',
    icon: icon('settings'),
    children: [{ id: 'accounts', label: 'User accounts', icon: icon('key') }],
  },
]
const names: { [id: string]: string } = {
  customers: 'Customers',
  orders: 'Orders',
  turnover: 'Turnover',
  employees: 'Employees',
  absences: 'Absences',
  departments: 'Departments',
  locations: 'Locations',
  accounts: 'User accounts',
}

/** an application with three areas; the examples only set the structure */
const Application: React.FC<Partial<AppFrameProps>> = (props) => {
  const [page, setPage] = useState<string>('customers')
  return (
    <div className='h-96 w-full overflow-hidden rounded-panel border border-border'>
      <AppFrame title='Example' menu={menu} value={page} onSelect={setPage} {...props}>
        <div className='p-panel'>
          <PageHeader title={names[page] ?? page} />
        </div>
      </AppFrame>
    </div>
  )
}

// #region Classic
export const Classic = () => <Application template='classic' />
// #endregion
// #region MenuBar
export const MenuBar = () => <Application template='menu-bar' />
// #endregion
// #region Areas
export const Areas = () => <Application template='areas' />
// #endregion
// #region IconBar
export const IconBar = () => <Application template='icon-bar' />
// #endregion
// #region TwoColumns
export const TwoColumns = () => <Application template='two-columns' />
// #endregion
// #region Focus
export const Focus = () => <Application template='focus' />
// #endregion
// #region WithBreadcrumb
export const WithBreadcrumb = () => <Application options={{ breadcrumb: true }} />
// #endregion
// #region WithPageNavigation
export const WithPageNavigation = () => (
  <Application template='menu-bar' options={{ pageNavigation: true }} />
)
// #endregion
// #region WithFooter
export const WithFooter = () => (
  <Application options={{ footer: '© Example, [Imprint](https://example.com)' }} />
)
// #endregion
// #region WithoutSearch
export const WithoutSearch = () => <Application options={{ menuSearch: false }} />
// #endregion
// #region AllOptions
export const AllOptions = () => (
  <Application
    template='areas'
    options={{ breadcrumb: true, pageNavigation: true, footer: '© Example' }}
  />
)
// #endregion
// #region Actions
export const Actions = () => (
  <Application
    actions={
      <>
        <IconButton label='Help' icon={<Icon name='circle-help' />} />
        <IconButton label='Settings' icon={<Icon name='settings' />} />
      </>
    }
  />
)
// #endregion
// #region OwnBreadcrumb
export const OwnBreadcrumb = () => (
  <Application
    options={{ breadcrumb: true }}
    breadcrumb={[
      { label: 'Customers', onClick: () => showToast('Back to the list') },
      { label: 'Adler GmbH' },
    ]}
  />
)
// #endregion
// #region OwnFooter
export const OwnFooter = () => (
  <Application
    footer={
      <div className='flex justify-between'>
        <span>Connected</span>
        <span>Version 2.0</span>
      </div>
    }
  />
)
// #endregion
// #region ClosedFolders
export const ClosedFolders = () => {
  const [collapsed, setCollapsed] = useState(['staff', 'system'])
  return <Application collapsed={collapsed} onCollapsedChange={setCollapsed} />
}
// #endregion
// #region Narrow
export const Narrow = () => (
  <div className='max-w-sm'>
    <Application template='areas' />
  </div>
)
// #endregion
// #region ManyEntries
export const ManyEntries = () => (
  <Application
    template='areas'
    menu={[
      ...menu,
      ...['Purchasing', 'Production', 'Warehouse', 'Accounting', 'Controlling'].map((label) => ({
        id: label,
        label,
        children: [{ id: label + '-list', label: label + ' list' }],
      })),
    ]}
  />
)
// #endregion
// #region Search
export const Search = () => (
  <div className='h-56'>
    <MenuSearch menu={menu} onSelect={(id) => showToast(id)} className='w-72' />
  </div>
)
// #endregion
// #region Pictures
export const Pictures = () => (
  <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
    <PageTemplatePreview template='classic' />
    <PageTemplatePreview template='areas' look='modern' />
    <PageTemplatePreview template='icon-bar' look='vivid' options={{ breadcrumb: true }} />
  </div>
)
// #endregion
