import React, { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cx } from '../controls/controlStyles'
import { EmptyState } from '../controls/LayoutBits'
import Icon from '../icons/Icon'
import { CalendarBaseProps, useCalendarDate, useRangeChange } from './Calendar'
import {
  CalendarChange,
  DAY,
  Entry,
  Shade,
  TimelineZoom,
  addMonths,
  changeOf,
  dateText,
  daysOfZoom,
  describeTime,
  formatDay,
  formatDays,
  layoutLanes,
  sameCategory,
  startOfMonth,
  timelineHeader,
  toEntries,
  toShades,
  today,
  weekNumberOf,
  weekdayOf,
} from './calendarModel'
import { CalendarToolbar, EntryBox, Legend, isWeekend, shadeStyle, useNow } from './CalendarParts'
import { EditMode, Place, useEntryEditing } from './useEntryEditing'

export interface TimelineRow {
  id: string | number
  title: string
  /** second line, e.g. the role */
  description?: string
  /** rows with the same group stand together below a heading that can be closed */
  group?: string
}

export interface TimelineProps<T = any> extends CalendarBaseProps<T> {
  /** persons, rooms, projects ...; items refer to them with `rowId` */
  rows: TimelineRow[]
  zoom?: TimelineZoom
  /** default 'month' */
  defaultZoom?: TimelineZoom
  onZoomChange?: (zoom: TimelineZoom) => void
  /** the zooms to choose from (default all) */
  zooms?: TimelineZoom[]
  /** marks entries of a row that overlap */
  markConflicts?: boolean
  /** heading of the names, e.g. 'Employee' */
  rowHeader?: string
  /** width of the names in pixels (default 200) */
  rowHeaderWidth?: number
  /** own content of a name */
  renderRow?: (row: TimelineRow) => React.ReactNode
  /** false: entries stay in their row (default true) */
  canChangeRow?: boolean
  /** text without rows */
  emptyText?: string
}

const zoomLabels: { [z in TimelineZoom]: string } = {
  week: 'Week',
  month: 'Month',
  quarter: 'Quarter',
  year: 'Year',
}
const allZooms: TimelineZoom[] = ['week', 'month', 'quarter', 'year']
/** least width of a day in pixels; then it scrolls */
const dayWidth: { [z in TimelineZoom]: number } = { week: 96, month: 18, quarter: 6, year: 1.5 }
const laneHeight = 28
const none: any[] = []

/**
 * One line per person, room or project with bars over the time: holidays, contracts, bookings. Entries without
 * end go on until further notice. For a data source use DataSourceTimeline.
 *
 * Keyboard: arrows go from entry to entry, Space picks one up, arrows move it, Shift + arrows change the end.
 *
 * @example
 * <Timeline rows={[{ id: 1, title: 'Anna' }]}
 *   items={[{ id: 1, rowId: 1, title: 'Holiday', start: '2026-12-24', end: '2026-12-31' }]} />
 */
function Timeline<T = any>(props: TimelineProps<T>) {
  const {
    items,
    rows,
    categories = none,
    legend = true,
    specialTimes = none,
    weekStart = 1,
    zooms = allZooms,
    readOnly = false,
    canChange,
    canChangeRow = true,
    markConflicts = false,
    onChange,
    onItemClick,
    onCreate,
    rowHeader = '',
    rowHeaderWidth = 200,
    toolbar = true,
    loading,
    locale,
  } = props
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const helpId: string = useId()
  const now: number = useNow()
  const [day, setDay] = useCalendarDate(props)
  const [ownZoom, setOwnZoom] = useState<TimelineZoom>(
    props.defaultZoom ?? (zooms.includes('month') ? 'month' : zooms[0]),
  )
  const zoom: TimelineZoom = props.zoom ?? ownZoom
  const setZoom = (z: TimelineZoom) => {
    setOwnZoom(z)
    if (z != zoom) props.onZoomChange?.(z)
  }
  const { first, last } = daysOfZoom(zoom, day, weekStart)
  useRangeChange(first, last, props.onRangeChange)
  const from: number = first * DAY
  const to: number = (last + 1) * DAY
  const x = (minute: number): number =>
    ((Math.max(from, Math.min(to, minute)) - from) / (to - from)) * 100

  // ---------------------------------------------------------------- entries and rows
  const [hidden, setHidden] = useState<unknown[]>([])
  const [closed, setClosed] = useState<string[]>([])
  const entries: Entry<T>[] = useMemo(
    () =>
      toEntries(items, categories, true).filter(
        (e) => !hidden.some((h) => sameCategory(h, e.item.category)),
      ),
    [items, categories, hidden],
  )
  const shades: Shade[] = useMemo(() => toShades(specialTimes), [specialTimes])
  const known = useMemo(() => new Set(rows.map((r) => String(r.id))), [rows])
  const rowKeyOf = (e: Entry): string | null => (e.row !== null && known.has(e.row) ? e.row : null)
  const inRange = (e: { start: number; end: number }): boolean => e.start < to && e.end > from
  const withoutRow: boolean = entries.some((e) => rowKeyOf(e) === null && inRange(e))

  type Line =
    | { kind: 'group'; title: string; count: number }
    | { kind: 'row'; key: string | null; row: TimelineRow }
  const lines: Line[] = useMemo(() => {
    const groups: string[] = Array.from(new Set(rows.map((r) => r.group ?? '')))
    const result: Line[] = groups
      // rows without a group first
      .sort((a, b) => Number(a != '') - Number(b != ''))
      .flatMap((g) => {
        const own: TimelineRow[] = rows.filter((r) => (r.group ?? '') == g)
        const list: Line[] = own.map((row) => ({ kind: 'row', key: String(row.id), row }))
        if (!g) return list
        const head: Line = { kind: 'group', title: g, count: own.length }
        return closed.includes(g) ? [head] : [head, ...list]
      })
    if (withoutRow) result.push({ kind: 'row', key: null, row: { id: '', title: 'Not assigned' } })
    return result
  }, [rows, closed, withoutRow])
  const shownRows = lines.filter((l): l is Line & { kind: 'row' } => l.kind == 'row')
  const rowIndexOf = (e: Entry): number => shownRows.findIndex((l) => l.key === rowKeyOf(e))

  // ---------------------------------------------------------------- editing
  const editable: boolean = !readOnly && !!onChange
  const canEdit = (e: Entry<T>): boolean =>
    editable && !e.item.readOnly && (canChange?.(e.item) ?? true)
  const report = (
    e: Entry<T>,
    next: { start: number; end: number; row?: number },
    mode: EditMode,
  ): CalendarChange<T> => ({
    ...changeOf(e, next.start, next.end, mode == 'move' ? 'move' : 'resize'),
    rowId:
      next.row === undefined || next.row == rowIndexOf(e)
        ? e.item.rowId
        : shownRows[next.row]?.row.id,
  })
  function locate(px: number, py: number): Place | null {
    const area: DOMRect | undefined = track.current?.getBoundingClientRect()
    if (!area) return null
    const place: number = Math.floor(((px - area.left) / (area.width || 1)) * (last - first + 1))
    const list: HTMLElement[] = Array.from(
      root.current?.querySelectorAll<HTMLElement>('[data-row]') ?? [],
    )
    const distance = (el: HTMLElement): number => {
      const r: DOMRect = el.getBoundingClientRect()
      return Math.max(r.top - py, py - r.bottom, 0)
    }
    if (list.length == 0) return null
    const row: HTMLElement = list.reduce((a, b) => (distance(b) < distance(a) ? b : a))
    return {
      day: first + Math.max(0, Math.min(last - first, place)),
      minute: null,
      row: Number(row.dataset.row),
    }
  }
  const editing = useEntryEditing({
    entries,
    root,
    // the time of day stays when an entry is moved
    snap: DAY,
    locate,
    canEdit: (e, mode) => canEdit(e) && !(mode == 'end' && e.end == Infinity && !e.allDay),
    accepts: (e, d, mode) => {
      const moved: boolean = d.row !== undefined && d.row != rowIndexOf(e)
      if (moved && (!canChangeRow || shownRows[d.row!]?.key === null)) return false
      return canChange?.(e.item, report(e, d, mode)) ?? true
    },
    commit: (e, d, mode) => onChange?.(report(e, d, mode)),
    onSelect:
      !readOnly && onCreate
        ? (s) =>
            onCreate({
              start: dateText(s.start / DAY),
              end: dateText(s.end / DAY - 1),
              allDay: true,
              rowId: shownRows[s.row!]?.key === null ? null : shownRows[s.row!]?.row.id,
            })
        : undefined,
    onOpen: onItemClick ? (e) => onItemClick(e.item) : undefined,
    step: (key) => {
      const days: { [key: string]: number } = {
        ArrowLeft: -1,
        ArrowRight: 1,
        PageUp: -7,
        PageDown: 7,
      }
      if (key in days) return { minutes: days[key] * DAY }
      if (key == 'ArrowUp') return { rows: -1 }
      if (key == 'ArrowDown') return { rows: 1 }
      return null
    },
    rowOf: rowIndexOf,
    rowCount: shownRows.length,
    describe: (e, d) =>
      `${describeTime({ ...e, ...d }, locale)}` +
      (d.row === undefined ? '' : `, ${shownRows[d.row]?.row.title}`),
    follow: (d) => (d < first || d > last) && setDay(d),
  })
  const { draft, selection } = editing

  // ---------------------------------------------------------------- view
  const step = (direction: -1 | 1) =>
    setDay(
      zoom == 'week'
        ? day + 7 * direction
        : addMonths(startOfMonth(day), direction * { month: 1, quarter: 3, year: 12 }[zoom]),
    )
  const title: string =
    zoom == 'week'
      ? `${formatDays(first, last, locale, { day: 'numeric', month: 'short', year: 'numeric' })} · Week ${weekNumberOf(first)}`
      : zoom == 'year'
        ? formatDay(first, locale, { year: 'numeric' })
        : zoom == 'month'
          ? formatDay(first, locale, { month: 'long', year: 'numeric' })
          : formatDays(first, last, locale, { month: 'short', year: 'numeric' })
  const header = useMemo(
    () => timelineHeader(zoom, first, last, locale),
    [zoom, first, last, locale],
  )
  const place = (a: number, b: number): React.CSSProperties => ({
    left: `${x(a)}%`,
    width: `${x(b) - x(a)}%`,
  })
  const nameStyle: React.CSSProperties = { width: rowHeaderWidth }
  const name =
    'sticky left-0 z-[35] flex shrink-0 border-r border-border-strong px-3 text-sm text-fg'
  const width: number = (last - first + 1) * dayWidth[zoom]
  const firstShown: string | undefined = entries.find((e) => inRange(e) && rowIndexOf(e) >= 0)?.id
  let index = -1
  // when it does not fit: today, or the start of the time
  useLayoutEffect(() => {
    const box: HTMLElement | null =
      root.current?.querySelector<HTMLElement>('[data-scroll]') ?? null
    if (!box) return
    const visible: number = box.clientWidth - rowHeaderWidth
    const at: number = (x(now) / 100) * (box.scrollWidth - rowHeaderWidth)
    box.scrollLeft = now >= from && now < to ? at - visible / 2 : 0
  }, [from, to])

  return (
    <div
      ref={root}
      role='group'
      aria-label={props['aria-label'] ?? 'Timeline'}
      aria-busy={loading || undefined}
      className={cx('UShell_Timeline flex h-full min-h-0 flex-col gap-2 text-fg', props.className)}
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
          title={title}
          day={day}
          onDay={setDay}
          onStep={step}
          view={zoom}
          views={zooms.map((z) => ({ value: z, label: zoomLabels[z] }))}
          onView={setZoom}
          loading={loading}
          actions={props.actions}
        />
      )}
      {legend && categories.length > 0 && (
        <Legend categories={categories} hidden={hidden} onHidden={setHidden} />
      )}
      <div
        data-scroll
        className='min-h-0 flex-1 overflow-auto rounded-panel border border-border bg-surface'
      >
        <div className='relative' style={{ minWidth: rowHeaderWidth + width }}>
          <div className='sticky top-0 z-40 flex border-b border-border-strong bg-surface-sunken'>
            <div
              className={cx(name, 'items-end bg-surface-sunken pb-1 text-xs font-semibold')}
              style={nameStyle}
            >
              {rowHeader}
            </div>
            <div className='relative h-12 flex-1' ref={track}>
              {[header.upper, header.lower].map((cells, line) =>
                cells.map((c) => (
                  <div
                    key={`${line}-${c.first}`}
                    title={c.label}
                    className={cx(
                      'absolute flex h-6 items-center justify-center overflow-hidden border-l border-border text-xs whitespace-nowrap',
                      line == 0 ? 'font-semibold text-fg-muted' : 'text-fg-muted',
                      line == 1 &&
                        c.first == c.last &&
                        c.first == today() &&
                        'bg-primary font-semibold text-primary-fg',
                    )}
                    style={{ ...place(c.first * DAY, (c.last + 1) * DAY), top: line * 24 }}
                  >
                    {c.label}
                  </div>
                )),
              )}
            </div>
          </div>
          {/* lines, days off and today behind all rows */}
          <div
            aria-hidden='true'
            className='pointer-events-none absolute right-0 bottom-0 overflow-hidden'
            style={{ top: 49, left: rowHeaderWidth }}
          >
            {header.lower.map((c) => (
              <div
                key={c.first}
                className='absolute inset-y-0 border-l border-border'
                style={place(c.first * DAY, (c.last + 1) * DAY)}
              />
            ))}
            {zoom != 'year' &&
              Array.from({ length: last - first + 1 }, (_, i) => first + i)
                .filter((d) => isWeekend(weekdayOf(d)))
                .map((d) => (
                  <div
                    key={d}
                    className='absolute inset-y-0'
                    style={{ ...place(d * DAY, (d + 1) * DAY), ...shadeStyle('holiday') }}
                  />
                ))}
            {shades
              .filter((s) => s.row === null && inRange(s))
              .map((s, i) => (
                <div
                  key={'s' + i}
                  className='absolute inset-y-0'
                  style={{ ...place(s.start, s.end), ...shadeStyle(s.kind) }}
                />
              ))}
            {now >= from && now < to && (
              <div
                className='absolute inset-y-0 z-20 border-l-2 border-danger'
                style={{ left: `${x(now)}%` }}
              />
            )}
          </div>
          {rows.length == 0 && !withoutRow && !loading && (
            <EmptyState title={props.emptyText ?? 'No rows'} />
          )}
          {lines.map((line) => {
            if (line.kind == 'group')
              return (
                <div
                  key={'g' + line.title}
                  className='flex border-b border-border bg-surface-sunken'
                >
                  <button
                    type='button'
                    aria-expanded={!closed.includes(line.title)}
                    onClick={() =>
                      setClosed((c) =>
                        c.includes(line.title)
                          ? c.filter((g) => g != line.title)
                          : [...c, line.title],
                      )
                    }
                    className='sticky left-0 z-[35] flex cursor-pointer items-center gap-1 border-0 bg-surface-sunken px-2 py-1 text-xs font-semibold text-fg outline-none focus-visible:ushell-focus'
                    style={nameStyle}
                  >
                    <Icon
                      name={closed.includes(line.title) ? 'chevron-right' : 'chevron-down'}
                      size='small'
                    />
                    <span className='truncate'>{line.title}</span>
                    <span className='font-normal text-fg-muted'>({line.count})</span>
                  </button>
                </div>
              )
            index++
            const rowIndex: number = index
            const own: Entry<T>[] = entries.filter((e) => rowKeyOf(e) === line.key && inRange(e))
            // while an entry is moved the lanes stay as they are
            const { lanes, count, conflicts } = layoutLanes(own)
            const guest: Entry<T> | undefined =
              draft && draft.row == rowIndex && !own.some((e) => e.id == draft.id)
                ? entries.find((e) => e.id == draft.id)
                : undefined
            const list: Entry<T>[] = own
              .filter((e) => !(draft?.id == e.id && draft.row != rowIndex))
              .concat(guest ?? [])
              .map((e) => (draft?.id == e.id ? { ...e, start: draft.start, end: draft.end } : e))
              .filter(inRange)
            return (
              <div
                key={'r' + (line.key ?? '')}
                role='group'
                aria-label={line.row.title}
                className='flex border-b border-border'
              >
                <div className={cx(name, 'items-center bg-surface py-1')} style={nameStyle}>
                  {(line.key !== null && props.renderRow?.(line.row)) || (
                    <span className='flex min-w-0 flex-col leading-tight'>
                      <span
                        title={line.row.title}
                        className={cx('truncate', line.key === null && 'text-fg-muted italic')}
                      >
                        {line.row.title}
                      </span>
                      {line.row.description && (
                        <span className='truncate text-xs text-fg-muted'>
                          {line.row.description}
                        </span>
                      )}
                    </span>
                  )}
                </div>
                <div
                  data-row={rowIndex}
                  onPointerDown={editing.startSelection}
                  onClick={editing.clickAt}
                  className={cx(
                    'relative min-w-0 flex-1 overflow-hidden',
                    !readOnly && onCreate && 'cursor-cell',
                    draft && draft.row == rowIndex && guest && 'bg-primary-subtle',
                  )}
                  style={{ height: count * laneHeight + 8 }}
                >
                  {shades
                    .filter((s) => s.row !== null && s.row === line.key && inRange(s))
                    .map((s, i) => (
                      <div
                        key={'s' + i}
                        title={s.label}
                        className='absolute inset-y-0'
                        style={{ ...place(s.start, s.end), ...shadeStyle(s.kind) }}
                      />
                    ))}
                  {selection && selection.row == rowIndex && (
                    <div
                      className='pointer-events-none absolute inset-y-1 rounded-control border border-primary bg-primary-subtle'
                      style={place(selection.start, selection.end)}
                    />
                  )}
                  {list.map((e) => {
                    const canMove: boolean = canEdit(e)
                    return (
                      <EntryBox
                        key={e.id}
                        {...editing.entryProps(e, e.id == firstShown)}
                        entry={e}
                        locale={locale}
                        helpId={helpId}
                        clickable={!!onItemClick}
                        movable={canMove}
                        moving={editing.isMoving(e)}
                        conflict={markConflicts && conflicts.has(e.id)}
                        before={e.start < from}
                        after={e.end > to}
                        resize={canMove ? 'x' : null}
                        onResize={(ev, edge) => editing.startDrag(ev, e, edge)}
                        style={{
                          ...place(e.start, e.end),
                          minWidth: 6,
                          top: 4 + (lanes.get(e.id) ?? 0) * laneHeight,
                          height: laneHeight - 3,
                        }}
                      >
                        {props.renderItem?.(e.item)}
                      </EntryBox>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default Timeline
