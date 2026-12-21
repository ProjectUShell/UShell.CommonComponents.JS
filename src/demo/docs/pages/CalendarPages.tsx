import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/CalendarExamples'

const raw: string = require('!!raw-loader!../examples/CalendarExamples.tsx').default

const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
}> = ({ name, title, description }) => {
  const Component = ex[name] as React.FC
  return (
    <Example title={title} description={description} layout='free' code={region(raw, name)}>
      <Component />
    </Example>
  )
}

type Rows = React.ComponentProps<typeof PropsTable>['rows']

const baseRows: Rows = [
  { name: 'items', type: 'CalendarItem[]', description: 'Required. They are never changed.' },
  {
    name: 'categories',
    type: 'CalendarCategory[]',
    description: 'value, label, color (default slot 1 to 8) and icon.',
  },
  {
    name: 'legend',
    type: 'boolean',
    default: 'true',
    description: 'The categories above; a click hides their entries.',
  },
  {
    name: 'specialTimes',
    type: 'CalendarSpecialTime[]',
    description: 'Holidays and blocked times in the background.',
  },
  {
    name: 'date / defaultDate / onDateChange',
    type: "'YYYY-MM-DD' | Date",
    default: 'today',
    description: 'The day that decides what is shown; controlled or not.',
  },
  {
    name: 'onRangeChange',
    type: '({ start, end }) => void',
    description: 'First and last visible day, also at the start: load the items here.',
  },
  { name: 'weekStart', type: '0 | 1 | 6', default: '1', description: 'Sunday, Monday, Saturday.' },
  { name: 'onItemClick', type: '(item) => void', description: 'Click or Enter on an entry.' },
  {
    name: 'onChange',
    type: '(change: CalendarChange) => void',
    description: 'An entry was moved or its length changed. Without it nothing can be moved.',
  },
  {
    name: 'canChange',
    type: '(item, change?) => boolean',
    description: 'False: the entry cannot be moved; with change: it cannot go there.',
  },
  {
    name: 'onCreate',
    type: '(slot: CalendarSlot) => void',
    description: 'A free time was clicked or marked.',
  },
  { name: 'readOnly', type: 'boolean', default: 'false', description: 'Nothing can be changed.' },
  { name: 'renderItem', type: '(item) => ReactNode', description: 'Own content of an entry.' },
  { name: 'actions', type: 'ReactNode', description: 'Buttons in the toolbar.' },
  { name: 'toolbar', type: 'boolean', default: 'true', description: 'False: without toolbar.' },
  { name: 'loading', type: 'boolean', default: 'false', description: 'Shows a spinner.' },
  { name: 'locale', type: 'string', default: 'browser', description: 'Names and formats.' },
]

const itemRows: Rows = [
  { name: 'id / title', type: 'string | number / string', description: 'Required.' },
  {
    name: 'start',
    type: 'string | Date',
    description: "Required. 'YYYY-MM-DD' (all-day) or 'YYYY-MM-DDTHH:mm'.",
  },
  {
    name: 'end',
    type: 'string | Date | null',
    description:
      'All-day: the last day (inclusive); with a time: the end. Without: a day or an hour in the calendar, an open end in the timeline.',
  },
  {
    name: 'allDay',
    type: 'boolean',
    default: 'no time or 00:00',
    description: 'Set it when 00:00 is a real time.',
  },
  { name: 'category', type: 'unknown', description: 'Value of a category.' },
  { name: 'color / icon', type: 'ChartColor / string', description: 'Instead of the category.' },
  { name: 'description', type: 'string', description: 'Tooltip and agenda.' },
  { name: 'rowId', type: 'string | number | null', description: 'Timeline: the row.' },
  { name: 'readOnly', type: 'boolean', description: 'This entry cannot be moved.' },
  { name: 'data', type: 'T', description: 'Anything of the caller, e.g. the record.' },
]

const typeTables = (
  <>
    <PropsTable title='CalendarItem' rows={itemRows} />
    <PropsTable
      title='CalendarChange'
      rows={[
        { name: 'item', type: 'CalendarItem', description: 'The entry before the change.' },
        { name: 'kind', type: "'move' | 'resize'", description: 'What the user did.' },
        {
          name: 'start / end / allDay',
          type: 'string / string | null / boolean',
          description: 'The new time, in the form of the items. end stays null without an end.',
        },
        { name: 'rowId', type: 'string | number | null', description: 'Timeline: the new row.' },
      ]}
    />
    <PropsTable
      title='CalendarSpecialTime'
      rows={[
        { name: 'start / end', type: 'string | Date', description: 'Days (inclusive) or times.' },
        { name: 'label', type: 'string', description: 'Shown next to the day.' },
        {
          name: 'kind',
          type: "'holiday' | 'blocked'",
          default: "'holiday'",
          description: 'Like a weekend, or hatched.',
        },
        { name: 'rowId', type: 'string | number', description: 'Timeline: only in this row.' },
      ]}
    />
  </>
)

const entryKeys: [string, string][] = [
  ['Arrow keys (entry)', 'Go from entry to entry. With a picked up entry: move it.'],
  ['Space', 'Picks the entry up; drops it.'],
  ['Shift + arrow keys', 'With a picked up entry: change its end.'],
  ['Enter', 'Opens the entry; drops a picked up entry.'],
  ['Escape', 'Puts the entry back, also while dragging.'],
]

export const CalendarPage = () => (
  <DocPage
    title='Calendar'
    status='new'
    lead='Appointments and deadlines by month, week, day or as a list. Entries are moved and created with the mouse or the keyboard.'
    imports={['Calendar', 'applyCalendarChange']}
  >
    <Section title='Examples'>
      <E
        name='CalendarBasic'
        title='Basic'
        description='The calendar reports a change, the caller changes the items. Drag over days to create an entry, drag the edges of a bar to change its length.'
      />
      <E
        name='CalendarCategories'
        title='Categories and click'
        description='Color, icon and legend. A click on the legend hides entries.'
      />
      <E
        name='CalendarWeek'
        title='Week'
        description='Without weekend, visible and working hours, steps of 30 minutes. Overlapping entries share the width.'
      />
      <E name='CalendarDay' title='Day' description='views decides which views are offered.' />
      <E
        name='CalendarAgenda'
        title='Agenda'
        description='The month as a list, good for small screens and printing.'
      />
      <E
        name='CalendarSpecialTimes'
        title='Holidays and blocked times'
        description='The week starts on Sunday, no week numbers. canChange keeps the holiday free.'
      />
      <E
        name='CalendarMany'
        title='Many entries'
        description='What does not fit is behind "+n more".'
      />
      <E name='CalendarOwnContent' title='Read only, own content, language, actions' />
      <E
        name='CalendarControlled'
        title='Controlled date and visible days'
        description='onRangeChange tells which days are needed.'
      />
      <E name='CalendarLoading' title='Loading' />
    </Section>
    <Section title='Dates'>
      <Prose>
        Times are shown as they are written: <InlineCode>2026-12-24T09:00</InlineCode> is nine
        o'clock everywhere. A text with a time zone (<InlineCode>Z</InlineCode> or{' '}
        <InlineCode>+02:00</InlineCode>) and a <InlineCode>Date</InlineCode> are shown in the time
        of the browser. Changes are reported without time zone.
      </Prose>
      <Callout title='The last day belongs to it'>
        The end of an all-day entry is its last day, not the day after. Vacation from 24 to 31
        December ends on the 31st.
      </Callout>
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Give the calendar a height; the month then shows as many entries per day as fit.',
          'Load only the visible days with onRangeChange, or use DataSourceCalendar.',
          'Offer a form for the exact time (onItemClick).',
        ]}
        donts={[
          'More than eight categories.',
          'Recurring appointments as a rule: deliver the single appointments.',
          'A calendar for "who is busy when": use Timeline.',
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'Goes to the days (one stop) and to the entries (one stop).'],
          ['Arrow keys (day)', 'Go from day to day; Page up and down to another month.'],
          ['Enter (day)', 'Creates an entry, otherwise opens the day.'],
          ...entryKeys,
        ]}
      />
      <Prose>
        Each step of a move is announced to screen readers. With a finger the calendar scrolls;
        entries are changed in the form that opens with a tap.
      </Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        title='Calendar'
        rows={[
          ...baseRows,
          {
            name: 'view / defaultView / onViewChange',
            type: "'month' | 'week' | 'day' | 'agenda'",
            default: "'month'",
            description: 'The view; controlled or not.',
          },
          { name: 'views', type: 'CalendarView[]', default: 'all', description: 'To choose from.' },
          { name: 'weekends', type: 'boolean', default: 'true', description: 'False: Mon to Fri.' },
          { name: 'weekNumbers', type: 'boolean', default: 'true', description: 'ISO weeks.' },
          {
            name: 'hours',
            type: '{ from, to }',
            default: '0 to 24',
            description: 'Visible hours; entries outside extend them.',
          },
          { name: 'workingHours', type: '{ from, to }', description: 'Others are darker.' },
          { name: 'snapMinutes', type: 'number', default: '15', description: 'Steps of moving.' },
        ]}
      />
      {typeTables}
    </Section>
  </DocPage>
)

const timelineRows: Rows = [
  {
    name: 'rowHeader / rowHeaderWidth',
    type: 'string / number',
    default: "'' / 200",
    description: 'Heading and width of the names.',
  },
  {
    name: 'zoom / defaultZoom / onZoomChange',
    type: "'week' | 'month' | 'quarter' | 'year'",
    default: "'month'",
    description: 'The visible time; controlled or not.',
  },
  { name: 'zooms', type: 'TimelineZoom[]', default: 'all', description: 'To choose from.' },
  {
    name: 'markConflicts',
    type: 'boolean',
    default: 'false',
    description: 'Marks entries of a row that overlap.',
  },
  {
    name: 'canChangeRow',
    type: 'boolean',
    default: 'true',
    description: 'False: entries stay in their row.',
  },
  { name: 'renderRow', type: '(row) => ReactNode', description: 'Own content of a name.' },
  { name: 'emptyText', type: 'string', default: "'No rows'", description: 'Text without rows.' },
]

export const TimelinePage = () => (
  <DocPage
    title='Timeline'
    status='new'
    lead='One row per person, room or project with bars over the time: vacation, contracts, bookings.'
    imports={['Timeline', 'applyCalendarChange']}
  >
    <Section title='Examples'>
      <E
        name='TimelineBasic'
        title='Basic'
        description='Rows in groups that can be closed. Drag bars to other days or persons, drag over free days to create one.'
      />
      <E
        name='TimelineConflicts'
        title='Conflicts, holidays, days off'
        description='Overlapping entries stand below each other and are marked. canChangeRow false keeps them in their row.'
      />
      <E
        name='TimelineContracts'
        title='Years and open ends'
        description='An entry without end goes on until further notice.'
      />
      <E
        name='TimelineWeek'
        title='Week with times'
        description='Bars show the time of day; moving changes the day and keeps the time.'
      />
      <E name='TimelineReadOnly' title='Read only, quarter, without groups' />
      <E name='TimelineEmpty' title='Empty and loading' />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Put the group into the rows (team, building) when there are more than about ten.',
          'Mark conflicts when a row can only do one thing at a time.',
        ]}
        donts={['Dependencies between bars: this is no project plan.', 'Hundreds of rows at once.']}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'Goes to the headings of the groups and to the entries (one stop).'],
          ...entryKeys,
          ['Up / down', 'With a picked up entry: another row.'],
          ['Page up / down', 'With a picked up entry: a week.'],
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        title='Timeline'
        rows={[
          {
            name: 'rows',
            type: 'TimelineRow[]',
            description:
              'Required. id, title, description, group. Entries of other rows stand in "Not assigned".',
          },
          ...baseRows,
          ...timelineRows,
        ]}
      />
      {typeTables}
    </Section>
  </DocPage>
)

const bindingRows: Rows = [
  { name: 'dataSource', type: 'IDataSource', description: 'Required. The repository.' },
  {
    name: 'dataSourceManager',
    type: 'IDataSourceManagerWidget',
    description: 'Labels of lookups and the schema; in a module the widget host.',
  },
  {
    name: 'schemaRoot / layout',
    type: 'SchemaRoot / EntityLayout',
    description: 'As for the table.',
  },
  { name: 'startField', type: 'string', description: 'Required. Start or the only date.' },
  { name: 'endField', type: 'string', description: 'End; a date without time is the last day.' },
  { name: 'titleField', type: 'string', default: 'identity label', description: 'Text.' },
  {
    name: 'categoryField',
    type: 'string',
    description: 'Color and legend: known values, yes / no or a lookup.',
  },
  { name: 'descriptionFields', type: 'string[]', description: 'Tooltip and agenda, with labels.' },
  { name: 'allDay', type: 'boolean', default: 'false', description: 'Ignores the times.' },
  { name: 'filter', type: 'LogicalExpression', description: 'In addition to the visible time.' },
  { name: 'maxRecords', type: 'number', default: '1000', description: 'A note tells about more.' },
  { name: 'defaultValues', type: 'object', description: 'Values of a new record.' },
  {
    name: 'editForm / formProps',
    type: 'boolean / DataSourceFormProps',
    default: 'true',
    description: 'The form for new and existing records and its options.',
  },
  { name: 'onItemClick', type: '(record) => void', description: 'Instead of the form.' },
  { name: 'onCreate', type: '(slot) => void', description: 'Instead of the form.' },
  { name: 'canChange', type: '(record) => boolean', description: 'False: cannot be moved.' },
  { name: 'renderItem', type: '(record, text) => ReactNode', description: 'Own content.' },
  { name: 'onSaved', type: '() => void', description: 'After moving, saving or deleting.' },
  { name: 'reloadKey', type: 'unknown', description: 'Another value loads again.' },
]

const saving = (
  <Section title='Loading and saving'>
    <Prose>
      Only records of the visible time are loaded; the filter runs on the server. Moving shows the
      result at once and saves it with <InlineCode>entityUpdateMethod</InlineCode>. The message has
      an "Undo". When the server refuses, the entry goes back and the reason is shown. Moving is off
      when the schema does not allow changing the fields (setability) or the repository does not
      support updates.
    </Prose>
  </Section>
)

export const DataSourceCalendarPage = () => (
  <DocPage
    title='DataSourceCalendar'
    status='new'
    lead='The calendar of a data source: name the fields with the dates, the rest comes from the schema.'
    imports={['DataSourceCalendar']}
  >
    <Section title='Examples'>
      <E
        name='SourceCalendar'
        title='Start, end and category'
        description='A click opens the form, a free day a new record.'
      />
      <E
        name='SourceCalendarOptions'
        title='Filter, new records, rules, own content'
        description='Vacation of Clara Conrad cannot be moved.'
      />
    </Section>
    {saving}
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Only startField for a due date: records without a date are not shown.',
          'An index on the start field for large tables.',
        ]}
        donts={['Turning maxRecords up instead of setting a filter.']}
      />
    </Section>
    <Section title='Props'>
      <PropsTable title='DataSourceCalendar' rows={bindingRows} />
      <Prose>
        And the props of Calendar for the view: views, hours, weekStart, specialTimes, categories,
        readOnly and so on.
      </Prose>
    </Section>
  </DocPage>
)

export const DataSourceTimelinePage = () => (
  <DocPage
    title='DataSourceTimeline'
    status='new'
    lead='The timeline of a data source: the rows are the records of a lookup, e.g. the employees.'
    imports={['DataSourceTimeline']}
  >
    <Section title='Examples'>
      <E
        name='SourceTimeline'
        title='Rows from a lookup'
        description='rowGroupField is a field of the referenced entity. Dragging to another row changes the reference.'
      />
      <E
        name='SourceTimelineOptions'
        title='Rows from known values, only used ones'
        description='titleField shows the employee, onItemClick replaces the form.'
      />
    </Section>
    {saving}
    <Section title='Props'>
      <PropsTable
        title='DataSourceTimeline'
        rows={[
          {
            name: 'rowField',
            type: 'string',
            description: 'Required. Field that decides the row.',
          },
          {
            name: 'rows',
            type: 'TimelineRow[]',
            default: 'lookup or known values',
            description: 'Own rows.',
          },
          {
            name: 'rowGroupField / rowDescriptionField',
            type: 'string',
            description: 'Fields of the referenced entity: group and second line.',
          },
          {
            name: 'onlyUsedRows',
            type: 'boolean',
            default: 'false',
            description: 'Only rows with entries in the visible time.',
          },
          { name: 'maxRows', type: 'number', default: '200', description: 'Most loaded rows.' },
          ...bindingRows,
          ...timelineRows,
        ]}
      />
    </Section>
  </DocPage>
)
