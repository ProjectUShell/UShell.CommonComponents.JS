import React, { useMemo } from 'react'
import { IWidget } from 'ushell-modulebase'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import DataSourceImport from '../import/DataSourceImport'
import {
  entityNameParameter,
  fixedValuesParameter,
  layoutParameter,
  storeNameParameter,
  titleParameter,
} from './commonParameters'
import { StandardModule } from './moduleDescription'
import { ModuleArea } from './ModuleFrame'
import { useRecordModule } from './moduleRecords'
import {
  announceRecordsChanged,
  canCloseUsecase,
  closeUsecase,
  fireModuleEvent,
} from './moduleRuntime'

interface ImportModuleParameters {
  entityName: string
  storeName?: string
  title?: string
  layoutDescription?: LayoutDescriptionRoot
  fixedValues?: { [field: string]: unknown }
  fields?: string[]
  hiddenFields?: string[]
  columnNames?: { field: string; names: string[] }[]
  keyFields?: string[]
  allowUpdate: boolean
  existing: 'skip' | 'update'
  warnRows: number
}

const ImportModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const {
    parameters: p,
    manager,
    dataSource,
    problems,
    widget: latest,
  } = useRecordModule<ImportModuleParameters>(widget, importModule.parameters)
  const fields = useMemo(
    () => p.columnNames?.map((c) => ({ name: c.field, aliases: c.names })),
    [p.columnNames],
  )
  if (problems) return <>{problems}</>
  const entityName: string = dataSource.entitySchema!.name
  const close = canCloseUsecase(widget) ? () => closeUsecase(latest.current) : undefined
  return (
    <ModuleArea title={p.title}>
      <DataSourceImport
        dataSource={dataSource}
        dataSourceManager={manager}
        layout={p.layoutDescription}
        aria-label={p.title}
        fields={fields}
        include={p.fields}
        exclude={p.hiddenFields}
        // a foreign key is an ordinary column here
        showParentKeys
        defaultValues={p.fixedValues}
        keyFields={p.keyFields}
        allowUpdate={p.allowUpdate}
        defaultExisting={p.existing}
        warnRows={p.warnRows}
        onCancel={close}
        onClose={close}
        onImported={(result) => {
          announceRecordsChanged(entityName)
          fireModuleEvent(latest.current, 'imported', { entityName, ...result })
        }}
      />
    </ModuleArea>
  )
}

export const importModule: StandardModule = {
  widgetClass: 'import',
  title: 'Import',
  description:
    'Assistant for CSV and Excel files and for copied cells: assign the columns, correct mistakes, create new records and change existing ones.',
  category: 'Assistants',
  icon: 'upload',
  component: ImportModule,
  parameters: [
    { ...entityNameParameter, description: 'Name of the entity whose records are created.' },
    {
      ...fixedValuesParameter,
      description:
        'All new records get these values, for example the key of the customer. The fields are not offered for columns.',
    },
    storeNameParameter,
    {
      name: 'fields',
      title: 'Fields',
      type: 'fields',
      group: 'Data',
      description: 'Only these fields can be filled. Default: all that can be set.',
    },
    {
      name: 'hiddenFields',
      title: 'Hidden fields',
      type: 'fields',
      group: 'Data',
      description: 'These fields are not offered.',
    },
    {
      name: 'columnNames',
      title: 'Names of the columns',
      type: 'items',
      group: 'Data',
      description:
        'Columns with the name or the label of a field are found anyway. This is for files with other headings.',
      items: [
        {
          name: 'field',
          title: 'Field',
          type: 'field',
          required: true,
          description: 'Field of the entity.',
        },
        {
          name: 'names',
          title: 'Headings',
          type: 'texts',
          required: true,
          description: 'List of the headings, for example ["Surname", "Nachname"].',
        },
      ],
    },
    {
      name: 'keyFields',
      title: 'Known by',
      type: 'fields',
      group: 'Data',
      description:
        'Fields that tell whether a record exists already. Default: a unique index. The user can change them.',
    },
    titleParameter,
    layoutParameter,
    {
      name: 'allowUpdate',
      title: 'Change existing records',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description: 'The user can choose to change existing records. Off: they are skipped.',
    },
    {
      name: 'existing',
      title: 'Existing records at the start',
      type: 'choice',
      default: 'skip',
      choices: [
        { value: 'skip', label: 'Skip' },
        { value: 'update', label: 'Change' },
      ],
      group: 'Behavior',
      description: 'Only with "Change existing records".',
    },
    {
      name: 'warnRows',
      title: 'Hint above ... rows',
      type: 'number',
      default: 10000,
      group: 'Behavior',
      description: 'The rows are stored one by one, large files take a while.',
    },
  ],
  events: [
    {
      name: 'imported',
      title: 'Imported',
      description: 'Rows were stored. Open tables of the entity load again by themselves.',
      args: [
        { name: 'entityName', description: 'Entity of the records.' },
        { name: 'created', description: 'Number of new records.' },
        { name: 'updated', description: 'Number of changed records.' },
        { name: 'skipped', description: 'Number of skipped rows.' },
        { name: 'failed', description: 'Number of wrong rows and of those not stored.' },
      ],
    },
  ],
  outputs: [],
}

export default ImportModule
