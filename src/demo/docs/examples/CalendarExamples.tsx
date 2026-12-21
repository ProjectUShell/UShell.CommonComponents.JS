import React, { useMemo, useState } from 'react'
import {
  applyCalendarChange,
  Button,
  Calendar,
  CalendarCategory,
  CalendarChange,
  CalendarItem,
  CalendarSlot,
  CalendarSpecialTime,
  CalendarView,
  DataSourceCalendar,
  DataSourceTimeline,
  LocalStoreDataSourceManager,
  Timeline,
  TimelineRow,
} from '../../../index'

// ------------------------------------------------------------------ sample data around today
const pad = (n: number): string => String(n).padStart(2, '0')
const day = (offset: number): string => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const kinds: CalendarCategory[] = [
  { value: 'meeting', label: 'Meeting', icon: 'users' },
  { value: 'travel', label: 'Business trip', icon: 'map-pin' },
  { value: 'deadline', label: 'Deadline', icon: 'clock' },
]
const appointments: CalendarItem[] = [
  { id: 1, title: 'Trade fair', start: day(-3), end: day(1), category: 'travel' },
  {
    id: 2,
    title: 'Team meeting',
    start: `${day(0)}T09:00`,
    end: `${day(0)}T10:00`,
    category: 'meeting',
  },
  {
    id: 3,
    title: 'Customer call',
    start: `${day(0)}T09:30`,
    end: `${day(0)}T10:30`,
    category: 'meeting',
  },
  {
    id: 4,
    title: 'Tax return',
    start: day(4),
    category: 'deadline',
    description: 'To the tax office',
  },
  {
    id: 5,
    title: 'Workshop',
    start: `${day(2)}T13:00`,
    end: `${day(2)}T16:30`,
    category: 'meeting',
  },
  { id: 6, title: 'Visit in Vienna', start: day(8), end: day(10), category: 'travel' },
]

const team: TimelineRow[] = [
  { id: 1, title: 'Anna Adler', description: 'Lead', group: 'Sales' },
  { id: 2, title: 'Bernd Berger', group: 'Sales' },
  { id: 3, title: 'Clara Conrad', description: 'Lead', group: 'Service' },
  { id: 4, title: 'David Dietrich', description: 'Part-time', group: 'Service' },
]
const absenceKinds: CalendarCategory[] = [
  { value: 'vacation', label: 'Vacation', icon: 'sun' },
  { value: 'training', label: 'Training' },
  { value: 'illness', label: 'Illness' },
]
const absences: CalendarItem[] = [
  { id: 1, rowId: 1, title: 'Vacation', start: day(-6), end: day(3), category: 'vacation' },
  { id: 2, rowId: 1, title: 'Sales training', start: day(2), end: day(5), category: 'training' },
  { id: 3, rowId: 2, title: 'Ill', start: day(-2), end: day(0), category: 'illness' },
  { id: 4, rowId: 3, title: 'Vacation', start: day(6), end: day(14), category: 'vacation' },
  { id: 5, rowId: 4, title: 'First aid', start: day(1), end: day(1), category: 'training' },
]

/** the caller holds the items */
function useItems(initial: CalendarItem[]) {
  const [items, setItems] = useState(initial)
  const change = (c: CalendarChange) =>
    setItems((all) => all.map((i) => (i.id == c.item.id ? applyCalendarChange(c) : i)))
  const add = (slot: CalendarSlot) =>
    setItems((all) => [...all, { id: Date.now(), title: 'New entry', ...slot }])
  return { items, change, add }
}

// ================================================================== Calendar

// #region CalendarBasic
export const CalendarBasic = () => {
  // const [items, setItems] = useState(appointments)
  // const change = (c) =>
  //   setItems((all) => all.map((i) => (i.id == c.item.id ? applyCalendarChange(c) : i)))
  // const add = (slot) => setItems((all) => [...all, { id: newId(), title: 'New entry', ...slot }])
  const { items, change, add } = useItems(appointments)
  return (
    <div className='h-[36rem]'>
      <Calendar items={items} onChange={change} onCreate={add} />
    </div>
  )
}
// #endregion

// #region CalendarCategories
export const CalendarCategories = () => {
  const { items, change } = useItems(appointments)
  const [opened, setOpened] = useState('-')
  return (
    <div className='flex flex-col gap-2'>
      <div className='h-[36rem]'>
        <Calendar
          aria-label='Appointments by kind'
          items={items}
          // colors 1 to 8 by position; `color` sets another one
          categories={[...kinds.slice(0, 2), { ...kinds[2], color: 'var(--us-danger)' }]}
          onChange={change}
          onItemClick={(i) => setOpened(i.title)}
        />
      </div>
      <span className='text-sm text-fg-muted'>Opened: {opened}</span>
    </div>
  )
}
// #endregion

// #region CalendarWeek
export const CalendarWeek = () => {
  const { items, change, add } = useItems(appointments)
  return (
    <div className='h-[32rem]'>
      <Calendar
        aria-label='Working week'
        items={items}
        categories={kinds}
        legend={false}
        defaultView='week'
        weekends={false}
        hours={{ from: 7, to: 20 }}
        workingHours={{ from: 8, to: 17 }}
        snapMinutes={30}
        onChange={change}
        onCreate={add}
      />
    </div>
  )
}
// #endregion

// #region CalendarDay
export const CalendarDay = () => {
  const { items, change, add } = useItems(appointments)
  return (
    <div className='h-96'>
      <Calendar
        aria-label='One day'
        items={items}
        categories={kinds}
        views={['day', 'week']}
        hours={{ from: 7, to: 19 }}
        onChange={change}
        onCreate={add}
      />
    </div>
  )
}
// #endregion

// #region CalendarAgenda
export const CalendarAgenda = () => (
  <div className='h-80'>
    <Calendar
      aria-label='Agenda'
      items={appointments}
      categories={kinds}
      views={['agenda']}
      onItemClick={(i) => console.log('open', i.id)}
    />
  </div>
)
// #endregion

// #region CalendarSpecialTimes
export const CalendarSpecialTimes = () => {
  const { items, change } = useItems(appointments)
  const [view, setView] = useState<CalendarView>('month')
  const special: CalendarSpecialTime[] = [
    { start: day(5), label: 'Holiday' },
    { start: day(-8), end: day(-6), label: 'Closed', kind: 'blocked' },
    { start: `${day(0)}T12:00`, end: `${day(0)}T13:00`, label: 'Lunch', kind: 'blocked' },
  ]
  return (
    <div className='h-[36rem]'>
      <Calendar
        aria-label='With holidays'
        items={items}
        specialTimes={special}
        view={view}
        onViewChange={setView}
        weekStart={0}
        weekNumbers={false}
        onChange={change}
        // nothing on the holiday
        canChange={(_item, c) => !c || c.start.substring(0, 10) != day(5)}
      />
    </div>
  )
}
// #endregion

// #region CalendarMany
export const CalendarMany = () => (
  <div className='h-[32rem]'>
    <Calendar
      aria-label='Many entries'
      items={Array.from({ length: 9 }, (_, i) => ({
        id: i,
        title: `Order ${4711 + i}`,
        start: day(i < 7 ? 0 : 1),
        category: kinds[i % 3].value,
        readOnly: i == 0,
      }))}
      categories={kinds}
      onItemClick={() => undefined}
    />
  </div>
)
// #endregion

// #region CalendarOwnContent
export const CalendarOwnContent = () => (
  <div className='h-[32rem]'>
    <Calendar
      aria-label='Own content'
      items={appointments}
      categories={kinds}
      readOnly
      locale='de-DE'
      actions={
        <Button size='small' onClick={() => window.print()}>
          Print
        </Button>
      }
      renderItem={(i) => (
        <span className='flex min-w-0 items-center gap-1'>
          <span className='truncate font-semibold'>{i.title}</span>
          {i.category == 'deadline' && <strong className='text-danger'>!</strong>}
        </span>
      )}
    />
  </div>
)
// #endregion

// #region CalendarControlled
export const CalendarControlled = () => {
  const [date, setDate] = useState(day(0))
  const [range, setRange] = useState('')
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-center gap-2 text-sm'>
        <Button size='small' onClick={() => setDate('2027-01-01')}>
          January 2027
        </Button>
        <span className='text-fg-muted'>Visible: {range}</span>
      </div>
      <div className='h-[28rem]'>
        <Calendar
          aria-label='Controlled'
          items={appointments}
          date={date}
          onDateChange={setDate}
          // load the entries of these days here
          onRangeChange={(r) => setRange(`${r.start} to ${r.end}`)}
          views={['month']}
        />
      </div>
    </div>
  )
}
// #endregion

// #region CalendarLoading
export const CalendarLoading = () => (
  <div className='h-96'>
    <Calendar aria-label='Loading' items={[]} loading />
  </div>
)
// #endregion

// ================================================================== Timeline

// #region TimelineBasic
export const TimelineBasic = () => {
  const { items, change, add } = useItems(absences)
  return (
    <div className='h-80'>
      <Timeline
        rows={team}
        items={items}
        categories={absenceKinds}
        rowHeader='Employee'
        onChange={change}
        onCreate={add}
      />
    </div>
  )
}
// #endregion

// #region TimelineConflicts
export const TimelineConflicts = () => {
  const { items, change } = useItems(absences)
  return (
    <div className='h-80'>
      <Timeline
        aria-label='Absences with conflicts'
        rows={team}
        items={items}
        categories={absenceKinds}
        markConflicts
        // entries stay with their person
        canChangeRow={false}
        specialTimes={[
          { start: day(5), label: 'Holiday' },
          { start: day(-1), end: day(1), label: 'Day off', kind: 'blocked', rowId: 4 },
        ]}
        onChange={change}
      />
    </div>
  )
}
// #endregion

// #region TimelineContracts
export const TimelineContracts = () => (
  <div className='h-72'>
    <Timeline
      aria-label='Contracts'
      rows={[
        { id: 'a', title: 'Office Bonn' },
        { id: 'b', title: 'Warehouse Cologne' },
        { id: 'c', title: 'Vehicle fleet' },
      ]}
      items={[
        { id: 1, rowId: 'a', title: 'Lease', start: day(-900) },
        { id: 2, rowId: 'b', title: 'Lease 1', start: day(-400), end: day(-60), color: 'muted' },
        { id: 3, rowId: 'b', title: 'Lease 2', start: day(-59), end: day(500) },
        { id: 4, rowId: 'c', title: 'Leasing', start: day(-100), end: day(90), color: 3 },
      ]}
      defaultZoom='year'
      zooms={['quarter', 'year']}
      onItemClick={(i) => console.log('open', i.id)}
    />
  </div>
)
// #endregion

// #region TimelineWeek
export const TimelineWeek = () => {
  const { items, change } = useItems([
    { id: 1, rowId: 'r1', title: 'Meeting', start: `${day(0)}T09:00`, end: `${day(0)}T12:00` },
    { id: 2, rowId: 'r1', title: 'Interview', start: `${day(0)}T13:00`, end: `${day(0)}T18:00` },
    { id: 3, rowId: 'r2', title: 'Workshop', start: `${day(-1)}T08:00`, end: `${day(1)}T17:00` },
  ])
  return (
    <div className='h-52'>
      <Timeline
        aria-label='Rooms'
        rows={[
          { id: 'r1', title: 'Room 1' },
          { id: 'r2', title: 'Room 2' },
        ]}
        items={items}
        zoom='week'
        zooms={['week']}
        rowHeaderWidth={120}
        renderRow={(r) => <strong>{r.title}</strong>}
        onChange={change}
      />
    </div>
  )
}
// #endregion

// #region TimelineReadOnly
export const TimelineReadOnly = () => (
  <div className='h-72'>
    <Timeline
      aria-label='Read only'
      rows={team.map((r) => ({ ...r, group: undefined }))}
      items={absences}
      defaultZoom='quarter'
      readOnly
    />
  </div>
)
// #endregion

// #region TimelineEmpty
export const TimelineEmpty = () => (
  <div className='grid h-56 gap-4 md:grid-cols-2'>
    <Timeline aria-label='Empty' rows={[]} items={[]} emptyText='No employees' zooms={['month']} />
    <Timeline aria-label='Loading' rows={[]} items={[]} loading zooms={['month']} />
  </div>
)
// #endregion

// ================================================================== data source

const f = (name: string, type: string, extra: object = {}) => ({
  name,
  type,
  required: false,
  setabilityFlags: 7,
  filterable: 1,
  ...extra,
})
const entity = (name: string, fields: object[], indices: object[] = []) => ({
  name,
  namePlural: name + 's',
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }, ...indices],
  fields: [f('Id', 'Int32', { required: true, dbGeneratedIdentity: true }), ...fields],
})
const absenceSchema: any = {
  entities: [
    entity('Employee', [
      f('Name', 'String', { identityLabel: true, required: true }),
      f('Team', 'String'),
    ]),
    entity(
      'Absence',
      [
        f('Title', 'String', { identityLabel: true, required: true }),
        f('From', 'Date', { required: true }),
        f('To', 'Date'),
        f('Kind', 'Int32', { knownValueRangeName: 'Kind' }),
        f('EmployeeId', 'Int32', { required: true }),
        f('Remark', 'String'),
      ],
      [{ name: 'FK_Employee', unique: false, memberFieldNames: ['EmployeeId'] }],
    ),
  ],
  relations: [
    {
      name: 'Employee_Absence',
      primaryEntityName: 'Employee',
      foreignEntityName: 'Absence',
      foreignKeyIndexName: 'FK_Employee',
      isLookupRelation: true,
      foreignEntityIsMultiple: true,
      primaryNavigationName: 'Absences',
      foreignNavigationName: 'Employee',
    },
  ],
  knownValueRanges: [
    {
      name: 'Kind',
      knownValues: [
        { valueSerialized: '1', label: 'Vacation' },
        { valueSerialized: '2', label: 'Training' },
        { valueSerialized: '3', label: 'Illness' },
      ],
    },
  ],
}
let manager: LocalStoreDataSourceManager | null = null
/** employees and absences in the browser; a module gets the same interface from its host */
export function useAbsences(): LocalStoreDataSourceManager {
  return useMemo(() => {
    if (manager) return manager
    manager = new LocalStoreDataSourceManager(absenceSchema, 'docs-calendar')
    const store = (name: string): any => manager!.tryGetDataSource(name)
    store('Employee').setAllRecords(team.map((r) => ({ Id: r.id, Name: r.title, Team: r.group })))
    store('Absence').setAllRecords(
      absences.map((a) => ({
        Id: a.id,
        Title: a.title,
        From: a.start,
        To: a.end,
        Kind: { vacation: 1, training: 2, illness: 3 }[a.category as string],
        EmployeeId: a.rowId,
        Remark: a.id == 2 ? 'Hotel is booked' : null,
      })),
    )
    return manager
  }, [])
}

// #region SourceCalendar
export const SourceCalendar = () => {
  const db = useAbsences()
  return (
    <div className='h-[36rem]'>
      <DataSourceCalendar
        dataSource={db.tryGetDataSource('Absence')}
        dataSourceManager={db}
        startField='From'
        endField='To'
        categoryField='Kind'
        descriptionFields={['EmployeeId', 'Remark']}
      />
    </div>
  )
}
// #endregion

// #region SourceCalendarOptions
export const SourceCalendarOptions = () => {
  const db = useAbsences()
  return (
    <div className='h-[30rem]'>
      <DataSourceCalendar
        aria-label='Vacation only'
        dataSource={db.tryGetDataSource('Absence')}
        dataSourceManager={db}
        startField='From'
        endField='To'
        views={['month', 'agenda']}
        // which records, in addition to the visible time
        filter={{
          matchAll: true,
          negate: false,
          predicates: [{ fieldName: 'Kind', operator: '=', valueSerialized: '1' }],
          subTree: [],
        }}
        // new records of this calendar
        defaultValues={{ Title: 'Vacation', Kind: 1 }}
        canChange={(r: any) => r.EmployeeId != 3}
        renderItem={(_record, text) => `${text('EmployeeId')}: ${text('Title')}`}
      />
    </div>
  )
}
// #endregion

// #region SourceTimeline
export const SourceTimeline = () => {
  const db = useAbsences()
  return (
    <div className='h-96'>
      <DataSourceTimeline
        dataSource={db.tryGetDataSource('Absence')}
        dataSourceManager={db}
        rowField='EmployeeId'
        rowGroupField='Team'
        startField='From'
        endField='To'
        categoryField='Kind'
        markConflicts
      />
    </div>
  )
}
// #endregion

// #region SourceTimelineOptions
export const SourceTimelineOptions = () => {
  const db = useAbsences()
  const [opened, setOpened] = useState('-')
  return (
    <div className='flex flex-col gap-2'>
      <div className='h-64'>
        <DataSourceTimeline
          aria-label='Absences by kind'
          dataSource={db.tryGetDataSource('Absence')}
          dataSourceManager={db}
          // known values are rows too
          rowField='Kind'
          rowHeader='Kind'
          onlyUsedRows
          startField='From'
          endField='To'
          titleField='EmployeeId'
          defaultZoom='quarter'
          readOnly
          onItemClick={(r: any) => setOpened(r.Title)}
        />
      </div>
      <span className='text-sm text-fg-muted'>Opened: {opened}</span>
    </div>
  )
}
// #endregion
