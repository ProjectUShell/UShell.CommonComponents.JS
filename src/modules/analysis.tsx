/* What charts and key figures have in common: format, filter and the records behind a value. */
import React, { useMemo, useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { combineExpressions } from '../binding/columnFilters'
import DataSourceTable from '../binding/DataSourceTable'
import { entityLayoutOf } from '../binding/schemaFields'
import Button from '../controls/Button'
import Dialog from '../controls/Dialog'
import {
  entityNameParameter,
  filterParameter,
  fixedValuesParameter,
  layoutParameter,
  maxRecordsParameter,
  storeNameParameter,
  titleParameter,
} from './commonParameters'
import { ModuleEvent, ModuleParameter } from './moduleDescription'
import { RecordModule } from './moduleRecords'
import { fireModuleEvent, valuesToExpression } from './moduleRuntime'

export interface AnalysisParameters {
  entityName: string
  storeName?: string
  title?: string
  layoutDescription?: LayoutDescriptionRoot
  fixedValues?: { [field: string]: unknown }
  filter?: LogicalExpression
  showRecords: boolean
}

/** the records behind a value: a command, otherwise a dialog with a table */
export function useDrillDown({
  parameters: p,
  dataSource,
  manager,
  widget,
}: RecordModule<AnalysisParameters>): {
  /** filter and fixedValues together */
  filter: LogicalExpression | null
  /** undefined when a click does nothing */
  open?: (filter: LogicalExpression | null, label: string, value: unknown) => void
  dialog: React.ReactNode
} {
  const [shown, setShown] = useState<{ filter: LogicalExpression | null; label: string } | null>(
    null,
  )
  const schema = dataSource.entitySchema!
  const own: LogicalExpression | null = useMemo(
    () => combineExpressions([p.filter, valuesToExpression(p.fixedValues)]) ?? null,
    [p.filter, p.fixedValues],
  )
  const command: boolean = !!widget.current.state.unitOfWork?.events?.recordsOpened
  const plural: string =
    entityLayoutOf(p.layoutDescription, schema.name)?.displayLabelPlural ||
    schema.namePlural ||
    schema.name
  return {
    filter: own,
    open:
      command || p.showRecords
        ? (more, label, value) => {
            const filter: LogicalExpression | null = combineExpressions([own, more]) ?? null
            const args = { entityName: schema.name, filter, label, value }
            if (!fireModuleEvent(widget.current, 'recordsOpened', args)) setShown({ filter, label })
          }
        : undefined,
    dialog: shown && (
      <Dialog
        title={[plural, shown.label].filter(Boolean).join(': ')}
        size='xlarge'
        onClose={() => setShown(null)}
        footer={<Button onClick={() => setShown(null)}>Close</Button>}
      >
        <DataSourceTable
          aria-label={plural}
          dataSource={dataSource}
          dataSourceManager={manager}
          layout={p.layoutDescription}
          filter={shown.filter}
          defaultPageSize={10}
        />
      </Dialog>
    ),
  }
}

export const analysisParameters: ModuleParameter[] = [
  { ...entityNameParameter, description: 'Name of the entity whose records are evaluated.' },
  {
    ...fixedValuesParameter,
    description:
      'Only records with these values are evaluated, for example those of the selected customer.',
  },
  { ...filterParameter, description: 'Only these records are evaluated.' },
  storeNameParameter,
  {
    ...maxRecordsParameter(10000),
    description:
      'The records are evaluated in the browser. More are not loaded, a note tells when the result is incomplete.',
  },
  titleParameter,
  {
    ...layoutParameter,
    description: 'Labels of the fields, texts of static values, columns of the table with records.',
  },
]

export const showRecordsParameter: ModuleParameter = {
  name: 'showRecords',
  title: 'Records behind a value',
  type: 'boolean',
  default: true,
  group: 'Behavior',
  description:
    'A click shows the records in a dialog when there is no command for "Records opened".',
}

export const formatParameter: ModuleParameter = {
  name: 'format',
  title: 'Format of the values',
  type: 'object',
  group: 'Display',
  description: 'Default: a number.',
  items: [
    {
      name: 'type',
      title: 'Kind',
      type: 'choice',
      choices: [
        { value: 'number', label: 'Number' },
        { value: 'currency', label: 'Amount of money' },
        { value: 'percent', label: 'Percent' },
        { value: 'duration', label: 'Duration (milliseconds)' },
      ],
      description: 'How the value is written.',
    },
    { name: 'currency', title: 'Currency', type: 'text', description: 'Default EUR.' },
    {
      name: 'formatOptions',
      title: 'Options',
      type: 'values',
      description: 'Options of Intl.NumberFormat, for example { "maximumFractionDigits": 0 }.',
    },
  ],
}

export const recordsOpenedEvent: ModuleEvent = {
  name: 'recordsOpened',
  title: 'Records opened',
  description:
    'Click on a value. Pass commandArgs://filter to the filter of a table to show the records behind it.',
  args: [
    { name: 'entityName', description: 'Entity of the records.' },
    { name: 'filter', description: 'Filter for the records behind the value.' },
    { name: 'label', description: 'What was clicked, for example the month.' },
    { name: 'value', description: 'The value.' },
  ],
}
