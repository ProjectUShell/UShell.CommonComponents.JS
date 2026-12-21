import React from 'react'
import { IWidget } from 'ushell-modulebase'
import DataSourceCalendar from '../binding/DataSourceCalendar'
import { CalendarView } from '../calendar/calendarModel'
import {
  entityNameParameter,
  layoutParameter,
  recordBehaviorParameters,
  recordDataParameters,
  titleParameter,
} from './commonParameters'
import { StandardModule } from './moduleDescription'
import { ModuleArea } from './ModuleFrame'
import { RecordModule, useModuleRecords, useRecordModule } from './moduleRecords'
import {
  planningDisplay,
  planningEvents,
  planningFields,
  PlanningParameters,
  usePlanningProps,
  useShownTime,
} from './planningParameters'

interface Hours {
  from: number
  to: number
}

interface CalendarModuleParameters extends PlanningParameters {
  view: CalendarView
  views: CalendarView[]
  weekends: boolean
  weekNumbers: boolean
  hours?: Hours
  workingHours?: Hours
  snapMinutes: number
}

const CalendarModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<CalendarModuleParameters>(widget, calendarModule.parameters)
  if (m.problems) return <>{m.problems}</>
  return (
    <ModuleArea title={m.parameters.title}>
      <RecordCalendar key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName} {...m} />
    </ModuleArea>
  )
}

const RecordCalendar: React.FC<RecordModule<CalendarModuleParameters>> = (module) => {
  const { parameters: p, dataSource, manager, widget } = module
  const records = useModuleRecords(widget, dataSource, manager, p)
  const common = usePlanningProps(module, records)
  const shown = useShownTime(widget, p.view, p.views)
  return (
    <>
      <div className='min-h-64 flex-1'>
        <DataSourceCalendar
          {...common}
          defaultView={shown.view}
          onViewChange={shown.onView}
          defaultDate={shown.date}
          onDateChange={shown.onDate}
          views={p.views}
          weekends={p.weekends}
          weekNumbers={p.weekNumbers}
          hours={p.hours}
          workingHours={p.workingHours}
          snapMinutes={p.snapMinutes}
        />
      </div>
      {records.dialog}
    </>
  )
}

const views: { value: CalendarView; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
  { value: 'agenda', label: 'Agenda' },
]

export const calendarModule: StandardModule = {
  widgetClass: 'calendar',
  title: 'Calendar',
  description:
    'Records with a date as month, week, day or agenda. Entries can be moved, a click on a free time creates a record.',
  category: 'Planning',
  icon: 'calendar',
  component: CalendarModule,
  parameters: [
    entityNameParameter,
    ...planningFields,
    ...recordDataParameters,
    titleParameter,
    layoutParameter,
    ...planningDisplay,
    {
      name: 'view',
      title: 'View at the start',
      type: 'choice',
      default: 'month',
      choices: views,
      group: 'Display',
      description: 'The user can change it, it stays when the user comes back to the tab.',
    },
    {
      name: 'views',
      title: 'Views to choose from',
      type: 'choices',
      default: views.map((v) => v.value),
      choices: views,
      group: 'Display',
      description: 'With one view there is no choice.',
    },
    {
      name: 'weekends',
      title: 'Weekends',
      type: 'boolean',
      default: true,
      group: 'Display',
      description: 'Off: only Monday to Friday.',
    },
    {
      name: 'weekNumbers',
      title: 'Week numbers',
      type: 'boolean',
      default: true,
      group: 'Display',
      description: 'Numbers of the weeks in the month.',
    },
    {
      name: 'hours',
      title: 'Visible hours',
      type: 'range',
      group: 'Display',
      description:
        'Hours of week and day, for example { "from": 7, "to": 20 }. Earlier and later entries extend it.',
    },
    {
      name: 'workingHours',
      title: 'Working hours',
      type: 'range',
      group: 'Display',
      description: 'Other hours have a darker background.',
    },
    {
      name: 'snapMinutes',
      title: 'Steps in minutes',
      type: 'number',
      default: 15,
      group: 'Behavior',
      description: 'Steps when an entry is moved in week and day.',
    },
    ...recordBehaviorParameters,
  ],
  events: planningEvents,
  outputs: [],
}

export default CalendarModule
