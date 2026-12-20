import React from 'react'
import { cx } from './controlStyles'
import MenuButton from './MenuButton'

export interface BreadcrumbItem {
  /** default: the index */
  id?: string
  label: React.ReactNode
  icon?: React.ReactNode
  onClick?: () => void
  href?: string
}

export interface BreadcrumbProps {
  /** path from the root to the current page (the last item) */
  items: BreadcrumbItem[]
  /** longer paths collapse the middle into a "..." menu; default 4 */
  maxItems?: number
  'aria-label'?: string
  className?: string
}

const Separator = () => (
  <svg
    viewBox='0 0 16 16'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.5'
    className='h-3.5 w-3.5 shrink-0 text-fg-subtle'
    aria-hidden='true'
  >
    <path d='M6 4l4 4-4 4' strokeLinecap='round' strokeLinejoin='round'></path>
  </svg>
)

/**
 * Where the user is: the path from the root to the current page; all but the last entry
 * navigate back.
 *
 * @example
 * <Breadcrumb items={[{ label: 'Employees', onClick: back }, { label: 'Anna Müller' }]} />
 */
const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  maxItems = 4,
  'aria-label': ariaLabel = 'Breadcrumb',
  className,
}) => {
  const collapse: boolean = items.length > maxItems && maxItems >= 3
  const hidden: BreadcrumbItem[] = collapse ? items.slice(1, items.length - (maxItems - 2)) : []
  const shown: (BreadcrumbItem | 'more')[] = collapse
    ? [items[0], 'more', ...items.slice(items.length - (maxItems - 2))]
    : items

  const linkClassName =
    'flex items-center gap-1.5 rounded-control px-1 text-fg-muted no-underline outline-none hover:bg-hover hover:text-fg focus-visible:ushell-focus'

  return (
    <nav aria-label={ariaLabel} className={cx('min-w-0', className)}>
      <ol className='m-0 flex list-none flex-wrap items-center gap-1 p-0 text-sm'>
        {shown.map((entry, i) => {
          const last: boolean = i == shown.length - 1
          return (
            <li
              key={entry == 'more' ? 'more' : (entry.id ?? i)}
              className='flex items-center gap-1'
            >
              {entry == 'more' ? (
                <MenuButton
                  label={
                    <>
                      <span aria-hidden='true'>…</span>
                      <span className='sr-only'>{`${hidden.length} more levels`}</span>
                    </>
                  }
                  variant='subtle'
                  size='small'
                  hideChevron
                  items={hidden.map((h) => ({
                    label: typeof h.label == 'string' ? h.label : String(h.id ?? ''),
                    icon: h.icon,
                    onClick: () => {
                      if (h.onClick) h.onClick()
                      else if (h.href) window.location.href = h.href
                    },
                  }))}
                ></MenuButton>
              ) : last ? (
                <span
                  aria-current='page'
                  className='flex items-center gap-1.5 px-1 font-semibold text-fg'
                >
                  {entry.icon}
                  {entry.label}
                </span>
              ) : entry.href ? (
                <a href={entry.href} onClick={entry.onClick} className={linkClassName}>
                  {entry.icon}
                  {entry.label}
                </a>
              ) : entry.onClick ? (
                <button type='button' onClick={entry.onClick} className={linkClassName}>
                  {entry.icon}
                  {entry.label}
                </button>
              ) : (
                <span className='flex items-center gap-1.5 px-1 text-fg-muted'>
                  {entry.icon}
                  {entry.label}
                </span>
              )}
              {!last && <Separator></Separator>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export default Breadcrumb
