import React, { useState } from 'react'
import { IWidget } from 'ushell-modulebase'
import DataSourceKanban from '../binding/DataSourceKanban'
import { KanbanColumn } from '../boards/kanbanModel'
import SearchInput from '../controls/SearchInput'
import {
  entityNameParameter,
  layoutParameter,
  maxRecordsParameter,
  newRecordEvent,
  recordBehaviorParameters,
  recordDataParameters,
  recordEventArgs,
  recordOpenedEvent,
  titleParameter,
} from './commonParameters'
import { StandardModule } from './moduleDescription'
import { ModuleArea } from './ModuleFrame'
import {
  RecordModule,
  RecordParameters,
  useModuleRecords,
  useRecordModule,
  useReloadKey,
} from './moduleRecords'
import { fireModuleEvent, recordArgs, useViewState } from './moduleRuntime'

interface KanbanModuleParameters extends RecordParameters {
  entityName: string
  storeName?: string
  title?: string
  columnField: string
  columns?: KanbanColumn[]
  limits?: { [value: string]: number }
  limitMode: 'warn' | 'block'
  titleField?: string
  cardFields?: string[]
  priorityField?: string
  moveMenu: boolean
  showSearch: boolean
  maxRecords: number
}

const KanbanModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<KanbanModuleParameters>(widget, kanbanModule.parameters)
  if (m.problems) return <>{m.problems}</>
  return (
    <ModuleArea title={m.parameters.title}>
      <RecordBoard key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName} {...m} />
    </ModuleArea>
  )
}

const RecordBoard: React.FC<RecordModule<KanbanModuleParameters>> = ({
  parameters: p,
  dataSource,
  manager,
  widget,
}) => {
  const records = useModuleRecords(widget, dataSource, manager, p)
  const { reloadKey, announce } = useReloadKey(records.schema.name)
  const { initial, save } = useViewState<{ search: string }>(widget)
  const [search, setSearch] = useState(initial.search ?? '')
  return (
    <>
      {(p.showSearch || records.newButton) && (
        <div className='flex flex-wrap items-center gap-2'>
          {records.newButton}
          {p.showSearch && (
            <div className='ml-auto w-60 max-w-full'>
              <SearchInput
                aria-label='Search'
                defaultValue={search}
                onSearch={(text) => {
                  setSearch(text)
                  save({ search: text })
                }}
              />
            </div>
          )}
        </div>
      )}
      <div className='min-h-48 flex-1'>
        <DataSourceKanban
          dataSource={dataSource}
          dataSourceManager={manager}
          layout={p.layoutDescription}
          columnField={p.columnField}
          columns={p.columns}
          limits={p.limits}
          limitMode={p.limitMode}
          titleField={p.titleField}
          cardFields={p.cardFields}
          priorityField={p.priorityField}
          moveMenu={p.moveMenu}
          readOnly={p.readOnly}
          filter={records.filter}
          search={search}
          maxRecords={p.maxRecords}
          reloadKey={reloadKey}
          onCardClick={records.opens ? records.open : undefined}
          onMoved={(move) => {
            announce()
            const moved: any = move.changedCards[move.changedCards.length - 1]
            fireModuleEvent(widget.current, 'moved', {
              ...recordArgs(dataSource, moved, p.layoutDescription),
              from: move.from,
              to: move.to,
            })
          }}
        />
      </div>
      {records.dialog}
    </>
  )
}

export const kanbanModule: StandardModule = {
  widgetClass: 'kanban',
  title: 'Board',
  description:
    'Records as cards in columns, for example tasks by status. Moving a card changes the field of the columns at once.',
  category: 'Planning',
  icon: 'kanban',
  component: KanbanModule,
  parameters: [
    entityNameParameter,
    {
      name: 'columnField',
      title: 'Field of the columns',
      type: 'field',
      required: true,
      group: 'Data',
      description:
        'Decides the column of a card: a field with known values, a lookup, yes / no or any other field.',
    },
    {
      name: 'priorityField',
      title: 'Field of the order',
      type: 'field',
      group: 'Data',
      description:
        'Number field with the order inside a column; the user can change it. Without it the cards are sorted by the title.',
    },
    ...recordDataParameters,
    maxRecordsParameter(500),
    titleParameter,
    layoutParameter,
    {
      name: 'columns',
      title: 'Columns',
      type: 'items',
      group: 'Display',
      description:
        'Only these columns, in this order. Default: the known values, the records of the lookup, otherwise the values that occur.',
      items: [
        {
          name: 'value',
          title: 'Value',
          type: 'value',
          required: true,
          description: 'Value of the field.',
        },
        {
          name: 'title',
          title: 'Heading',
          type: 'text',
          description: 'Default: the label of the value.',
        },
        {
          name: 'color',
          title: 'Color',
          type: 'text',
          description: 'CSS color of the line above the heading, for example var(--us-success).',
        },
        { name: 'limit', title: 'Most cards', type: 'number', description: 'See limitMode.' },
      ],
    },
    {
      name: 'limits',
      title: 'Most cards per column',
      type: 'values',
      group: 'Display',
      description: 'By value, for example { "2": 5 }, when the columns come from the schema.',
    },
    {
      name: 'titleField',
      title: 'Heading of the cards',
      type: 'field',
      group: 'Display',
      description: 'Default: the label field of the schema.',
    },
    {
      name: 'cardFields',
      title: 'Fields on the cards',
      type: 'fields',
      group: 'Display',
      description: 'Further fields, with labels and formats of the layout.',
    },
    {
      name: 'limitMode',
      title: 'Too many cards',
      type: 'choice',
      default: 'warn',
      choices: [
        { value: 'warn', label: 'Mark the column' },
        { value: 'block', label: 'Refuse the card' },
      ],
      group: 'Behavior',
      description: 'What happens when a column has more cards than allowed.',
    },
    {
      name: 'showSearch',
      title: 'Search field',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'Free text search above the board.',
    },
    {
      name: 'moveMenu',
      title: 'Menu to move cards',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'A menu on every card, for touch screens and keyboards.',
    },
    ...recordBehaviorParameters,
  ],
  events: [
    recordOpenedEvent,
    newRecordEvent,
    {
      name: 'moved',
      title: 'Card moved',
      description: 'A card was moved and saved.',
      args: [
        ...recordEventArgs,
        { name: 'from', description: 'Former value of the column field.' },
        { name: 'to', description: 'New value of the column field.' },
      ],
    },
  ],
  outputs: [],
}

export default KanbanModule
