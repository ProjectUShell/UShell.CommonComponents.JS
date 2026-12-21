/* Internal parts of Calendar and Timeline: toolbar, legend, the box of an entry. */
import React, { useEffect, useState } from 'react'
import { chartColor } from '../charts/chartModel'
import Button from '../controls/Button'
import { cx } from '../controls/controlStyles'
import DateInput from '../controls/DateInput'
import IconButton from '../controls/IconButton'
import Popover from '../controls/Popover'
import Spinner from '../controls/Spinner'
import Icon from '../icons/Icon'
import {
  CalendarCategory,
  DAY,
  Entry,
  Shade,
  dateText,
  dayOf,
  describeTime,
  sameCategory,
  today,
} from './calendarModel'

/** the current minute in wall time; updates by itself */
export function useNow(): number {
  const read = (): number => {
    const d = new Date()
    return today() * DAY + d.getHours() * 60 + d.getMinutes()
  }
  const [now, setNow] = useState(read)
  useEffect(() => {
    const timer = setInterval(() => setNow(read()), 30000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export const CalendarToolbar: React.FC<{
  title: string
  day: number
  onDay: (day: number) => void
  onStep: (direction: -1 | 1) => void
  views: { value: string; label: string }[]
  view: string
  onView: (view: any) => void
  loading?: boolean
  actions?: React.ReactNode
}> = ({ title, day, onDay, onStep, views, view, onView, loading, actions }) => (
  <div className='flex shrink-0 flex-wrap items-center gap-2'>
    <Button size='small' onClick={() => onDay(today())}>
      Today
    </Button>
    <div className='flex'>
      <IconButton
        size='small'
        variant='subtle'
        label='Back'
        icon={<Icon name='chevron-left' />}
        onClick={() => onStep(-1)}
      />
      <IconButton
        size='small'
        variant='subtle'
        label='Forward'
        icon={<Icon name='chevron-right' />}
        onClick={() => onStep(1)}
      />
    </div>
    <Popover
      content={(close) => (
        <DateInput
          aria-label='Go to date'
          value={dateText(day)}
          onChange={(v) => {
            const next: number | null = dayOf(v)
            // while the year is being typed
            if (next !== null && v! >= '1900') onDay(next)
          }}
          onKeyDown={(e) => e.key == 'Enter' && close()}
        />
      )}
    >
      <Button variant='subtle' aria-label={`${title}, go to date`}>
        <span className='text-base font-semibold text-fg'>{title}</span>
      </Button>
    </Popover>
    <span aria-live='polite' className='sr-only'>
      {title}
    </span>
    {loading && <Spinner size='small' />}
    <div className='ml-auto flex flex-wrap items-center gap-2'>
      {actions}
      {views.length > 1 && (
        <div role='group' aria-label='View' className='flex gap-1'>
          {views.map((v) => (
            <Button
              key={v.value}
              size='small'
              variant={v.value == view ? 'primary' : 'secondary'}
              aria-pressed={v.value == view}
              onClick={() => onView(v.value)}
            >
              {v.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  </div>
)

/** the categories; a click hides or shows the entries */
export const Legend: React.FC<{
  categories: CalendarCategory[]
  hidden: unknown[]
  onHidden: (hidden: unknown[]) => void
}> = ({ categories, hidden, onHidden }) => (
  <div role='group' aria-label='Categories' className='flex shrink-0 flex-wrap gap-x-3 gap-y-1'>
    {categories.map((c, i) => {
      const off: boolean = hidden.some((h) => sameCategory(h, c.value))
      return (
        <button
          key={String(c.value)}
          type='button'
          aria-pressed={!off}
          title={off ? 'Show' : 'Hide'}
          onClick={() =>
            onHidden(off ? hidden.filter((h) => !sameCategory(h, c.value)) : [...hidden, c.value])
          }
          className={cx(
            'flex cursor-pointer items-center gap-1.5 rounded-control border-0 bg-transparent px-1 py-0.5 text-xs text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus',
            off && 'line-through opacity-60',
          )}
        >
          <span
            className='size-2.5 shrink-0 rounded-full border'
            style={{
              borderColor: chartColor(c.color, i),
              background: off ? undefined : chartColor(c.color, i),
            }}
          />
          {c.icon && <Icon name={c.icon} size='small' />}
          {c.label}
        </button>
      )
    })}
  </div>
)

export const labelOf = (e: Entry, locale: string | undefined, extra?: string): string =>
  [e.item.title, describeTime(e, locale), e.categoryLabel, e.item.description, extra]
    .filter(Boolean)
    .join(', ')

interface EntryBoxProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  entry: Entry
  locale?: string
  helpId: string
  /** time or other short text before the title */
  prefix?: string
  children?: React.ReactNode
  clickable: boolean
  movable: boolean
  moving: boolean
  conflict?: boolean
  /** the entry goes on outside of the visible time */
  before?: boolean
  after?: boolean
  /** where the length can be changed */
  resize?: 'x' | 'y' | null
  onResize?: (e: React.PointerEvent, edge: 'start' | 'end') => void
  /** title below the time */
  stacked?: boolean
}

export const EntryBox: React.FC<EntryBoxProps> = ({
  entry,
  locale,
  helpId,
  prefix,
  children,
  clickable,
  movable,
  moving,
  conflict,
  before,
  after,
  resize,
  onResize,
  stacked,
  className,
  style,
  ...props
}) => (
  <div
    {...props}
    role='button'
    aria-label={labelOf(entry, locale, conflict ? 'overlaps with another entry' : undefined)}
    aria-describedby={helpId}
    title={labelOf(entry, locale, conflict ? 'overlaps' : undefined)}
    className={cx(
      'UShell_calendar-entry group absolute flex min-w-0 select-none overflow-hidden border px-1.5 text-xs leading-[1.375rem] text-fg outline-none focus-visible:ushell-focus',
      !before && 'rounded-l-control',
      !after && 'rounded-r-control',
      movable ? 'cursor-grab' : clickable ? 'cursor-pointer' : 'cursor-default',
      moving && 'z-30 cursor-grabbing opacity-90 shadow-overlay ring-2 ring-primary',
      conflict && !moving && 'ring-1 ring-danger',
      className,
    )}
    style={{
      background: `color-mix(in srgb, ${entry.color} 20%, var(--us-surface))`,
      borderColor: `color-mix(in srgb, ${entry.color} 45%, var(--us-surface))`,
      // no classes: the style sheet of a module would win
      borderLeftWidth: before ? 1 : 3,
      ...(before ? {} : { borderLeftColor: entry.color }),
      ...style,
    }}
  >
    <span
      className={cx(
        'flex min-w-0 flex-1 gap-x-1',
        stacked ? 'flex-col leading-snug' : 'items-center',
      )}
    >
      {children ?? (
        <>
          {conflict && <Icon name='triangle-alert' size='small' className='shrink-0 text-danger' />}
          {entry.icon && !stacked && <Icon name={entry.icon} size='small' className='shrink-0' />}
          {prefix && <span className='shrink-0 truncate text-fg-muted tabular-nums'>{prefix}</span>}
          <span className={cx('min-w-0 truncate', stacked && 'font-medium')}>
            {entry.item.title}
          </span>
        </>
      )}
    </span>
    {resize && !before && <Edge edge='start' axis={resize} onResize={onResize} />}
    {resize && !after && <Edge edge='end' axis={resize} onResize={onResize} />}
  </div>
)

const Edge: React.FC<{
  edge: 'start' | 'end'
  axis: 'x' | 'y'
  onResize?: (e: React.PointerEvent, edge: 'start' | 'end') => void
}> = ({ edge, axis, onResize }) => (
  <span
    data-edge={edge}
    onPointerDown={(e) => onResize?.(e, edge)}
    className={cx(
      'absolute',
      axis == 'x' ? 'inset-y-0 w-1.5 cursor-ew-resize' : 'inset-x-0 h-1.5 cursor-ns-resize',
      axis == 'x'
        ? edge == 'start'
          ? 'left-0'
          : 'right-0'
        : edge == 'start'
          ? 'top-0'
          : 'bottom-0',
    )}
  />
)

/** background of days off and blocked times */
export const shadeStyle = (kind: Shade['kind']): React.CSSProperties =>
  kind == 'blocked'
    ? {
        backgroundImage:
          'repeating-linear-gradient(45deg, transparent 0 5px, color-mix(in srgb, var(--us-fg) 14%, transparent) 5px 6px)',
      }
    : { background: 'color-mix(in srgb, var(--us-fg) 5%, transparent)' }

export const isWeekend = (weekday: number): boolean => weekday == 0 || weekday == 6
