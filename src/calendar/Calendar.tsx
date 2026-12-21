import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Button from '../controls/Button'
import { cx } from '../controls/controlStyles'
import { EmptyState } from '../controls/LayoutBits'
import Popover from '../controls/Popover'
import Icon from '../icons/Icon'
import {
  CalendarCategory,
  CalendarChange,
  CalendarDate,
  CalendarItem,
  CalendarRange,
  CalendarSlot,
  CalendarSpecialTime,
  CalendarView,
  DAY,
  Entry,
  Shade,
  addMonths,
  changeOf,
  dateText,
  dateTimeText,
  dayOf,
  daysOfView,
  describeTime,
  formatClock,
  formatDay,
  formatDays,
  isBar,
  layoutBars,
  layoutDay,
  monthOf,
  sameCategory,
  startOfMonth,
  toEntries,
  toShades,
  today,
  weekNumberOf,
  weekdayOf,
} from './calendarModel'
import {
  CalendarToolbar,
  EntryBox,
  Legend,
  isWeekend,
  labelOf,
  shadeStyle,
  useNow,
} from './CalendarParts'
import { EditMode, Place, Selection, useEntryEditing } from './useEntryEditing'

export interface CalendarBaseProps<T = any> {
  items: CalendarItem<T>[]
  /** colors, icons and the legend */
  categories?: CalendarCategory[]
  /** shows the categories above; a click hides their entries (default true when there are categories) */
  legend?: boolean
  /** holidays and blocked times */
  specialTimes?: CalendarSpecialTime[]
  /** the day that decides what is shown (default today) */
  date?: CalendarDate | null
  defaultDate?: CalendarDate | null
  onDateChange?: (date: string) => void
  /** at the start and when other days are shown: load the items of these days */
  onRangeChange?: (range: CalendarRange) => void
  /** first day of the week: 1 Monday (default), 0 Sunday, 6 Saturday */
  weekStart?: 0 | 1 | 6
  /** click or Enter on an entry */
  onItemClick?: (item: CalendarItem<T>) => void
  /** an entry was moved or its length changed: save it and pass the new items (`applyCalendarChange`) */
  onChange?: (change: CalendarChange<T>) => void
  /** false: the entry cannot be moved; with `change`: it cannot go there */
  canChange?: (item: CalendarItem<T>, change?: CalendarChange<T>) => boolean
  /** a free time was clicked or marked */
  onCreate?: (slot: CalendarSlot) => void
  /** nothing can be moved or created; entries can still be opened */
  readOnly?: boolean
  /** own content of an entry */
  renderItem?: (item: CalendarItem<T>) => React.ReactNode
  /** buttons in the toolbar */
  actions?: React.ReactNode
  /** false: without toolbar, e.g. for a small preview */
  toolbar?: boolean
  loading?: boolean
  locale?: string
  'aria-label'?: string
  className?: string
}

export interface CalendarProps<T = any> extends CalendarBaseProps<T> {
  view?: CalendarView
  /** default 'month' */
  defaultView?: CalendarView
  onViewChange?: (view: CalendarView) => void
  /** the views to choose from (default all) */
  views?: CalendarView[]
  /** false: only Monday to Friday (default true) */
  weekends?: boolean
  /** ISO weeks in the month (default true) */
  weekNumbers?: boolean
  /** visible hours of week and day (default 0 to 24); earlier and later entries extend it */
  hours?: { from: number; to: number }
  /** other hours have a darker background */
  workingHours?: { from: number; to: number }
  /** steps when moving, in minutes (default 15) */
  snapMinutes?: number
}

const viewLabels: { [v in CalendarView]: string } = {
  month: 'Month',
  week: 'Week',
  day: 'Day',
  agenda: 'Agenda',
}
const allViews: CalendarView[] = ['month', 'week', 'day', 'agenda']
const none: any[] = []
/** height of an hour and of a bar in pixels */
const hourHeight = 48
const barHeight = 26

/** controlled or own state of the shown day, and the message about the visible range */
export function useCalendarDate(
  p: Pick<CalendarBaseProps, 'date' | 'defaultDate' | 'onDateChange'>,
): [number, (day: number) => void] {
  const [own, setOwn] = useState<number>(() => dayOf(p.defaultDate) ?? today())
  const day: number = dayOf(p.date) ?? own
  return [
    day,
    (next) => {
      setOwn(next)
      if (next != day) p.onDateChange?.(dateText(next))
    },
  ]
}
export function useRangeChange(
  first: number,
  last: number,
  onRangeChange: ((range: CalendarRange) => void) | undefined,
): void {
  const callback = useRef(onRangeChange)
  callback.current = onRangeChange
  useEffect(
    () => callback.current?.({ start: dateText(first), end: dateText(last) }),
    [first, last],
  )
}

/**
 * Calendar with the views month, week, day and agenda. It never changes the items: it reports what the user
 * wants and shows what it gets. For a data source use DataSourceCalendar, for "who is busy when" Timeline.
 *
 * Keyboard: arrows go from entry to entry, Space picks one up, arrows move it, Shift + arrows change the end.
 *
 * @example
 * <Calendar items={[{ id: 1, title: 'Holiday', start: '2026-12-24', end: '2026-12-31' }]}
 *   onChange={(c) => setItems(items.map((i) => (i == c.item ? applyCalendarChange(c) : i)))} />
 */
function Calendar<T = any>(props: CalendarProps<T>) {
  const {
    items,
    categories = none,
    legend = true,
    specialTimes = none,
    weekStart = 1,
    weekends = true,
    views = allViews,
    readOnly = false,
    snapMinutes = 15,
    canChange,
    onChange,
    onItemClick,
    toolbar = true,
    loading,
    locale,
  } = props
  const root = useRef<HTMLDivElement>(null)
  const helpId: string = useId()
  const [day, setDay] = useCalendarDate(props)
  const [ownView, setOwnView] = useState<CalendarView>(props.defaultView ?? views[0] ?? 'month')
  const view: CalendarView = props.view ?? ownView
  const setView = (v: CalendarView) => {
    setOwnView(v)
    if (v != view) props.onViewChange?.(v)
  }
  const { first, last } = daysOfView(view, day, weekStart)
  useRangeChange(first, last, props.onRangeChange)
  const days: number[] = useMemo(
    () =>
      Array.from({ length: last - first + 1 }, (_, i) => first + i).filter(
        (d) => weekends || first == last || !isWeekend(weekdayOf(d)),
      ),
    [first, last, weekends],
  )

  // ---------------------------------------------------------------- entries
  const [hidden, setHidden] = useState<unknown[]>([])
  const entries: Entry<T>[] = useMemo(
    () =>
      toEntries(items, categories).filter(
        (e) => !hidden.some((h) => sameCategory(h, e.item.category)),
      ),
    [items, categories, hidden],
  )
  const shades: Shade[] = useMemo(
    () => toShades(specialTimes).filter((s) => s.row === null),
    [specialTimes],
  )
  const holidayOf = (d: number): Shade | undefined =>
    shades.find((s) => s.start <= d * DAY && s.end >= (d + 1) * DAY)

  const editable: boolean = !readOnly && !!onChange
  const canEdit = (e: Entry<T>): boolean =>
    editable && !e.item.readOnly && (canChange?.(e.item) ?? true)
  const report = (e: Entry<T>, next: { start: number; end: number }, mode: EditMode) =>
    changeOf(e, next.start, next.end, mode == 'move' ? 'move' : 'resize')
  const select = (s: Selection) =>
    props.onCreate?.({
      allDay: s.allDay,
      start: s.allDay ? dateText(s.start / DAY) : dateTimeText(s.start),
      end: s.allDay ? dateText(s.end / DAY - 1) : dateTimeText(s.end),
    })
  const timed: boolean = view == 'week' || view == 'day'
  const editing = useEntryEditing({
    entries,
    root,
    snap: snapMinutes,
    locate: (x, y) => locate(root.current, x, y),
    canEdit,
    accepts: (e, d, mode) => canChange?.(e.item, report(e, d, mode)) ?? true,
    commit: (e, d, mode) => onChange?.(report(e, d, mode)),
    onSelect: !readOnly && props.onCreate ? select : undefined,
    onOpen: onItemClick ? (e) => onItemClick(e.item) : undefined,
    step: (key, e) => {
      const x: number = key == 'ArrowLeft' ? -1 : key == 'ArrowRight' ? 1 : 0
      const y: number = key == 'ArrowUp' ? -1 : key == 'ArrowDown' ? 1 : 0
      if (x) return { minutes: x * DAY }
      if (y) return timed ? { minutes: e.allDay ? 0 : y * snapMinutes } : { minutes: y * 7 * DAY }
      return null
    },
    describe: (e, d) => describeTime({ ...e, ...d }, locale),
    follow: (d) => (d < first || d > last) && setDay(d),
  })
  const { shown } = editing

  const step = (direction: -1 | 1) =>
    setDay(
      view == 'month' || view == 'agenda'
        ? addMonths(startOfMonth(day), direction)
        : day + direction * (view == 'week' ? 7 : 1),
    )
  const openDay = views.includes('day')
    ? (d: number) => {
        setDay(d)
        setView('day')
      }
    : undefined

  const title: string =
    view == 'month' || view == 'agenda'
      ? formatDay(day, locale, { month: 'long', year: 'numeric' })
      : view == 'day'
        ? formatDay(day, locale, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : formatDays(days[0], days[days.length - 1], locale, {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })

  const entryOf = (e: Entry<T>, isFirst: boolean) => ({
    ...editing.entryProps(e, isFirst),
    entry: e,
    locale,
    helpId,
    clickable: !!onItemClick,
    movable: canEdit(e),
    moving: editing.isMoving(e),
    children: props.renderItem?.(e.item),
    onResize: (ev: React.PointerEvent, edge: 'start' | 'end') => editing.startDrag(ev, e, edge),
  })
  const shared: ViewProps<T> = {
    ...props,
    days,
    entries: shown,
    shades,
    holidayOf,
    editing,
    entryOf,
    openDay,
    canCreate: !readOnly && !!props.onCreate,
  }

  return (
    <div
      ref={root}
      role='group'
      aria-label={props['aria-label'] ?? 'Calendar'}
      aria-busy={loading || undefined}
      className={cx('UShell_Calendar flex h-full min-h-0 flex-col gap-2 text-fg', props.className)}
    >
      <span id={helpId} hidden>
        {editable
          ? 'Arrow keys go to other entries. Space picks the entry up.'
          : 'Arrow keys go to other entries.'}
      </span>
      <span role='status' className='sr-only'>
        {editing.message}
      </span>
      {toolbar && (
        <CalendarToolbar
          title={view == 'week' ? `${title} · Week ${weekNumberOf(first)}` : title}
          day={day}
          onDay={setDay}
          onStep={step}
          view={view}
          views={views.map((v) => ({ value: v, label: viewLabels[v] }))}
          onView={setView}
          loading={loading}
          actions={props.actions}
        />
      )}
      {legend && categories.length > 0 && (
        <Legend categories={categories} hidden={hidden} onHidden={setHidden} />
      )}
      {view == 'month' ? (
        <MonthView {...shared} month={monthOf(day)} current={day} onDay={setDay} />
      ) : view == 'agenda' ? (
        <AgendaView {...shared} />
      ) : (
        <TimeView {...shared} />
      )}
    </div>
  )
}

interface ViewProps<T> extends CalendarProps<T> {
  days: number[]
  entries: Entry<T>[]
  shades: Shade[]
  holidayOf: (day: number) => Shade | undefined
  editing: ReturnType<typeof useEntryEditing>
  entryOf: (e: Entry<T>, first: boolean) => any
  openDay?: (day: number) => void
  canCreate: boolean
}

/** the point below the mouse: areas with `data-days` (days of the columns) and `data-minutes` (from,to) */
function locate(root: HTMLElement | null, x: number, y: number): Place | null {
  const areas: HTMLElement[] = Array.from(root?.querySelectorAll<HTMLElement>('[data-days]') ?? [])
  if (areas.length == 0) return null
  // outside: the nearest area
  const distance = (el: HTMLElement): number => {
    const r: DOMRect = el.getBoundingClientRect()
    return Math.max(r.top - y, y - r.bottom, 0)
  }
  // the all-day row lies above the scrolled hours
  const area: HTMLElement = areas.reduce((a, b) => (distance(b) < distance(a) ? b : a))
  const rect: DOMRect = area.getBoundingClientRect()
  const days: number[] = area.dataset.days!.split(',').map(Number)
  const column: number = Math.floor(((x - rect.left) / (rect.width || 1)) * days.length)
  const day: number = days[Math.max(0, Math.min(days.length - 1, column))]
  if (!area.dataset.minutes) return { day, minute: null }
  const [from, to] = area.dataset.minutes.split(',').map(Number)
  const minute: number = from + ((y - rect.top) / (rect.height || 1)) * (to - from)
  return { day, minute: Math.max(from, Math.min(to, minute)) }
}

// ------------------------------------------------------------------ month

function MonthView<T>({
  days,
  entries,
  shades,
  holidayOf,
  editing,
  entryOf,
  openDay,
  canCreate,
  weekends = true,
  weekNumbers = true,
  locale,
  month,
  current,
  onDay,
}: ViewProps<T> & { month: number; current: number; onDay: (day: number) => void }) {
  const size: number = weekends ? 7 : 5
  const weeks: number[][] = []
  for (let i = 0; i < days.length; i += size) weeks.push(days.slice(i, i + size))
  const now: number = today()

  // as many entries as fit into a week
  const body = useRef<HTMLDivElement>(null)
  const [lanes, setLanes] = useState(3)
  useLayoutEffect(() => {
    if (!body.current || typeof ResizeObserver == 'undefined') return
    const measure = () => {
      const height: number = (body.current?.clientHeight ?? 0) / weeks.length
      setLanes(Math.max(2, Math.floor((height - 30) / barHeight) - 1))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(body.current)
    return () => observer.disconnect()
  }, [weeks.length])

  const [cursor, setCursor] = useState(current)
  const moved = useRef(false)
  useEffect(() => setCursor(current), [current])
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    body.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus()
  })
  const active: number = days.includes(cursor)
    ? cursor
    : (days.find((d) => monthOf(d) == month) ?? days[0])
  function onDayKey(e: React.KeyboardEvent, d: number) {
    const by: { [key: string]: number } = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      PageUp: addMonths(d, -1) - d,
      PageDown: addMonths(d, 1) - d,
    }
    if (e.key == 'Enter' || e.key == ' ') {
      e.preventDefault()
      if (canCreate) editing.selectDay(d)
      else openDay?.(d)
      return
    }
    if (!(e.key in by)) return
    e.preventDefault()
    let next: number = d + by[e.key]
    while (!weekends && isWeekend(weekdayOf(next))) next += by[e.key] < 0 ? -1 : 1
    moved.current = true
    setCursor(next)
    if (!days.includes(next) || monthOf(next) != month) onDay(next)
  }
  const { selection } = editing
  const selected = (d: number): boolean =>
    !!selection && selection.start < (d + 1) * DAY && selection.end > d * DAY
  const firstShown: string | undefined = entries.find(
    (e) => e.end > days[0] * DAY && e.start < (days[days.length - 1] + 1) * DAY,
  )?.id
  const gutter: string = weekNumbers ? 'pl-7' : ''

  return (
    <div
      className='flex min-h-0 flex-1 flex-col overflow-auto rounded-panel border border-border bg-surface'
      data-scroll
    >
      <div
        className={cx(
          'sticky top-0 z-40 flex shrink-0 border-b border-border bg-surface-sunken',
          gutter,
        )}
      >
        {weeks[0].map((d) => (
          <div key={d} className='flex-1 px-2 py-1 text-center text-xs font-semibold text-fg-muted'>
            {formatDay(d, locale, { weekday: 'short' })}
          </div>
        ))}
      </div>
      <div ref={body} className='flex min-h-0 min-w-[36rem] flex-1 flex-col'>
        {weeks.map((week) => {
          const bars = layoutBars(entries, week)
          // the line of "+1 more" shows the entry itself
          const fits: number = bars.every((b) => b.lane <= lanes) ? lanes + 1 : lanes
          return (
            <div
              key={week[0]}
              className={cx('relative flex flex-1 border-b border-border last:border-b-0', gutter)}
              style={{ minHeight: 30 + 3 * barHeight }}
            >
              {weekNumbers && (
                <span
                  title={`Week ${weekNumberOf(week[0])}`}
                  className='absolute inset-y-0 left-0 w-7 border-r border-border bg-surface-sunken pt-1.5 text-center text-[0.6875rem] text-fg-subtle'
                >
                  {weekNumberOf(week[0])}
                </span>
              )}
              <div className='relative flex min-w-0 flex-1' data-days={week.join()}>
                {week.map((d) => {
                  const holiday: Shade | undefined = holidayOf(d)
                  const count: number = bars.filter(
                    (b) => week[b.from] <= d && week[b.to] >= d,
                  ).length
                  return (
                    <div
                      key={d}
                      data-day={d}
                      role='button'
                      tabIndex={d == active ? 0 : -1}
                      aria-label={[
                        formatDay(d, locale, { weekday: 'long', day: 'numeric', month: 'long' }),
                        holiday?.label,
                        `${count} ${count == 1 ? 'entry' : 'entries'}`,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                      aria-current={d == now ? 'date' : undefined}
                      onFocus={() => setCursor(d)}
                      onKeyDown={(e) => onDayKey(e, d)}
                      onPointerDown={editing.startSelection}
                      onClick={editing.clickAt}
                      style={
                        holiday
                          ? shadeStyle(holiday.kind)
                          : isWeekend(weekdayOf(d))
                            ? shadeStyle('holiday')
                            : undefined
                      }
                      className={cx(
                        'min-w-0 flex-1 border-l border-border outline-none first:border-l-0 focus-visible:ushell-focus',
                        canCreate && 'cursor-pointer',
                        selected(d) && 'ring-2 ring-inset ring-primary',
                      )}
                    />
                  )
                })}
                <div className='pointer-events-none absolute inset-0'>
                  {week.map((d, i) => {
                    const holiday: Shade | undefined = holidayOf(d)
                    const number = (
                      <span
                        className={cx(
                          'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs',
                          d == now
                            ? 'bg-primary font-semibold text-primary-fg'
                            : monthOf(d) == month
                              ? 'text-fg'
                              : 'text-fg-subtle',
                        )}
                      >
                        {formatDay(d, 'en', { day: 'numeric' })}
                      </span>
                    )
                    const more = bars.filter((b) => b.from <= i && b.to >= i && b.lane >= fits)
                    const width = `${100 / size}%`
                    const left = `${(i * 100) / size}%`
                    return (
                      <React.Fragment key={d}>
                        <div
                          className='absolute top-1 flex items-center justify-between gap-1 px-1'
                          style={{ left, width }}
                        >
                          {openDay ? (
                            <button
                              type='button'
                              tabIndex={-1}
                              aria-label={`Show ${formatDay(d, locale, { day: 'numeric', month: 'long' })}`}
                              onClick={() => openDay(d)}
                              className='pointer-events-auto cursor-pointer rounded-full border-0 bg-transparent p-0 hover:bg-hover'
                            >
                              {number}
                            </button>
                          ) : (
                            number
                          )}
                          {holiday?.label && (
                            <span
                              title={holiday.label}
                              className='truncate text-[0.6875rem] text-fg-muted'
                            >
                              {holiday.label}
                            </span>
                          )}
                        </div>
                        {more.length > 0 && (
                          <div
                            className='pointer-events-auto absolute px-1'
                            style={{ left, width, top: 28 + lanes * barHeight }}
                          >
                            <Popover
                              content={
                                <div className='flex w-64 flex-col gap-1'>
                                  <strong className='text-sm'>
                                    {formatDay(d, locale, {
                                      weekday: 'long',
                                      day: 'numeric',
                                      month: 'long',
                                    })}
                                  </strong>
                                  {bars
                                    .filter((b) => b.from <= i && b.to >= i)
                                    .map((b) => (
                                      <AgendaEntry
                                        key={b.entry.id}
                                        entry={b.entry}
                                        locale={locale}
                                        onOpen={entryOf(b.entry, false).onClick}
                                      />
                                    ))}
                                </div>
                              }
                            >
                              <button
                                type='button'
                                className='w-full cursor-pointer truncate rounded-control border-0 bg-transparent px-1 text-left text-xs text-fg-muted outline-none hover:bg-hover hover:text-fg focus-visible:ushell-focus'
                              >
                                +{more.length} more
                              </button>
                            </Popover>
                          </div>
                        )}
                      </React.Fragment>
                    )
                  })}
                  {bars
                    .filter((b) => b.lane < fits)
                    .map((b) => {
                      const e: Entry<T> = b.entry
                      return (
                        <EntryBox
                          key={e.id}
                          {...entryOf(e, e.id == firstShown)}
                          prefix={e.allDay || b.before ? undefined : formatClock(e.start, locale)}
                          before={b.before}
                          after={b.after}
                          resize={e.allDay && editing.canEdit(e) ? 'x' : null}
                          className='pointer-events-auto'
                          style={{
                            left: `calc(${(b.from * 100) / size}% + ${b.before ? 0 : 3}px)`,
                            width: `calc(${((b.to - b.from + 1) * 100) / size}% - ${(b.before ? 0 : 3) + (b.after ? 0 : 3)}px)`,
                            top: 28 + b.lane * barHeight,
                            height: barHeight - 2,
                          }}
                        />
                      )
                    })}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ week and day

function TimeView<T>({
  days,
  entries,
  shades,
  holidayOf,
  editing,
  entryOf,
  openDay,
  canCreate,
  hours,
  workingHours,
  locale,
}: ViewProps<T>) {
  const scroller = useRef<HTMLDivElement>(null)
  const now: number = useNow()
  const first: number = days[0] * DAY
  const last: number = (days[days.length - 1] + 1) * DAY
  const visible: Entry<T>[] = entries.filter((e) => e.end > first && e.start < last)
  const bars = layoutBars(visible.filter(isBar), days)
  const timed: Entry<T>[] = visible.filter((e) => !isBar(e))
  const lanes: number = Math.max(1, ...bars.map((b) => b.lane + 1))
  const columns = days.map((d) => layoutDay(timed, d))
  // entries outside of the hours are not hidden
  const all = columns.flat()
  const from: number = Math.min(
    (hours?.from ?? 0) * 60,
    ...all.map((b) => Math.floor(b.from / 60) * 60),
  )
  const to: number = Math.max((hours?.to ?? 24) * 60, ...all.map((b) => Math.ceil(b.to / 60) * 60))
  const top = (minute: number): number => ((minute - from) / 60) * hourHeight
  const height: number = top(to)
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = top((workingHours?.from ?? 8) * 60 - 30)
  }, [from])
  const firstShown: string | undefined = visible[0]?.id
  const { selection } = editing
  const grid: React.CSSProperties = {
    gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(${days.length > 1 ? '6rem' : '0'}, 1fr))`,
  }

  return (
    <div
      ref={scroller}
      data-scroll
      className='min-h-0 flex-1 overflow-auto rounded-panel border border-border bg-surface'
    >
      <div
        className='sticky top-0 z-40 border-b border-border-strong bg-surface'
        style={{ minWidth: 'fit-content' }}
      >
        <div className='grid' style={grid}>
          <span className='sticky left-0 z-10 bg-surface' />
          {days.map((d) => {
            const isToday: boolean = d == today()
            const label = (
              <>
                {formatDay(d, locale, { weekday: 'short' })}{' '}
                <span className={cx('text-base', isToday ? 'font-bold' : 'text-fg')}>
                  {formatDay(d, 'en', { day: 'numeric' })}
                </span>
              </>
            )
            return (
              <div
                key={d}
                className={cx(
                  'flex min-w-0 flex-col items-center border-l border-border px-1 pt-1 text-xs',
                  isToday ? 'text-primary-text' : 'text-fg-muted',
                )}
                aria-current={isToday ? 'date' : undefined}
              >
                {openDay && days.length > 1 ? (
                  <button
                    type='button'
                    onClick={() => openDay(d)}
                    aria-label={`Show ${formatDay(d, locale, { weekday: 'long', day: 'numeric', month: 'long' })}`}
                    className='cursor-pointer rounded-control border-0 bg-transparent px-1 text-inherit outline-none hover:bg-hover focus-visible:ushell-focus'
                  >
                    {label}
                  </button>
                ) : (
                  <span>{label}</span>
                )}
                {holidayOf(d)?.label && (
                  <span className='max-w-full truncate text-fg-muted'>{holidayOf(d)!.label}</span>
                )}
              </div>
            )
          })}
        </div>
        <div className='grid' style={grid}>
          <span className='sticky left-0 z-10 bg-surface pt-1 pr-1 text-right text-[0.6875rem] text-fg-subtle'>
            All day
          </span>
          <div
            className='relative flex'
            data-days={days.join()}
            style={{ gridColumn: `2 / span ${days.length}`, height: lanes * barHeight + 4 }}
          >
            {days.map((d) => (
              <div
                key={d}
                data-day={d}
                role={canCreate ? 'button' : undefined}
                aria-label={
                  canCreate
                    ? `New all-day entry, ${formatDay(d, locale, { weekday: 'long', day: 'numeric', month: 'long' })}`
                    : undefined
                }
                tabIndex={canCreate ? 0 : undefined}
                onKeyDown={(e) => {
                  if (!canCreate || (e.key != 'Enter' && e.key != ' ')) return
                  e.preventDefault()
                  editing.selectDay(d)
                }}
                onPointerDown={editing.startSelection}
                onClick={editing.clickAt}
                style={
                  isWeekend(weekdayOf(d)) || holidayOf(d)
                    ? shadeStyle(holidayOf(d)?.kind ?? 'holiday')
                    : undefined
                }
                className={cx(
                  'min-w-0 flex-1 border-l border-border outline-none focus-visible:ushell-focus',
                  canCreate && 'cursor-pointer',
                  selection?.allDay &&
                    selection.start < (d + 1) * DAY &&
                    selection.end > d * DAY &&
                    'ring-2 ring-inset ring-primary',
                )}
              />
            ))}
            {bars.map((b) => (
              <EntryBox
                key={b.entry.id}
                {...entryOf(b.entry, b.entry.id == firstShown)}
                before={b.before}
                after={b.after}
                resize={b.entry.allDay && editing.canEdit(b.entry) ? 'x' : null}
                style={{
                  left: `calc(${(b.from * 100) / days.length}% + 3px)`,
                  width: `calc(${((b.to - b.from + 1) * 100) / days.length}% - 6px)`,
                  top: 2 + b.lane * barHeight,
                  height: barHeight - 2,
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className='relative grid' style={{ ...grid, height, minWidth: 'fit-content' }}>
        <div className='sticky left-0 z-[35] bg-surface'>
          {Array.from({ length: (to - from) / 60 }, (_, i) => from + i * 60).map(
            (m) =>
              m > from && (
                <span
                  key={m}
                  className='absolute right-1 -translate-y-1/2 text-[0.6875rem] text-fg-subtle tabular-nums'
                  style={{ top: top(m) }}
                >
                  {formatClock(m, locale)}
                </span>
              ),
          )}
        </div>
        <div
          className='relative flex'
          data-days={days.join()}
          data-minutes={`${from},${to}`}
          data-times
          onPointerDown={editing.startSelection}
          onClick={editing.clickAt}
          style={{
            gridColumn: `2 / span ${days.length}`,
            backgroundImage:
              'linear-gradient(var(--us-border) 1px, transparent 1px), linear-gradient(color-mix(in srgb, var(--us-border) 45%, transparent) 1px, transparent 1px)',
            backgroundSize: `100% ${hourHeight}px, 100% ${hourHeight / 2}px`,
          }}
        >
          {days.map((d, i) => {
            const start: number = d * DAY
            const off: boolean = isWeekend(weekdayOf(d)) || !!holidayOf(d)
            const band = (a: number, b: number, kind: Shade['kind'], key: string, label?: string) =>
              b > a && (
                <div
                  key={key}
                  title={label}
                  className='absolute inset-x-0 truncate px-1 text-xs text-fg-muted'
                  style={{ ...shadeStyle(kind), top: top(a), height: top(b) - top(a) }}
                >
                  {label}
                </div>
              )
            return (
              <div
                key={d}
                className={cx(
                  'relative min-w-0 flex-1 border-l border-border',
                  canCreate && 'cursor-cell',
                )}
              >
                {off && band(from, to, holidayOf(d)?.kind ?? 'holiday', 'off')}
                {!off &&
                  workingHours && [
                    band(from, Math.max(from, workingHours.from * 60), 'holiday', 'before'),
                    band(Math.min(to, workingHours.to * 60), to, 'holiday', 'after'),
                  ]}
                {shades
                  .filter((s) => s.start < start + DAY && s.end > start && s != holidayOf(d))
                  .map((s, n) =>
                    band(
                      Math.max(from, s.start - start),
                      Math.min(to, s.end - start),
                      s.kind,
                      'shade' + n,
                      s.label,
                    ),
                  )}
                {selection &&
                  !selection.allDay &&
                  selection.start >= start &&
                  selection.start < start + DAY && (
                    <div
                      className='pointer-events-none absolute inset-x-1 z-20 rounded-control border border-primary bg-primary-subtle px-1.5 text-xs text-fg'
                      style={{
                        top: top(selection.start - start),
                        height: top(selection.end - start) - top(selection.start - start),
                      }}
                    >
                      {formatClock(selection.start, locale)} – {formatClock(selection.end, locale)}
                    </div>
                  )}
                {columns[i].map((b) => {
                  const e: Entry<T> = b.entry
                  const h: number = top(b.to) - top(b.from)
                  const clock = `${formatClock(e.start, locale)}${e.hasEnd ? ` – ${formatClock(e.end, locale)}` : ''}`
                  return (
                    <EntryBox
                      key={e.id}
                      {...entryOf(e, e.id == firstShown)}
                      prefix={h < 36 ? formatClock(e.start, locale) : clock}
                      stacked={h >= 36}
                      resize={editing.canEdit(e) ? 'y' : null}
                      style={{
                        top: top(b.from) + 1,
                        height: h - 2,
                        left: `calc(${(b.column * 100) / b.columns}% + 2px)`,
                        width: `calc(${100 / b.columns}% - 6px)`,
                      }}
                    />
                  )
                })}
                {now >= start && now < start + DAY && (
                  <div
                    aria-hidden='true'
                    className='pointer-events-none absolute inset-x-0 z-20 border-t-2 border-danger'
                    style={{ top: top(now - start) }}
                  >
                    <span className='absolute -top-[5px] -left-1 size-2 rounded-full bg-danger' />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ agenda

const AgendaEntry: React.FC<{
  entry: Entry
  locale?: string
  onOpen?: (e: any) => void
  children?: React.ReactNode
  time?: string
}> = ({ entry: e, locale, onOpen, time, children }) => (
  <div
    role='button'
    tabIndex={0}
    aria-label={labelOf(e, locale)}
    onClick={onOpen}
    onKeyDown={(ev) => {
      if (ev.key != 'Enter' && ev.key != ' ') return
      ev.preventDefault()
      onOpen?.(ev)
    }}
    className='flex min-w-0 cursor-pointer items-baseline gap-3 rounded-control px-2 py-1 text-sm outline-none hover:bg-hover focus-visible:ushell-focus'
  >
    <span className='size-2.5 shrink-0 self-center rounded-full' style={{ background: e.color }} />
    <span className='w-24 shrink-0 text-xs text-fg-muted tabular-nums'>
      {time ??
        (e.allDay
          ? 'All day'
          : `${formatClock(e.start, locale)}${e.hasEnd ? ` – ${formatClock(e.end, locale)}` : ''}`)}
    </span>
    <span className='flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2'>
      {children ?? (
        <>
          {e.icon && <Icon name={e.icon} size='small' className='self-center' />}
          <span className='min-w-0 break-words text-fg'>{e.item.title}</span>
          {e.item.description && (
            <span className='text-xs text-fg-muted'>{e.item.description}</span>
          )}
        </>
      )}
    </span>
  </div>
)

function AgendaView<T>({
  days,
  entries,
  holidayOf,
  locale,
  onItemClick,
  renderItem,
  loading,
  canCreate,
  editing,
}: ViewProps<T>) {
  const now: number = today()
  const list = days
    .map((d) => ({ d, own: entries.filter((e) => e.start < (d + 1) * DAY && e.end > d * DAY) }))
    .filter(({ d, own }) => own.length > 0 || holidayOf(d)?.label)
  return (
    <div className='min-h-0 flex-1 overflow-auto rounded-panel border border-border bg-surface'>
      {list.length == 0 && !loading && <EmptyState title='No entries in this month' />}
      {list.map(({ d, own }) => (
        <section
          key={d}
          aria-label={formatDay(d, locale, { weekday: 'long', day: 'numeric', month: 'long' })}
          className='flex flex-col gap-x-4 border-b border-border px-3 py-2 last:border-b-0 sm:flex-row'
        >
          <div
            className={cx(
              'flex w-40 shrink-0 items-start gap-1 pt-1 text-sm',
              d == now ? 'font-semibold text-primary-text' : 'text-fg-muted',
            )}
          >
            <span>
              {formatDay(d, locale, { weekday: 'short', day: 'numeric', month: 'short' })}
              {holidayOf(d)?.label && (
                <span className='block text-xs font-normal'>{holidayOf(d)!.label}</span>
              )}
            </span>
            {canCreate && (
              <Button
                size='small'
                variant='subtle'
                className='ml-auto'
                aria-label='New entry on this day'
                icon={<Icon name='plus' />}
                onClick={() => editing.selectDay(d)}
              />
            )}
          </div>
          <div className='flex min-w-0 flex-1 flex-col'>
            {own.map((e) => {
              const from: number = d * DAY
              const starts: boolean = e.start >= from
              const ends: boolean = e.end <= from + DAY
              return (
                <AgendaEntry
                  key={e.id}
                  entry={e}
                  locale={locale}
                  time={
                    e.allDay || (starts && ends)
                      ? undefined
                      : starts
                        ? `from ${formatClock(e.start, locale)}`
                        : ends
                          ? `until ${formatClock(e.end, locale)}`
                          : 'All day'
                  }
                  onOpen={onItemClick ? () => onItemClick(e.item) : undefined}
                >
                  {renderItem?.(e.item)}
                </AgendaEntry>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

export default Calendar
