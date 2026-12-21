import React, { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import DataSourceCalendar from '../binding/DataSourceCalendar'
import DataSourceTimeline from '../binding/DataSourceTimeline'
import { rangeFilter, toFieldValue } from '../binding/useCalendarRecords'
import { LocalStoreDataSourceManager } from '../data/LocalDataSourceManager'
import Calendar, { CalendarProps } from './Calendar'
import {
  CalendarChange,
  CalendarItem,
  DAY,
  addMonths,
  applyCalendarChange,
  dateText,
  dayOf,
  daysOfView,
  daysOfZoom,
  describeTime,
  layoutBars,
  layoutDay,
  layoutLanes,
  timelineHeader,
  toEntries,
  wallMinutes,
  weekNumberOf,
} from './calendarModel'
import Timeline, { TimelineProps } from './Timeline'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const d = (text: string): number => dayOf(text)!
const entries = (...items: Partial<CalendarItem>[]) =>
  toEntries(items.map((i, n) => ({ id: n, title: 'E' + n, start: '', ...i })) as CalendarItem[], [])

describe('calendarModel', () => {
  it('reads dates as shown on the clock', () => {
    expect(wallMinutes('1970-01-02')).toBe(DAY)
    expect(wallMinutes('1970-01-01T01:30:00')).toBe(90)
    expect(wallMinutes(new Date(1970, 0, 1, 2, 5))).toBe(125)
    const local = new Date(2026, 5, 1, 9, 15)
    expect(wallMinutes(local.toISOString())).toBe(wallMinutes('2026-06-01T09:15'))
    expect([wallMinutes(''), wallMinutes(null), wallMinutes('soon')]).toEqual([null, null, null])
  })

  it('months, weeks and ISO week numbers', () => {
    expect(dateText(addMonths(d('2026-01-31'), 1))).toBe('2026-02-28')
    expect(dateText(addMonths(d('2024-02-29'), -12))).toBe('2023-02-28')
    expect(weekNumberOf(d('2026-12-31'))).toBe(53)
    expect(weekNumberOf(d('2027-01-03'))).toBe(53)
    expect(weekNumberOf(d('2027-01-04'))).toBe(1)
    expect(weekNumberOf(d('2024-12-30'))).toBe(1)
    const month = daysOfView('month', d('2026-12-21'), 1)
    expect([dateText(month.first), dateText(month.last)]).toEqual(['2026-11-30', '2027-01-03'])
    const sunday = daysOfView('week', d('2026-12-21'), 0)
    expect(dateText(sunday.first)).toBe('2026-12-20')
    const quarter = daysOfZoom('quarter', d('2026-12-21'), 1)
    expect([dateText(quarter.first), dateText(quarter.last)]).toEqual(['2026-10-01', '2026-12-31'])
  })

  it('all-day entries end with their last day, others at their time', () => {
    const [a] = entries({ start: '2026-12-24', end: '2026-12-26' })
    expect([a.allDay, (a.end - a.start) / DAY]).toEqual([true, 3])
    const [b] = entries({ start: '2026-12-24T09:00:00', end: '2026-12-24T10:30:00' })
    expect([b.allDay, b.end - b.start]).toEqual([false, 90])
    const [c] = entries({ start: '2026-12-24T09:00:00' })
    expect([c.hasEnd, c.end - c.start]).toEqual([false, 60])
    // an end before the start stays visible, no date is left out
    const [e] = entries({ start: '2026-12-24', end: '2026-12-01' })
    expect(e.end - e.start).toBe(DAY)
    expect(entries({ start: '' })).toEqual([])
    expect(describeTime(a, 'en-GB')).toMatch(/24.*26 Dec 2026/)
  })

  it('bars get lanes and know that they go on', () => {
    const week = Array.from({ length: 7 }, (_, i) => d('2026-12-21') + i)
    const bars = layoutBars(
      entries(
        { start: '2026-12-18', end: '2026-12-22' },
        { start: '2026-12-22', end: '2026-12-23' },
        { start: '2026-12-23', end: '2027-01-02' },
        { start: '2026-12-29' },
      ),
      week,
    )
    expect(bars.map((b) => [b.entry.id, b.from, b.to, b.lane, b.before, b.after])).toEqual([
      ['0', 0, 1, 0, true, false],
      ['1', 1, 2, 1, false, false],
      ['2', 2, 6, 0, false, true],
    ])
    // without weekend: an entry on Saturday is not shown on Friday
    expect(layoutBars(entries({ start: '2026-12-26' }), week.slice(0, 5))).toEqual([])
  })

  it('overlapping times share the width, others do not', () => {
    const at = (a: string, b: string) => ({ start: `2026-12-21T${a}`, end: `2026-12-21T${b}` })
    const blocks = layoutDay(
      entries(
        at('09:00', '11:00'),
        at('09:30', '10:00'),
        at('10:00', '10:30'),
        at('12:00', '13:00'),
      ),
      d('2026-12-21'),
    )
    expect(blocks.map((b) => [b.column, b.columns])).toEqual([
      [0, 2],
      [1, 2],
      [1, 2],
      [0, 1],
    ])
  })

  it('lanes and conflicts of a timeline row', () => {
    const { lanes, count, conflicts } = layoutLanes(
      entries(
        { start: '2026-01-01', end: '2026-01-31' },
        { start: '2026-01-10', end: '2026-01-12' },
        { start: '2026-01-13', end: '2026-01-14' },
        { start: '2026-02-01' },
      ),
    )
    expect(Array.from(lanes.values())).toEqual([0, 1, 1, 0])
    expect(count).toBe(2)
    expect(Array.from(conflicts).sort()).toEqual(['0', '1', '2'])
  })

  it('header cells cover the whole time without gaps', () => {
    ;(['week', 'month', 'quarter', 'year'] as const).forEach((zoom) => {
      const { first, last } = daysOfZoom(zoom, d('2026-05-05'), 1)
      const { upper, lower } = timelineHeader(zoom, first, last, 'en')
      ;[upper, lower].forEach((cells) => {
        expect([cells[0].first, cells[cells.length - 1].last]).toEqual([first, last])
        cells.slice(1).forEach((c, i) => expect(c.first).toBe(cells[i].last + 1))
      })
    })
  })
})

// ------------------------------------------------------------------ Calendar

const start: CalendarItem[] = [
  { id: 1, title: 'Fair', start: '2026-12-08', end: '2026-12-10', category: 'a' },
  {
    id: 2,
    title: 'Meeting',
    start: '2026-12-08T09:00:00',
    end: '2026-12-08T10:00:00',
    category: 'b',
  },
  { id: 3, title: 'Deadline', start: '2026-12-15' },
]
const categories = [
  { value: 'a', label: 'Outside' },
  { value: 'b', label: 'Inside' },
]
const Cal: React.FC<Partial<CalendarProps>> = (props) => {
  const [items, setItems] = useState(props.items ?? start)
  return (
    <Calendar
      locale='en-GB'
      defaultDate='2026-12-08'
      {...props}
      items={items}
      onChange={
        'onChange' in props && !props.onChange
          ? undefined
          : (c: CalendarChange) => {
              setItems((all) => all.map((i) => (i.id == c.item.id ? applyCalendarChange(c) : i)))
              props.onChange?.(c)
            }
      }
    />
  )
}
const box = (title: string): HTMLElement =>
  screen.getAllByRole('button').find((b) => b.dataset.entry && b.textContent!.includes(title))!
const press = (...keys: (string | { key: string; shiftKey?: boolean })[]) =>
  keys.forEach((k) =>
    fireEvent.keyDown(document.activeElement!, typeof k == 'string' ? { key: k } : k),
  )

describe('Calendar', () => {
  it('month: entries, numbers of weeks, days outside; reports the visible days', () => {
    const onRangeChange = vi.fn()
    const onDateChange = vi.fn()
    render(<Cal onRangeChange={onRangeChange} onDateChange={onDateChange} />)
    expect(onRangeChange).toHaveBeenLastCalledWith({ start: '2026-11-30', end: '2027-01-03' })
    expect(screen.getByTitle('Week 50')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Tuesday.* 8 December, 2 entries/ }),
    ).toBeInTheDocument()
    expect(box('Meeting')).toHaveTextContent('09:00')
    fireEvent.click(screen.getByRole('button', { name: 'Forward' }))
    expect(onDateChange).toHaveBeenLastCalledWith('2027-01-01')
    expect(onRangeChange).toHaveBeenLastCalledWith({ start: '2026-12-28', end: '2027-01-31' })
  })

  it('switches the view, shows only the given ones', () => {
    const onViewChange = vi.fn()
    render(<Cal views={['month', 'week', 'agenda']} onViewChange={onViewChange} />)
    expect(screen.queryByRole('button', { name: 'Day' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Week' }))
    expect(onViewChange).toHaveBeenCalledWith('week')
    expect(screen.getByText('All day')).toBeInTheDocument()
    expect(box('Meeting')).toHaveTextContent(/09:00 – 10:00/)
    fireEvent.click(screen.getByRole('button', { name: 'Agenda' }))
    expect(screen.getByRole('region', { name: /Wednesday.* 9 December/ })).toHaveTextContent('Fair')
  })

  it('moves an entry with the keyboard, Escape puts it back', () => {
    const onChange = vi.fn()
    render(<Cal onChange={onChange} />)
    act(() => box('Fair').focus())
    press(' ', 'ArrowRight', 'ArrowDown', 'Escape')
    expect(onChange).not.toHaveBeenCalled()
    act(() => box('Fair').focus())
    press(' ', 'ArrowRight', 'ArrowDown', ' ')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toMatchObject({
      kind: 'move',
      start: '2026-12-16',
      end: '2026-12-18',
      allDay: true,
    })
    expect(screen.getByRole('status', { hidden: true })).toHaveTextContent(
      /Fair: .*16.*18 Dec 2026/,
    )
    // the focus stays on the entry although it is rendered in another week
    expect(document.activeElement).toBe(box('Fair'))
  })

  it('Shift + arrows change the end; without an end none is invented when moving', () => {
    const onChange = vi.fn()
    render(<Cal onChange={onChange} />)
    act(() => box('Deadline').focus())
    press(' ', { key: 'ArrowRight', shiftKey: true }, { key: 'ArrowRight', shiftKey: true }, ' ')
    expect(onChange.mock.calls[0][0]).toMatchObject({
      kind: 'resize',
      start: '2026-12-15',
      end: '2026-12-17',
    })
    onChange.mockClear()
    render(<Cal onChange={onChange} items={[{ id: 9, title: 'Alone', start: '2026-12-02' }]} />)
    act(() => box('Alone').focus())
    press(' ', 'ArrowLeft', 'Enter')
    expect(onChange.mock.calls[0][0]).toMatchObject({ start: '2026-12-01', end: null })
  })

  it('goes on to the next month while an entry is moved', () => {
    const onChange = vi.fn()
    render(<Cal onChange={onChange} />)
    act(() => box('Deadline').focus())
    press(' ', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown')
    expect(screen.getByRole('button', { name: /January 2027, go to date/ })).toBeInTheDocument()
    press(' ')
    expect(onChange.mock.calls[0][0].start).toBe('2027-01-12')
  })

  it('week: up and down change the time', () => {
    const onChange = vi.fn()
    render(<Cal onChange={onChange} defaultView='week' snapMinutes={30} />)
    act(() => box('Meeting').focus())
    press(' ', 'ArrowDown', 'ArrowRight', ' ')
    expect(onChange.mock.calls[0][0]).toMatchObject({
      start: '2026-12-09T09:30:00',
      end: '2026-12-09T10:30:00',
      allDay: false,
    })
  })

  it('readOnly, items that are readOnly and canChange', () => {
    const onChange = vi.fn()
    const { unmount } = render(<Cal onChange={onChange} readOnly />)
    act(() => box('Fair').focus())
    press(' ', 'ArrowRight', ' ')
    unmount()
    render(
      <Cal
        onChange={onChange}
        items={[{ ...start[0], readOnly: true }, start[2]]}
        canChange={(_i, c) => !c || c.start < '2026-12-17'}
      />,
    )
    act(() => box('Fair').focus())
    // not picked up: the arrow goes to the next entry
    press(' ', 'ArrowRight')
    expect(document.activeElement).toBe(box('Deadline'))
    expect(onChange).not.toHaveBeenCalled()
    act(() => box('Deadline').focus())
    press(' ', 'ArrowRight', 'ArrowRight', 'ArrowRight', ' ')
    expect(onChange.mock.calls[0][0].start).toBe('2026-12-16')
  })

  it('arrows go from entry to entry with one tab stop, Enter opens', () => {
    const onItemClick = vi.fn()
    render(<Cal onItemClick={onItemClick} />)
    const stops = screen.getAllByRole('button').filter((b) => b.dataset.entry && b.tabIndex == 0)
    expect(stops).toHaveLength(1)
    act(() => box('Fair').focus())
    press('ArrowDown', 'Enter')
    expect(onItemClick).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }))
    fireEvent.click(box('Deadline'))
    expect(onItemClick).toHaveBeenLastCalledWith(expect.objectContaining({ id: 3 }))
  })

  it('creates on a day with the keyboard', () => {
    const onCreate = vi.fn()
    render(<Cal onCreate={onCreate} />)
    act(() => screen.getByRole('button', { name: /Tuesday.* 8 December/ }).focus())
    press('ArrowRight', 'ArrowDown', 'Enter')
    expect(onCreate).toHaveBeenCalledWith({
      start: '2026-12-16',
      end: '2026-12-16',
      allDay: true,
    })
  })

  it('mouse: drags an entry, marks days, a click after a drag does not open', () => {
    // every element is 700 x 100: a day is 100 wide
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 700,
      bottom: 100,
      width: 700,
      height: 100,
      x: 0,
      y: 0,
      toJSON: () => '',
    })
    const [onChange, onCreate, onItemClick] = [vi.fn(), vi.fn(), vi.fn()]
    render(<Cal onChange={onChange} onCreate={onCreate} onItemClick={onItemClick} />)
    const at = (type: string, x: number) =>
      new MouseEvent(type, { bubbles: true, clientX: x, clientY: 50, button: 0 })
    fireEvent(box('Fair'), at('pointerdown', 150))
    fireEvent(window, at('pointermove', 152))
    fireEvent(window, at('pointermove', 350))
    fireEvent(window, at('pointerup', 350))
    fireEvent.click(box('Fair'))
    expect(onChange.mock.calls[0][0]).toMatchObject({ start: '2026-12-10', end: '2026-12-12' })
    expect(onItemClick).not.toHaveBeenCalled()
    // Escape while dragging
    fireEvent(box('Fair'), at('pointerdown', 150))
    fireEvent(window, at('pointermove', 350))
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent(window, at('pointerup', 350))
    expect(onChange).toHaveBeenCalledTimes(1)
    const day = screen.getByRole('button', { name: /Monday.* 30 November/ })
    fireEvent(day, at('pointerdown', 350))
    fireEvent(window, at('pointermove', 150))
    fireEvent(window, at('pointerup', 150))
    expect(onCreate).toHaveBeenCalledWith({ start: '2026-12-01', end: '2026-12-03', allDay: true })
  })

  it('more entries than fit are behind "+n more"; the legend hides a category', async () => {
    const many = Array.from({ length: 6 }, (_, i) => ({
      id: i,
      title: 'Many ' + i,
      start: '2026-12-08',
      category: i % 2 ? 'a' : 'b',
    }))
    const onItemClick = vi.fn()
    render(<Cal items={many} categories={categories} onItemClick={onItemClick} />)
    fireEvent.click(screen.getByRole('button', { name: '+3 more' }))
    fireEvent.click(await screen.findByRole('button', { name: /^Many 5/ }))
    expect(onItemClick).toHaveBeenCalledWith(expect.objectContaining({ id: 5 }))
    fireEvent.click(screen.getByRole('button', { name: 'Outside' }))
    expect(screen.queryByRole('button', { name: /more$/ })).toBeNull()
    expect(box('Many 1')).toBeUndefined()
  })

  it('holidays, without weekends, own content', () => {
    render(
      <Cal
        weekends={false}
        weekNumbers={false}
        specialTimes={[{ start: '2026-12-25', label: 'Christmas' }]}
        renderItem={(i) => <b>*{i.title}*</b>}
      />,
    )
    expect(
      screen.getByRole('button', { name: /Friday.* 25 December, Christmas/ }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Saturday/ })).toBeNull()
    expect(box('*Fair*')).toBeInTheDocument()
  })
})

// ------------------------------------------------------------------ Timeline

const rows = [
  { id: 1, title: 'Anna', group: 'Sales' },
  { id: 2, title: 'Bernd', group: 'Sales' },
  { id: 3, title: 'Clara', group: 'Service' },
]
const absences: CalendarItem[] = [
  { id: 1, title: 'Holiday', start: '2026-12-07', end: '2026-12-11', rowId: 1 },
  { id: 2, title: 'Course', start: '2026-12-10', end: '2026-12-14', rowId: 1 },
  { id: 3, title: 'Leave', start: '2026-11-15', rowId: 2 },
]
const Line: React.FC<Partial<TimelineProps>> = (props) => (
  <Timeline rows={rows} items={absences} locale='en-GB' defaultDate='2026-12-08' {...props} />
)
const row = (name: string) => screen.getByRole('group', { name })

describe('Timeline', () => {
  it('rows in groups that close, entries without row, open end', () => {
    render(<Line items={[...absences, { id: 4, title: 'Lost', start: '2026-12-01', rowId: 77 }]} />)
    expect(within(row('Bernd')).getByRole('button')).toHaveAccessibleName('Leave, from 15 Nov 2026')
    expect(within(row('Not assigned')).getByRole('button')).toHaveTextContent('Lost')
    fireEvent.click(screen.getByRole('button', { name: /Sales/ }))
    expect(screen.queryByRole('group', { name: 'Anna' })).toBeNull()
    expect(row('Clara')).toBeInTheDocument()
  })

  it('marks conflicts', () => {
    render(<Line markConflicts />)
    expect(screen.getByRole('button', { name: /^Holiday.*overlaps/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Leave.*overlaps/ })).toBeNull()
  })

  it('keyboard: other day and other row; open ends stay open', () => {
    const onChange = vi.fn()
    render(<Line onChange={onChange} />)
    act(() => box('Holiday').focus())
    press(' ', 'ArrowDown', 'ArrowRight')
    expect(within(row('Bernd')).getByText('Holiday')).toBeInTheDocument()
    press(' ')
    expect(onChange.mock.calls[0][0]).toMatchObject({
      start: '2026-12-08',
      end: '2026-12-12',
      rowId: 2,
      kind: 'move',
    })
    act(() => box('Leave').focus())
    press(' ', 'ArrowRight', ' ')
    expect(onChange.mock.calls[1][0]).toMatchObject({ start: '2026-11-16', end: null, rowId: 2 })
  })

  it('canChangeRow false keeps the row', () => {
    const onChange = vi.fn()
    render(<Line onChange={onChange} canChangeRow={false} />)
    act(() => box('Holiday').focus())
    press(' ', 'ArrowDown', 'ArrowRight', ' ')
    expect(onChange.mock.calls[0][0]).toMatchObject({ start: '2026-12-08', rowId: 1 })
  })

  it('zoom and range', () => {
    const onRangeChange = vi.fn()
    render(<Line onRangeChange={onRangeChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Year' }))
    expect(onRangeChange).toHaveBeenLastCalledWith({ start: '2026-01-01', end: '2026-12-31' })
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onRangeChange).toHaveBeenLastCalledWith({ start: '2025-01-01', end: '2025-12-31' })
  })
})

// ------------------------------------------------------------------ binding

const field = (name: string, type: string, extra: any = {}) => ({
  name,
  type,
  required: false,
  setabilityFlags: 7,
  filterable: 1,
  ...extra,
})
const entity = (name: string, fields: any[]) => ({
  name,
  namePlural: name + 's',
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
  fields,
})
const schema = (from: any = {}): any => ({
  entities: [
    entity('Person', [
      field('Id', 'Int32'),
      field('Name', 'String', { identityLabel: true }),
      field('Team', 'String'),
    ]),
    entity('Absence', [
      field('Id', 'Int32'),
      field('Title', 'String', { identityLabel: true }),
      field('From', 'DateTime', { required: true, ...from }),
      field('To', 'DateTime'),
      field('Kind', 'Int32', { knownValueRangeName: 'Kind' }),
      field('PersonId', 'Int32'),
    ]),
  ],
  relations: [
    {
      name: 'Person',
      primaryEntityName: 'Person',
      foreignEntityName: 'Absence',
      foreignKeyIndexName: 'FK',
      primaryNavigationName: 'Absences',
      foreignNavigationName: 'Person',
      isLookupRelation: true,
    },
  ],
  knownValueRanges: [
    {
      name: 'Kind',
      knownValues: [
        { value: 1, label: 'Vacation' },
        { value: 2, label: 'Illness' },
      ],
    },
  ],
})
function database(from?: any) {
  const root = schema(from)
  root.entities[1].indices.push({ name: 'FK', unique: false, memberFieldNames: ['PersonId'] })
  const manager = new LocalStoreDataSourceManager(root, 'calendar-test')
  const source: any = manager.tryGetDataSource('Absence')
  ;(manager.tryGetDataSource('Person') as any).setAllRecords([
    { id: 1, name: 'Anna', team: 'Sales' },
    { id: 2, name: 'Bernd', team: 'Service' },
  ])
  const day = (x: string | null) => x && x + 'T00:00:00'
  source.setAllRecords(
    [
      [1, 'Inside', '2026-12-07', '2026-12-09', 1, 1],
      [2, 'Reaches in', '2026-11-01', '2026-12-02', 2, 2],
      [3, 'Before', '2026-11-01', '2026-11-20', 1, 1],
      [4, 'Open end', '2026-10-01', null, 1, 2],
      [5, 'Later', '2027-02-01', null, 1, 1],
    ].map(([id, title, from, to, kind, personId]: any[]) => ({
      id,
      title,
      from: day(from),
      to: day(to),
      kind,
      personId,
    })),
  )
  return { manager, source }
}
const shown = () =>
  screen
    .getAllByRole('button')
    .filter((b) => b.dataset.entry)
    .map((b) => b.getAttribute('aria-label')!.split(',')[0])
    .sort()

describe('DataSourceCalendar and DataSourceTimeline', () => {
  const common = { startField: 'From', endField: 'To', categoryField: 'Kind', locale: 'en-GB' }

  it('filters: only the visible time', () => {
    const f = (name: string, type: string, required = false): any => ({ name, type, required })
    const range = { start: '2026-12-01', end: '2026-12-31' }
    const simple = rangeFilter(range, f('Due', 'Date'), undefined, false)
    expect(simple.predicates!.map((p) => p.valueSerialized)).toEqual([
      '"2027-01-01"',
      '"2026-12-01"',
    ])
    const both = rangeFilter(range, f('A', 'DateTime'), f('B', 'DateTime', true), true)
    expect(both.predicates!.map((p) => p.valueSerialized)).toEqual([
      '"2027-01-01T00:00:00"',
      '"2026-12-01T00:00:00"',
    ])
    expect(both.subTree).toEqual([])
  })

  it('values are written like before', () => {
    expect(toFieldValue('2026-12-01', 'DateTime', null)).toBe('2026-12-01T00:00:00')
    expect(toFieldValue('2026-12-01T10:00:00', 'Date', null)).toBe('2026-12-01')
    expect(toFieldValue('2026-12-01T10:00:00', 'DateTime', '2026-11-01T10:00:00Z')).toBe(
      new Date(2026, 11, 1, 10).toISOString(),
    )
  })

  it('calendar: loads the visible time, saves a move, undo', async () => {
    const { manager, source } = database()
    const load = vi.spyOn(source, 'getRecords')
    render(
      <DataSourceCalendar
        dataSource={source}
        dataSourceManager={manager}
        defaultDate='2026-12-08'
        {...common}
      />,
    )
    await waitFor(() => expect(box('Inside')).toBeInTheDocument())
    expect(new Set(shown())).toEqual(new Set(['Inside', 'Reaches in']))
    expect(load.mock.calls.length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Vacation' })).toBeInTheDocument()
    act(() => box('Inside').focus())
    press(' ', 'ArrowRight', ' ')
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }))
    await waitFor(async () =>
      expect(((await source.getRecord({ id: 1 })) as any).from).toBe('2026-12-07T00:00:00'),
    )
    expect(await source.getRecord({ id: 1 })).toMatchObject({
      title: 'Inside',
      to: '2026-12-09T00:00:00',
      personId: 1,
    })
  })

  it('a refused move goes back', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { manager, source } = database()
    const failing = Object.create(source, {
      entityUpdateMethod: { value: () => Promise.reject(new Error('period is closed')) },
    })
    render(
      <DataSourceCalendar
        dataSource={failing}
        dataSourceManager={manager}
        defaultDate='2026-12-08'
        {...common}
      />,
    )
    await waitFor(() => expect(box('Inside')).toBeInTheDocument())
    act(() => box('Inside').focus())
    press(' ', 'ArrowRight', ' ')
    expect(box('Inside')).toHaveAccessibleName(/8.*10 Dec/)
    expect(await screen.findByText('period is closed')).toBeInTheDocument()
    await waitFor(() => expect(box('Inside')).toHaveAccessibleName(/7.*9 Dec/))
  })

  it('a click opens the form, a day a new record with the date', async () => {
    const { manager, source } = database()
    render(
      <DataSourceCalendar
        dataSource={source}
        dataSourceManager={manager}
        defaultDate='2026-12-08'
        defaultValues={{ PersonId: 2 }}
        {...common}
      />,
    )
    await waitFor(() => expect(box('Inside')).toBeInTheDocument())
    fireEvent.click(box('Inside'))
    const dialog = await screen.findByRole('dialog', { name: 'Inside' })
    expect(within(dialog).getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    act(() => screen.getByRole('button', { name: /Tuesday.* 15 December/ }).focus())
    press('Enter')
    const created = await screen.findByRole('dialog', { name: /New/ })
    fireEvent.change(within(created).getByLabelText(/Title/), { target: { value: 'Fresh' } })
    fireEvent.click(within(created).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(box('Fresh')).toBeInTheDocument())
    const all: any[] = ((await source.getRecords()) as any).page
    expect(all.find((r) => r.Title == 'Fresh')).toMatchObject({ PersonId: 2 })
    expect(all.find((r) => r.Title == 'Fresh').From).toMatch(/^2026-12-15/)
  })

  it('a start that cannot be changed: nothing moves', async () => {
    const { manager, source } = database({ setabilityFlags: 1 })
    const update = vi.spyOn(source, 'entityUpdateMethod')
    render(
      <DataSourceCalendar
        dataSource={source}
        dataSourceManager={manager}
        defaultDate='2026-12-08'
        {...common}
      />,
    )
    await waitFor(() => expect(box('Inside')).toBeInTheDocument())
    act(() => box('Inside').focus())
    press(' ', 'ArrowRight', ' ')
    expect(update).not.toHaveBeenCalled()
  })

  it('unknown fields are an error', async () => {
    const { manager, source } = database()
    render(<DataSourceCalendar dataSource={source} dataSourceManager={manager} startField='Nope' />)
    expect(await screen.findByText('The field "Nope" does not exist.')).toBeInTheDocument()
  })

  it('timeline: rows of the lookup with groups, open ends, another row is saved', async () => {
    const { manager, source } = database()
    render(
      <DataSourceTimeline
        dataSource={source}
        dataSourceManager={manager}
        defaultDate='2026-12-08'
        rowField='PersonId'
        rowGroupField='Team'
        {...common}
      />,
    )
    await waitFor(() => expect(box('Inside')).toBeInTheDocument())
    expect(shown()).toEqual(['Inside', 'Open end', 'Reaches in'])
    expect(screen.getByRole('button', { name: /Service/ })).toBeInTheDocument()
    expect(within(row('Anna')).getByText('Inside')).toBeInTheDocument()
    act(() => box('Inside').focus())
    press(' ', 'ArrowDown', ' ')
    await waitFor(async () => expect(((await source.getRecord({ id: 1 })) as any).personId).toBe(2))
    expect(((await source.getRecord({ id: 1 })) as any).from).toBe('2026-12-07T00:00:00')
    expect(within(row('Bernd')).getByText('Inside')).toBeInTheDocument()
  })
})
