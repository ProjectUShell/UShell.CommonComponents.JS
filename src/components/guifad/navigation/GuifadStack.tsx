import React, { useRef } from 'react'
import { cx } from '../../../controls/controlStyles'

export interface GuifadStackEntry {
  key: string
  label: string
  record: any
}

/**
 * GuiFAD navigation stack: the neighbors of the current entity (the result set of the search list) for
 * manual iteration; the current entity is highlighted, a click (or Enter / arrow keys) makes an entry the
 * current entity.
 */
const GuifadStack: React.FC<{
  entries: GuifadStackEntry[]
  currentKey: string | null
  onSelect: (entry: GuifadStackEntry) => void
  disabledReason?: string | null
  typeLabel: string
}> = ({ entries, currentKey, onSelect, disabledReason, typeLabel }) => {
  const listRef = useRef<HTMLUListElement>(null)
  if (entries.length == 0) {
    return <p className='m-0 px-3 py-2 text-sm text-fg-muted'>No items exist.</p>
  }
  const move = (from: number, delta: number) => {
    const next: number = Math.max(0, Math.min(entries.length - 1, from + delta))
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('button')
    buttons?.[next]?.focus()
    if (!disabledReason) onSelect(entries[next])
  }
  return (
    <ul
      ref={listRef}
      aria-label={`Stack of ${typeLabel}`}
      className='m-0 flex list-none flex-col gap-0.5 p-1'
    >
      {entries.map((e, i) => {
        const current: boolean = e.key == currentKey
        return (
          <li key={e.key}>
            <button
              type='button'
              aria-current={current ? 'true' : undefined}
              title={disabledReason ?? undefined}
              disabled={!!disabledReason && !current}
              tabIndex={current || (currentKey === null && i == 0) ? 0 : -1}
              onClick={() => !current && onSelect(e)}
              onKeyDown={(ev) => {
                if (ev.key == 'ArrowDown') {
                  ev.preventDefault()
                  move(i, 1)
                } else if (ev.key == 'ArrowUp') {
                  ev.preventDefault()
                  move(i, -1)
                }
              }}
              className={cx(
                'flex w-full min-w-0 items-center rounded-control px-2 py-1 text-left text-sm outline-none focus-visible:ushell-focus',
                current
                  ? 'bg-primary font-medium text-primary-fg'
                  : 'hover:bg-hover disabled:cursor-default disabled:opacity-60',
              )}
            >
              <span className='truncate'>{e.label || '(no label)'}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default GuifadStack
