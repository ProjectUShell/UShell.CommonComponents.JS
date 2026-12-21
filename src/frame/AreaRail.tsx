import React, { useRef } from 'react'
import { cx } from '../controls/controlStyles'
import { NavMenuItem } from '../controls/NavMenu'
import Tooltip from '../controls/Tooltip'
import { labelText } from './menuModel'

/** two letters for an area without icon */
function initials(item: NavMenuItem): string {
  const words: string[] = labelText(item)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
  return (
    words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)
  ).toUpperCase()
}

/**
 * The areas of a menu as a vertical row of icons. Arrow keys move, Enter opens.
 */
const AreaRail: React.FC<{
  areas: NavMenuItem[]
  /** id of the area of the current page */
  value?: string
  /** id of the area whose menu is open (icon bar) */
  open?: string
  /** labels below the icons; without them a tooltip names the area */
  labels?: boolean
  onSelect: (area: NavMenuItem, button: HTMLButtonElement) => void
}> = ({ areas, value, open, labels, onSelect }) => {
  const list = useRef<HTMLUListElement>(null)
  const move = (e: React.KeyboardEvent) => {
    const buttons: HTMLButtonElement[] = Array.from(
      list.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? [],
    )
    const index: number = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next: number =
      e.key == 'ArrowDown'
        ? index + 1
        : e.key == 'ArrowUp'
          ? index - 1
          : e.key == 'Home'
            ? 0
            : e.key == 'End'
              ? buttons.length - 1
              : -2
    if (next == -2) return
    e.preventDefault()
    buttons[(next + buttons.length) % buttons.length]?.focus()
  }
  const focusable: string | undefined = (areas.find((a) => a.id === value) ?? areas[0])?.id
  return (
    <nav aria-label='Areas' className='flex shrink-0 flex-col overflow-y-auto py-2'>
      <ul
        ref={list}
        className='m-0 flex list-none flex-col items-center gap-1 p-0'
        onKeyDown={move}
      >
        {areas.map((area) => {
          const current: boolean = area.id === value
          const hasMenu: boolean = !!area.children && area.children.length > 0
          const button = (
            <button
              type='button'
              disabled={area.disabled}
              tabIndex={area.id === focusable ? 0 : -1}
              aria-label={labels ? undefined : labelText(area)}
              aria-current={current ? 'page' : undefined}
              aria-expanded={open !== undefined && hasMenu ? open === area.id : undefined}
              aria-haspopup={open !== undefined && hasMenu ? 'true' : undefined}
              onClick={(e) => onSelect(area, e.currentTarget)}
              className={cx(
                'flex flex-col items-center justify-center gap-1 rounded-control text-fg outline-none focus-visible:ushell-focus disabled:opacity-50',
                labels ? 'w-20 px-1 py-2' : 'h-10 w-10',
                current || open === area.id
                  ? 'bg-primary-subtle text-primary-text'
                  : 'hover:bg-hover',
              )}
            >
              <span className='flex h-5 items-center justify-center text-xs font-semibold'>
                {area.icon ?? initials(area)}
              </span>
              {labels && (
                <span
                  title={labelText(area)}
                  className='line-clamp-3 w-full text-center text-[0.6875rem] leading-tight [overflow-wrap:anywhere] [hyphens:auto]'
                >
                  {area.label}
                </span>
              )}
            </button>
          )
          return (
            <li key={area.id}>
              {labels ? (
                button
              ) : (
                <Tooltip content={labelText(area)} placement='right'>
                  {button}
                </Tooltip>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default AreaRail
