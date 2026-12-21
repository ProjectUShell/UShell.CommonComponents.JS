/*
 * Dates and layout of Calendar and Timeline, without React.
 *
 * All calculations use "wall time": minutes since 1970-01-01 00:00 as shown on a clock at the place of the
 * user. So a day always has 1440 minutes and nothing moves by an hour when summer time starts.
 */
import { ChartColor, chartColor } from '../charts/chartModel'

/** minutes of a day */
export const DAY = 1440

/** 'YYYY-MM-DD', 'YYYY-MM-DDTHH:mm[:ss]' or a Date; texts with a time zone are shown in local time */
export type CalendarDate = string | Date

export interface CalendarItem<T = any> {
  id: string | number
  title: string
  start: CalendarDate
  /**
   * all-day: the last day (inclusive); with a time: the end. Without: one day or one hour in the calendar, an
   * open end in the timeline
   */
  end?: CalendarDate | null
  /** default: true when start and end have no time (or 00:00) */
  allDay?: boolean
  /** value of a category: color, icon, legend */
  category?: unknown
  /** overrides the color of the category: slot 1..8 of the palette, 'primary', 'muted' or a css color */
  color?: ChartColor
  /** name of an icon */
  icon?: string
  /** more text for the tooltip and the agenda */
  description?: string
  /** Timeline: the row */
  rowId?: string | number | null
  /** cannot be moved */
  readOnly?: boolean
  /** anything of the caller, e.g. the record */
  data?: T
}

export interface CalendarCategory {
  value: unknown
  label: string
  /** default: slot 1..8 by position */
  color?: ChartColor
  icon?: string
}

/** holidays, company holidays, blocked times; shown in the background */
export interface CalendarSpecialTime {
  start: CalendarDate
  /** last day (inclusive), or the end when the start has a time */
  end?: CalendarDate | null
  label?: string
  /** 'holiday' (default): like a weekend; 'blocked': hatched */
  kind?: 'holiday' | 'blocked'
  /** Timeline: only in this row, e.g. a day off */
  rowId?: string | number | null
}

/** what the user did with an entry */
export interface CalendarChange<T = any> {
  item: CalendarItem<T>
  kind: 'move' | 'resize'
  /** all-day: 'YYYY-MM-DD', otherwise 'YYYY-MM-DDTHH:mm:ss' */
  start: string
  /** all-day: the last day (inclusive); null when the entry has no end */
  end: string | null
  allDay: boolean
  /** Timeline: the row after the change */
  rowId?: string | number | null
}

/** a time span the user chose for a new entry */
export interface CalendarSlot {
  start: string
  /** all-day: the last day (inclusive) */
  end: string
  allDay: boolean
  rowId?: string | number | null
}

export interface CalendarRange {
  /** first and last visible day, 'YYYY-MM-DD' */
  start: string
  end: string
}

export type CalendarView = 'month' | 'week' | 'day' | 'agenda'
export type TimelineZoom = 'week' | 'month' | 'quarter' | 'year'

/** an item with calculated times; `end` is exclusive, Infinity for an open end */
export interface Entry<T = any> {
  id: string
  item: CalendarItem<T>
  start: number
  end: number
  allDay: boolean
  hasEnd: boolean
  row: string | null
  color: string
  icon?: string
  categoryLabel?: string
}

// ------------------------------------------------------------------ dates

/** minutes in wall time; null: no date */
export function wallMinutes(value: CalendarDate | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value == 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/.exec(value)
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0)) / 60000
  }
  const d: Date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()) / 60000
}

/** number of the day (days since 1970-01-01) */
export const dayOf = (value: CalendarDate | null | undefined): number | null => {
  const m: number | null = wallMinutes(value)
  return m === null ? null : Math.floor(m / DAY)
}
const utc = (day: number): Date => new Date(day * DAY * 60000)
export const today = (): number => dayOf(new Date())!
export const dateText = (day: number): string => utc(day).toISOString().substring(0, 10)
export const dateTimeText = (minutes: number): string =>
  new Date(minutes * 60000).toISOString().substring(0, 19)

/** 0 = Sunday */
export const weekdayOf = (day: number): number => (((day + 4) % 7) + 7) % 7
export const startOfWeek = (day: number, weekStart: number): number =>
  day - ((weekdayOf(day) - weekStart + 7) % 7)
export const startOfMonth = (day: number): number => day - utc(day).getUTCDate() + 1
export const monthOf = (day: number): number => utc(day).getUTCMonth()
/** the same day of another month, at most its last one (31 January + 1 = 28 February) */
export function addMonths(day: number, count: number): number {
  const d: Date = utc(day)
  const first: number = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + count, 1) / 60000 / DAY
  const next: number = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + count + 1, 1) / 60000 / DAY
  return Math.min(first + d.getUTCDate() - 1, next - 1)
}
/** ISO 8601: week 1 contains the first Thursday */
export function weekNumberOf(day: number): number {
  const thursday: number = startOfWeek(day, 1) + 3
  const firstDay: number = Date.UTC(utc(thursday).getUTCFullYear(), 0, 1) / 60000 / DAY
  return Math.floor((thursday - firstDay) / 7) + 1
}

export const formatDay = (
  day: number,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): string => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(utc(day))
export const formatDays = (
  from: number,
  to: number,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): string =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).formatRange(utc(from), utc(to))
export const formatClock = (minutes: number, locale?: string): string =>
  new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(minutes * 60000))

const long: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }
/** when an entry takes place, for tooltips and screen readers */
export function describeTime(
  e: Pick<Entry, 'start' | 'end' | 'allDay' | 'hasEnd'>,
  locale?: string,
): string {
  const first: number = Math.floor(e.start / DAY)
  if (e.end == Infinity) return `from ${formatDay(first, locale, long)}`
  const last: number = Math.ceil(e.end / DAY) - 1
  if (e.allDay)
    return last > first ? formatDays(first, last, locale, long) : formatDay(first, locale, long)
  const from = `${formatDay(first, locale, long)}, ${formatClock(e.start, locale)}`
  if (!e.hasEnd) return from
  return (
    `${from} – ` +
    (last > first ? `${formatDay(last, locale, long)}, ` : '') +
    formatClock(e.end, locale)
  )
}

// ------------------------------------------------------------------ entries

export const sameCategory = (a: unknown, b: unknown): boolean =>
  a === b || String(a ?? '') === String(b ?? '')

/** calculates the times; items without a valid start are left out */
export function toEntries<T>(
  items: CalendarItem<T>[],
  categories: CalendarCategory[],
  openEnd: boolean = false,
): Entry<T>[] {
  const result: Entry<T>[] = []
  items.forEach((item) => {
    const start: number | null = wallMinutes(item.start)
    if (start === null) return
    const end: number | null = wallMinutes(item.end)
    const allDay: boolean = item.allDay ?? (start % DAY == 0 && (end === null || end % DAY == 0))
    const index: number = categories.findIndex((c) => sameCategory(c.value, item.category))
    const category: CalendarCategory | undefined = categories[index]
    const firstMinute: number = allDay ? Math.floor(start / DAY) * DAY : start
    let last: number
    if (end === null) last = openEnd ? Infinity : firstMinute + (allDay ? DAY : 60)
    else if (allDay) last = Math.max(Math.floor(end / DAY) * DAY, firstMinute) + DAY
    // an end before the start: visible anyway
    else last = Math.max(end, start + 15)
    result.push({
      id: String(item.id),
      item,
      start: firstMinute,
      end: last,
      allDay,
      hasEnd: end !== null,
      row: item.rowId === null || item.rowId === undefined ? null : String(item.rowId),
      color: item.color
        ? chartColor(item.color, 0)
        : category
          ? chartColor(category.color, index)
          : 'var(--us-primary)',
      icon: item.icon ?? category?.icon,
      categoryLabel: category?.label,
    })
  })
  // long ones first, so that bars lie calmly above each other
  return result.sort(
    (a, b) => a.start - b.start || b.end - a.end || a.item.title.localeCompare(b.item.title) || 0,
  )
}

/** the texts for `onChange` */
export function changeOf<T>(
  entry: Entry<T>,
  start: number,
  end: number,
  kind: 'move' | 'resize',
): CalendarChange<T> {
  const withEnd: boolean =
    end != Infinity && (entry.hasEnd || (kind == 'resize' && end != entry.end))
  return {
    item: entry.item,
    kind,
    allDay: entry.allDay,
    start: entry.allDay ? dateText(start / DAY) : dateTimeText(start),
    end: withEnd ? (entry.allDay ? dateText(end / DAY - 1) : dateTimeText(end)) : null,
  }
}

/** the item after a change: `setItems(items.map((i) => i == c.item ? applyCalendarChange(c) : i))` */
export function applyCalendarChange<T>(change: CalendarChange<T>): CalendarItem<T> {
  const { item, start, end, allDay, rowId } = change
  return { ...item, start, end, allDay, ...(rowId === undefined ? {} : { rowId }) }
}

/** moves an entry or one of its ends; never shorter than `min` minutes */
export function shiftSpan(
  span: { start: number; end: number },
  mode: 'move' | 'start' | 'end',
  minutes: number,
  min: number,
): { start: number; end: number } {
  if (mode == 'start')
    return { start: Math.min(span.start + minutes, span.end - min), end: span.end }
  if (mode == 'end')
    return { start: span.start, end: Math.max(span.end + minutes, span.start + min) }
  return { start: span.start + minutes, end: span.end + minutes }
}

// ------------------------------------------------------------------ layout

/** the visible days of a view */
export function daysOfView(
  view: CalendarView,
  day: number,
  weekStart: number,
): { first: number; last: number } {
  if (view == 'day') return { first: day, last: day }
  if (view == 'week') {
    const first: number = startOfWeek(day, weekStart)
    return { first, last: first + 6 }
  }
  const monthFirst: number = startOfMonth(day)
  const monthLast: number = addMonths(monthFirst, 1) - 1
  if (view == 'agenda') return { first: monthFirst, last: monthLast }
  return { first: startOfWeek(monthFirst, weekStart), last: startOfWeek(monthLast, weekStart) + 6 }
}

export interface BarSegment<T = any> {
  entry: Entry<T>
  /** index of the first and last column */
  from: number
  to: number
  lane: number
  /** the entry goes on before / after the columns */
  before: boolean
  after: boolean
}

/** bars over columns of days, in lanes without overlaps */
export function layoutBars<T>(entries: Entry<T>[], days: number[]): BarSegment<T>[] {
  const lanes: number[] = []
  const result: BarSegment<T>[] = []
  // an entry that is being moved is not in order
  const sorted: Entry<T>[] = [...entries].sort((a, b) => a.start - b.start || b.end - a.end)
  sorted.forEach((entry) => {
    const first: number = Math.floor(entry.start / DAY)
    const last: number = Math.ceil(entry.end / DAY) - 1
    const from: number = days.findIndex((d) => d >= first)
    let to: number = days.length - 1
    while (to >= 0 && days[to] > last) to--
    if (from < 0 || to < from) return
    let lane: number = lanes.findIndex((end) => end < from)
    if (lane < 0) lane = lanes.length
    lanes[lane] = to
    result.push({
      entry,
      from,
      to,
      lane,
      before: first < days[0],
      after: last > days[days.length - 1],
    })
  })
  return result
}

export interface TimeBlock<T = any> {
  entry: Entry<T>
  /** minutes of the day */
  from: number
  to: number
  /** column and number of columns next to each other */
  column: number
  columns: number
}

/** entries of one day by time; overlapping ones share the width */
export function layoutDay<T>(entries: Entry<T>[], day: number): TimeBlock<T>[] {
  const blocks: TimeBlock<T>[] = entries
    .filter((e) => e.start < (day + 1) * DAY && e.end > day * DAY)
    .map((entry) => {
      const from: number = Math.max(0, entry.start - day * DAY)
      // short ones get the height of one line
      return {
        entry,
        from,
        to: Math.min(DAY, Math.max(entry.end - day * DAY, from + 25)),
        column: 0,
        columns: 1,
      }
    })
    .sort((a, b) => a.from - b.from || b.to - a.to)
  let group: TimeBlock<T>[] = []
  let ends: number[] = []
  const close = () => {
    group.forEach((b) => (b.columns = ends.length))
    group = []
    ends = []
  }
  blocks.forEach((b) => {
    if (ends.every((end) => end <= b.from)) close()
    let column: number = ends.findIndex((end) => end <= b.from)
    if (column < 0) column = ends.length
    ends[column] = b.to
    b.column = column
    group.push(b)
  })
  close()
  return blocks
}

/** a long entry belongs to the all-day row of the week */
export const isBar = (e: Entry): boolean => e.allDay || e.end - e.start >= DAY

/** lanes of a timeline row by exact time, and the ids of entries that overlap another one */
export function layoutLanes<T>(entries: Entry<T>[]): {
  lanes: Map<string, number>
  count: number
  conflicts: Set<string>
} {
  const lanes = new Map<string, number>()
  const conflicts = new Set<string>()
  const last: Entry<T>[] = []
  entries.forEach((e) => {
    last.forEach((o) => {
      if (o.end > e.start) {
        conflicts.add(o.id)
        conflicts.add(e.id)
      }
    })
    let lane: number = last.findIndex((o) => o.end <= e.start)
    if (lane < 0) lane = last.length
    last[lane] = e
    lanes.set(e.id, lane)
  })
  return { lanes, count: Math.max(1, last.length), conflicts }
}

export interface Shade {
  start: number
  end: number
  label?: string
  kind: 'holiday' | 'blocked'
  row: string | null
}
export function toShades(times: CalendarSpecialTime[]): Shade[] {
  return times.flatMap((t) => {
    const start: number | null = wallMinutes(t.start)
    if (start === null) return []
    const end: number | null = wallMinutes(t.end)
    const wholeDays: boolean = start % DAY == 0 && (end === null || end % DAY == 0)
    return {
      start,
      end: wholeDays ? (end ?? start) + DAY : Math.max(end ?? start + 60, start),
      label: t.label,
      kind: t.kind ?? 'holiday',
      row: t.rowId === null || t.rowId === undefined ? null : String(t.rowId),
    }
  })
}

// ------------------------------------------------------------------ timeline

export function daysOfZoom(
  zoom: TimelineZoom,
  day: number,
  weekStart: number,
): { first: number; last: number } {
  if (zoom == 'week') return daysOfView('week', day, weekStart)
  const month: number = startOfMonth(day)
  const back: number = zoom == 'month' ? 0 : zoom == 'quarter' ? monthOf(day) % 3 : monthOf(day)
  const first: number = addMonths(month, -back)
  const count: number = zoom == 'month' ? 1 : zoom == 'quarter' ? 3 : 12
  return { first, last: addMonths(first, count) - 1 }
}

export interface HeaderCell {
  label: string
  first: number
  last: number
}

/** two header lines: the larger unit above, the smaller one below */
export function timelineHeader(
  zoom: TimelineZoom,
  first: number,
  last: number,
  locale: string | undefined,
): { upper: HeaderCell[]; lower: HeaderCell[] } {
  const cells = (next: (day: number) => number, label: (day: number) => string): HeaderCell[] => {
    const result: HeaderCell[] = []
    for (let day = first; day <= last;) {
      const end: number = Math.min(next(day) - 1, last)
      result.push({ label: label(day), first: day, last: end })
      day = end + 1
    }
    return result
  }
  const nextMonth = (d: number) => addMonths(startOfMonth(d), 1)
  const nextWeek = (d: number) => startOfWeek(d, 1) + 7
  const months = (options: Intl.DateTimeFormatOptions) =>
    cells(nextMonth, (d) => formatDay(d, locale, options))
  const days = (options: Intl.DateTimeFormatOptions) =>
    cells(
      (d) => d + 1,
      (d) => formatDay(d, locale, options),
    )
  if (zoom == 'week')
    return {
      upper: months({ month: 'long', year: 'numeric' }),
      lower: days({ weekday: 'short', day: 'numeric' }),
    }
  if (zoom == 'month')
    return {
      upper: cells(nextWeek, (d) => `Week ${weekNumberOf(d)}`),
      lower: days({ day: 'numeric' }),
    }
  if (zoom == 'quarter')
    return {
      upper: months({ month: 'long' }),
      lower: cells(nextWeek, (d) => `W${weekNumberOf(d)}`),
    }
  return {
    upper: cells(
      (d) => addMonths(startOfMonth(d), 3 - (monthOf(d) % 3)),
      (d) => `Q${Math.floor(monthOf(d) / 3) + 1}`,
    ),
    lower: months({ month: 'short' }),
  }
}
