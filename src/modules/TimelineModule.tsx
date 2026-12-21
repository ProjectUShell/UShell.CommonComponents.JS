import React from 'react'
import { IWidget } from 'ushell-modulebase'
import DataSourceTimeline from '../binding/DataSourceTimeline'
import { TimelineZoom } from '../calendar/calendarModel'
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

interface TimelineModuleParameters extends PlanningParameters {
  rowField: string
  rowGroupField?: string
  rowDescriptionField?: string
  rowHeader?: string
  rowHeaderWidth: number
  onlyUsedRows: boolean
  maxRows: number
  zoom: TimelineZoom
  zooms: TimelineZoom[]
  markConflicts: boolean
  canChangeRow: boolean
}

const TimelineModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<TimelineModuleParameters>(widget, timelineModule.parameters)
  if (m.problems) return <>{m.problems}</>
  return (
    <ModuleArea title={m.parameters.title}>
      <RecordTimeline key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName} {...m} />
    </ModuleArea>
  )
}

const RecordTimeline: React.FC<RecordModule<TimelineModuleParameters>> = (module) => {
  const { parameters: p, dataSource, manager, widget } = module
  const records = useModuleRecords(widget, dataSource, manager, p)
  const common = usePlanningProps(module, records)
  const shown = useShownTime(widget, p.zoom, p.zooms)
  return (
    <>
      <div className='min-h-48 flex-1'>
        <DataSourceTimeline
          {...common}
          rowField={p.rowField}
          rowGroupField={p.rowGroupField}
          rowDescriptionField={p.rowDescriptionField}
          rowHeader={p.rowHeader}
          rowHeaderWidth={p.rowHeaderWidth}
          onlyUsedRows={p.onlyUsedRows}
          maxRows={p.maxRows}
          defaultZoom={shown.view}
          onZoomChange={shown.onView}
          defaultDate={shown.date}
          onDateChange={shown.onDate}
          zooms={p.zooms}
          markConflicts={p.markConflicts}
          canChangeRow={p.canChangeRow}
        />
      </div>
      {records.dialog}
    </>
  )
}

const zooms: { value: TimelineZoom; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'year', label: 'Year' },
]

export const timelineModule: StandardModule = {
  widgetClass: 'timeline',
  title: 'Timeline',
  description:
    'Records as bars in rows, for example absences per employee. Bars can be moved, made longer and put into another row.',
  category: 'Planning',
  icon: 'clock',
  component: TimelineModule,
  parameters: [
    entityNameParameter,
    {
      name: 'rowField',
      title: 'Field of the rows',
      type: 'field',
      required: true,
      group: 'Data',
      description: 'Decides the row, usually a lookup, for example the employee.',
    },
    ...planningFields,
    ...recordDataParameters,
    {
      name: 'maxRows',
      title: 'Most rows',
      type: 'number',
      default: 200,
      group: 'Data',
      description: 'More rows are not loaded.',
    },
    titleParameter,
    layoutParameter,
    ...planningDisplay,
    {
      name: 'rowGroupField',
      title: 'Groups of the rows',
      type: 'field',
      fieldOf: 'rowField',
      group: 'Display',
      description: 'Field of the referenced entity, for example the department of the employee.',
    },
    {
      name: 'rowDescriptionField',
      title: 'Second line of the rows',
      type: 'field',
      fieldOf: 'rowField',
      group: 'Display',
      description: 'Field of the referenced entity, for example the role.',
    },
    {
      name: 'rowHeader',
      title: 'Heading of the rows',
      type: 'text',
      group: 'Display',
      description: 'For example "Employee".',
    },
    {
      name: 'rowHeaderWidth',
      title: 'Width of the row names',
      type: 'number',
      default: 200,
      group: 'Display',
      description: 'In pixels.',
    },
    {
      name: 'onlyUsedRows',
      title: 'Only rows with entries',
      type: 'boolean',
      default: false,
      group: 'Display',
      description: 'Hides rows without entries in the visible time.',
    },
    {
      name: 'markConflicts',
      title: 'Mark overlaps',
      type: 'boolean',
      default: false,
      group: 'Display',
      description: 'Marks entries of a row that overlap.',
    },
    {
      name: 'zoom',
      title: 'Zoom at the start',
      type: 'choice',
      default: 'month',
      choices: zooms,
      group: 'Display',
      description: 'The user can change it, it stays when the user comes back to the tab.',
    },
    {
      name: 'zooms',
      title: 'Zooms to choose from',
      type: 'choices',
      default: zooms.map((z) => z.value),
      choices: zooms,
      group: 'Display',
      description: 'With one zoom there is no choice.',
    },
    {
      name: 'canChangeRow',
      title: 'Move to another row',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'Off: entries can only be moved in time.',
    },
    ...recordBehaviorParameters,
  ],
  events: planningEvents,
  outputs: [],
}

export default TimelineModule
