/* What the calendar and the timeline have in common. */
import { useRef } from 'react'
import { IWidget } from 'ushell-modulebase'
import { maxRecordsParameter, newRecordEvent, recordOpenedEvent } from './commonParameters'
import { ModuleEvent, ModuleParameter } from './moduleDescription'
import { ModuleRecords, RecordModule, RecordParameters, useReloadKey } from './moduleRecords'
import { fireModuleEvent, useViewState } from './moduleRuntime'

export interface PlanningParameters extends RecordParameters {
  entityName: string
  storeName?: string
  title?: string
  startField: string
  endField?: string
  titleField?: string
  categoryField?: string
  descriptionFields?: string[]
  allDay: boolean
  legend: boolean
  weekStart: 0 | 1 | 6
  maxRecords: number
}

/** the props of DataSourceCalendar and DataSourceTimeline that come from the common parameters */
export function usePlanningProps(
  { parameters: p, dataSource, manager, widget }: RecordModule<PlanningParameters>,
  records: ModuleRecords,
) {
  const { reloadKey, announce } = useReloadKey(records.schema.name)
  return {
    dataSource,
    dataSourceManager: manager,
    layout: p.layoutDescription,
    startField: p.startField,
    endField: p.endField,
    titleField: p.titleField,
    categoryField: p.categoryField,
    descriptionFields: p.descriptionFields,
    allDay: p.allDay,
    legend: p.legend,
    weekStart: p.weekStart,
    readOnly: p.readOnly,
    filter: records.filter,
    maxRecords: p.maxRecords,
    reloadKey,
    // the dialog of the module does it, with the same rules as in the other modules
    editForm: false,
    onItemClick: records.opens ? records.open : undefined,
    onCreate: records.creates
      ? (_slot: unknown, values: { [field: string]: unknown }) => records.create(values)
      : undefined,
    onSaved: () => {
      announce()
      fireModuleEvent(widget.current, 'changed', { entityName: records.schema.name })
    },
  }
}

/** the shown day and view, still there after switching tabs */
export function useShownTime<V extends string>(
  widget: React.MutableRefObject<IWidget>,
  start: V,
  choices: V[],
): { view: V; date?: string; onView: (view: V) => void; onDate: (date: string) => void } {
  const { initial, save } = useViewState<{ view: V; date?: string }>(widget)
  const shown = useRef<{ view: V; date?: string }>({
    view: initial.view ?? start,
    date: initial.date,
  })
  const remember = (changes: Partial<{ view: V; date: string }>) => {
    shown.current = { ...shown.current, ...changes }
    save(shown.current)
  }
  const { view } = shown.current
  return {
    view: choices.includes(view) ? view : choices[0],
    date: initial.date,
    onView: (v) => remember({ view: v }),
    onDate: (date) => remember({ date }),
  }
}

export const planningFields: ModuleParameter[] = [
  {
    name: 'startField',
    title: 'Field with the start',
    type: 'field',
    required: true,
    group: 'Data',
    description: 'The start, or the only date, for example a due date.',
  },
  {
    name: 'endField',
    title: 'Field with the end',
    type: 'field',
    group: 'Data',
    description: 'A date without time counts as the last day.',
  },
  {
    name: 'categoryField',
    title: 'Field of the color',
    type: 'field',
    group: 'Data',
    description:
      'Known values, yes / no or a lookup. A legend shows the colors and hides single ones.',
  },
  maxRecordsParameter(1000),
]

export const planningDisplay: ModuleParameter[] = [
  {
    name: 'titleField',
    title: 'Text of the entries',
    type: 'field',
    group: 'Display',
    description: 'Default: the label field of the schema.',
  },
  {
    name: 'descriptionFields',
    title: 'More fields',
    type: 'fields',
    group: 'Display',
    description: 'Shown in the tooltip of an entry.',
  },
  {
    name: 'allDay',
    title: 'Whole days',
    type: 'boolean',
    default: false,
    group: 'Display',
    description:
      'Times of the fields are ignored. Without it entries that start at 00:00 count as whole days.',
  },
  {
    name: 'legend',
    title: 'Legend',
    type: 'boolean',
    default: true,
    group: 'Display',
    description: 'The colors above the entries, when there is a field of the color.',
  },
  {
    name: 'weekStart',
    title: 'First day of the week',
    type: 'choice',
    default: 1,
    choices: [
      { value: 1, label: 'Monday' },
      { value: 0, label: 'Sunday' },
      { value: 6, label: 'Saturday' },
    ],
    group: 'Display',
    description: 'Where a week starts.',
  },
]

export const planningEvents: ModuleEvent[] = [
  recordOpenedEvent,
  {
    ...newRecordEvent,
    description: 'A free time was clicked or marked. values also has the start and the end.',
  },
  {
    name: 'changed',
    title: 'Entry changed',
    description: 'An entry was moved or its length was changed, and saved.',
    args: [{ name: 'entityName', description: 'Entity of the module.' }],
  },
]
