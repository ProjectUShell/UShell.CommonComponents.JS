import React from 'react'
import { cx } from '../controls/controlStyles'
import Button from '../controls/Button'
import { NavMenuItem } from '../controls/NavMenu'
import Icon from '../icons/Icon'
import type { UShellLook } from '../theming/UShellTheme'
import AppFrame from './AppFrame'
import { PageTemplate, PageTemplateOptions } from './pageTemplates'

const icon = (name: string) => <Icon name={name} size={16} />

/** an application with three areas, enough to tell the templates apart */
const sampleMenu: NavMenuItem[] = [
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
        children: [{ id: 'turnover', label: 'Turnover', icon: icon('chart-column') }],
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
    ],
  },
  {
    id: 'system',
    label: 'System',
    icon: icon('settings'),
    children: [{ id: 'accounts', label: 'User accounts', icon: icon('key') }],
  },
]

export interface PageTemplatePreviewProps {
  template?: PageTemplate
  /** look of the picture; without it the look around it */
  look?: UShellLook
  /** options of the template; default: search (not in classic), breadcrumb when large */
  options?: PageTemplateOptions
  /** half size with some content (h-72) instead of a quarter (h-36) */
  large?: boolean
  className?: string
}

/**
 * A small, inert picture of a page template with an example application - for choosing a template
 * or a look (settings, designer, documentation). Not focusable, hidden from screen readers: put a
 * label next to it.
 */
const PageTemplatePreview: React.FC<PageTemplatePreviewProps> = ({
  template = 'classic',
  look,
  options,
  large,
  className,
}) => (
  <div
    aria-hidden='true'
    data-ushell-look={look}
    className={cx(
      'relative overflow-hidden rounded-control border border-border bg-canvas',
      large ? 'h-72' : 'h-36',
      className,
    )}
  >
    <div
      // inert keeps the picture out of the tab order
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
        menu={sampleMenu}
        value='orders'
        options={options ?? { menuSearch: template != 'classic', breadcrumb: large }}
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

export default PageTemplatePreview
