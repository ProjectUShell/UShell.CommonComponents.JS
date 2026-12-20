import React from 'react'
import { cx } from '../../../controls/controlStyles'

export interface GuifadLevel {
  /** entity type of the level ('Person', 'Accounts') */
  typeLabel: string
  /** label of the record of the level (empty: no record, e.g. a list) */
  recordLabel?: string | null
}

/**
 * GuiFAD navigation breadcrumbs: two lines per level (entity type above, record label below), the last level
 * is the current one. A click on a former level ascends to it (the host restores the navigation state of
 * that level).
 */
const GuifadBreadcrumbs: React.FC<{
  levels: GuifadLevel[]
  onAscend: (index: number) => void
  /** e.g. while there are unsaved changes */
  disabled?: boolean
  disabledReason?: string
  className?: string
}> = ({ levels, onAscend, disabled = false, disabledReason, className }) => (
  <nav aria-label='Breadcrumbs' className={cx('min-w-0', className)}>
    <ol className='m-0 flex min-w-0 list-none flex-wrap items-stretch gap-x-1 p-0'>
      {levels.map((level, i) => {
        const last: boolean = i == levels.length - 1
        const content = (
          <>
            <span className='block truncate text-xs text-fg-muted'>{level.typeLabel}</span>
            <span className='block truncate font-semibold'>{level.recordLabel || '\u00a0'}</span>
          </>
        )
        return (
          <li key={i} className='flex min-w-0 items-center gap-1'>
            {i > 0 && (
              <span aria-hidden='true' className='px-0.5 text-fg-subtle'>
                ›
              </span>
            )}
            {last ? (
              <span aria-current='location' className='min-w-0 max-w-[16rem] px-1.5 py-0.5'>
                {content}
              </span>
            ) : (
              <button
                type='button'
                disabled={disabled}
                title={disabled ? disabledReason : `Back to ${level.typeLabel}`}
                onClick={() => onAscend(i)}
                className={cx(
                  'min-w-0 max-w-[16rem] rounded-control px-1.5 py-0.5 text-left outline-none focus-visible:ushell-focus',
                  disabled ? 'cursor-default opacity-60' : 'hover:bg-hover',
                )}
              >
                {content}
              </button>
            )}
          </li>
        )
      })}
    </ol>
  </nav>
)

export default GuifadBreadcrumbs
