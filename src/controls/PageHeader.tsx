import React from 'react'
import { cx } from './controlStyles'
import Breadcrumb, { BreadcrumbItem } from './Breadcrumb'
import IconButton from './IconButton'

export interface PageHeaderProps {
  title: React.ReactNode
  description?: React.ReactNode
  /** path above the title */
  breadcrumb?: BreadcrumbItem[]
  /** shows a back button left of the title */
  onBack?: () => void
  backLabel?: string
  icon?: React.ReactNode
  /** next to the title, e.g. a status badge */
  status?: React.ReactNode
  /** buttons on the right */
  actions?: React.ReactNode
  /** a row of key facts under the description (owner, dates, amounts) */
  meta?: React.ReactNode
  /** below everything, e.g. Tabs */
  children?: React.ReactNode
  /** heading level of the title (default 1) */
  headingLevel?: 1 | 2 | 3
  size?: 'small' | 'medium' | 'large'
  /** line under the header (default true) */
  divider?: boolean
  /** stays at the top while the page scrolls */
  sticky?: boolean
  className?: string
}

const BackIcon = () => (
  <svg
    viewBox='0 0 16 16'
    aria-hidden='true'
    className='h-4 w-4'
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
  >
    <path d='M10 3.5 5.5 8 10 12.5' strokeLinecap='round' strokeLinejoin='round' />
  </svg>
)

/**
 * Head of a page or workspace: where am I (breadcrumb, title), what is it (description, status,
 * key facts) and what can I do (actions). Tabs of the page go into children.
 *
 * @example
 * <PageHeader title='Anna Müller' breadcrumb={[{ label: 'Employees', onClick: back }, { label: 'Anna Müller' }]}
 *   status={<Badge>Active</Badge>} actions={<Button variant='primary'>Edit</Button>} />
 */
const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumb,
  onBack,
  backLabel = 'Back',
  icon,
  status,
  actions,
  meta,
  children,
  headingLevel = 1,
  size = 'medium',
  divider = true,
  sticky = false,
  className,
}) => {
  const Heading = ('h' + headingLevel) as 'h1'
  return (
    <header
      className={cx(
        'flex flex-col bg-surface',
        size == 'small'
          ? 'gap-1 px-panel pt-2'
          : size == 'medium'
            ? 'gap-2 px-panel pt-3'
            : 'gap-3 px-6 pt-5',
        !children && (size == 'small' ? 'pb-2' : size == 'medium' ? 'pb-3' : 'pb-5'),
        divider && 'border-b border-border',
        sticky && 'sticky top-0 z-20',
        className,
      )}
    >
      {breadcrumb && breadcrumb.length > 0 && <Breadcrumb items={breadcrumb} />}
      <div className='flex flex-wrap items-start gap-x-4 gap-y-2'>
        <div className='flex min-w-0 grow items-start gap-2'>
          {onBack && (
            <IconButton icon={<BackIcon />} label={backLabel} variant='subtle' onClick={onBack} />
          )}
          {icon && (
            <span
              className={cx(
                'flex shrink-0 items-center text-fg-muted',
                size == 'large' ? 'mt-1' : 'mt-0.5',
              )}
            >
              {icon}
            </span>
          )}
          <div className='flex min-w-0 flex-col gap-1'>
            <div className='flex min-w-0 flex-wrap items-center gap-2'>
              <Heading
                className={cx(
                  'm-0 truncate font-semibold tracking-tight text-fg',
                  size == 'small' ? 'text-base' : size == 'medium' ? 'text-xl' : 'text-2xl',
                )}
              >
                {title}
              </Heading>
              {status}
            </div>
            {description && <p className='m-0 text-sm text-fg-muted'>{description}</p>}
            {meta && (
              <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-muted'>
                {meta}
              </div>
            )}
          </div>
        </div>
        {actions && <div className='flex shrink-0 flex-wrap items-center gap-2'>{actions}</div>}
      </div>
      {children && <div className='-mb-px'>{children}</div>}
    </header>
  )
}

export default PageHeader
