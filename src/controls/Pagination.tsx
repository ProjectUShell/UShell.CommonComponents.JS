import React from 'react'
import { cx } from './controlStyles'
import Select from './Select'

export interface PaginationProps {
  /** current page, 1-based */
  page: number
  onPageChange: (page: number) => void
  /** number of records (with pageSize) ... */
  total?: number
  pageSize?: number
  /** ... or the number of pages */
  pageCount?: number
  /** shows a page size choice */
  pageSizeOptions?: number[]
  onPageSizeChange?: (pageSize: number) => void
  /** shows "1-50 of 1,250"; default true when total is known */
  showRange?: boolean
  /** only previous/next and "page x of y" */
  compact?: boolean
  locale?: string
  className?: string
}

/** page numbers with gaps: 1 ... 4 5 [6] 7 8 ... 20 */
export function pageList(page: number, count: number, siblings = 1): (number | 'gap')[] {
  if (count <= 5 + siblings * 2) return Array.from({ length: count }, (_, i) => i + 1)
  const start: number = Math.max(2, page - siblings)
  const end: number = Math.min(count - 1, page + siblings)
  const result: (number | 'gap')[] = [1]
  if (start > 2) result.push(start == 3 ? 2 : 'gap')
  for (let p = start; p <= end; p++) result.push(p)
  if (end < count - 1) result.push(end == count - 2 ? count - 1 : 'gap')
  result.push(count)
  return result
}

const Arrow: React.FC<{ left?: boolean }> = ({ left }) => (
  <svg
    viewBox='0 0 16 16'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.75'
    className='h-4 w-4'
    aria-hidden='true'
  >
    <path
      d={left ? 'M10 4L6 8l4 4' : 'M6 4l4 4-4 4'}
      strokeLinecap='round'
      strokeLinejoin='round'
    ></path>
  </svg>
)

/**
 * Pages of a list or table: previous/next, page numbers, optional page size and range text.
 *
 * @example
 * <Pagination page={page} onPageChange={setPage} total={1250} pageSize={50} pageSizeOptions={[25, 50, 100]} onPageSizeChange={setPageSize} />
 */
const Pagination: React.FC<PaginationProps> = ({
  page,
  onPageChange,
  total,
  pageSize = 50,
  pageCount,
  pageSizeOptions,
  onPageSizeChange,
  showRange,
  compact = false,
  locale,
  className,
}) => {
  const count: number = Math.max(
    1,
    pageCount ?? (total !== undefined ? Math.ceil(total / Math.max(1, pageSize)) : 1),
  )
  const current: number = Math.min(Math.max(1, page), count)
  const fmt = (n: number) => n.toLocaleString(locale)
  const go = (p: number) => {
    const target: number = Math.min(Math.max(1, p), count)
    if (target !== current) onPageChange(target)
  }

  const buttonClassName = (active = false) =>
    cx(
      'flex h-8 min-w-8 items-center justify-center rounded-control px-2 text-sm tabular-nums outline-none focus-visible:ushell-focus',
      active ? 'bg-primary font-semibold text-primary-fg' : 'text-fg hover:bg-hover',
      'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
    )

  const from: number = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to: number = total !== undefined ? Math.min(total, current * pageSize) : current * pageSize

  return (
    <nav
      aria-label='Pagination'
      className={cx('flex flex-wrap items-center justify-between gap-x-4 gap-y-2', className)}
    >
      <div className='flex items-center gap-3 text-sm text-fg-muted'>
        {(showRange ?? total !== undefined) && total !== undefined && (
          <span>
            {fmt(from)}–{fmt(to)} of {fmt(total)}
          </span>
        )}
        {pageSizeOptions && onPageSizeChange && (
          <span className='flex items-center gap-2'>
            <span className='whitespace-nowrap'>Rows per page</span>
            {/* the frame of the Select is w-full: the wrapper sets the width */}
            <span className='w-20 shrink-0'>
              <Select
                aria-label='Rows per page'
                size='small'
                value={pageSize}
                onChange={(v) => v != null && onPageSizeChange(v)}
                options={pageSizeOptions.map((o) => ({ value: o, label: String(o) }))}
              />
            </span>
          </span>
        )}
      </div>
      <div className='flex items-center gap-1'>
        <button
          type='button'
          aria-label='Previous page'
          className={buttonClassName()}
          disabled={current <= 1}
          onClick={() => go(current - 1)}
        >
          <Arrow left></Arrow>
        </button>
        {compact ? (
          <span className='px-2 text-sm text-fg-muted tabular-nums'>
            Page {fmt(current)} of {fmt(count)}
          </span>
        ) : (
          pageList(current, count).map((p, i) =>
            p == 'gap' ? (
              <span key={'gap' + i} className='px-1 text-sm text-fg-subtle' aria-hidden='true'>
                …
              </span>
            ) : (
              <button
                key={p}
                type='button'
                aria-label={`Page ${p}`}
                aria-current={p == current ? 'page' : undefined}
                className={buttonClassName(p == current)}
                onClick={() => go(p)}
              >
                {fmt(p)}
              </button>
            ),
          )
        )}
        <button
          type='button'
          aria-label='Next page'
          className={buttonClassName()}
          disabled={current >= count}
          onClick={() => go(current + 1)}
        >
          <Arrow></Arrow>
        </button>
      </div>
    </nav>
  )
}

export default Pagination
