import React, { useState } from 'react'
import {
  AppFrame,
  Button,
  UShellLook,
  AppFrameProps,
  Icon,
  IconButton,
  MenuSearch,
  NavMenuItem,
  PageHeader,
  showToast,
} from '../../..'
import { cx } from '../../../controls/controlStyles'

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

/** small picture of a template, for overviews; large: half size, with some content */
export const TemplatePreview: React.FC<{
  template: AppFrameProps['template']
  look?: UShellLook
  large?: boolean
}> = ({ template, look, large }) => (
  <div
    aria-hidden='true'
    data-ushell-look={look}
    className={cx(
      'relative overflow-hidden rounded-control border border-border bg-canvas',
      large ? 'h-72' : 'h-36',
    )}
  >
    <div
      // inert keeps the preview out of the tab order
      {...({ inert: '' } as object)}
      className={cx(
        'pointer-events-none absolute top-0 left-0 origin-top-left',
        // four or two times as large and scaled down: the frame is not narrow
        large ? 'h-[200%] w-[200%] scale-50' : 'h-[400%] w-[400%] scale-25',
      )}
    >
      <AppFrame
        template={template}
        title='Example'
        menu={menu}
        value='orders'
        options={{ menuSearch: template != 'classic', breadcrumb: large }}
      >
        <div className='flex flex-col gap-gap p-panel'>
          <div className='flex items-center justify-between'>
            <h1 className='m-0 text-2xl font-semibold'>Orders</h1>
            {large && <Button variant='primary'>New order</Button>}
          </div>
          {large && (
            <div className='flex flex-col gap-gap rounded-panel border border-border bg-surface p-panel shadow-panel'>
              {['Adler GmbH', 'Berger KG', 'Claus & Sohn'].map((customer, index) => (
                <div key={customer} className='flex justify-between text-fg-muted'>
                  <span>{customer}</span>
                  <span>{(index + 2) * 1250} €</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </AppFrame>
    </div>
  </div>
)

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
