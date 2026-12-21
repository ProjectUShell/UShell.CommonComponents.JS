import { ModuleEvent, ModuleParameter } from './moduleDescription'

export const entityNameParameter: ModuleParameter = {
  name: 'entityName',
  title: 'Entity',
  type: 'entity',
  required: true,
  aliases: ['rootEntityName'],
  group: 'Data',
  description: 'Name of the entity whose records are shown.',
}

export const storeNameParameter: ModuleParameter = {
  name: 'storeName',
  title: 'Data store',
  type: 'text',
  group: 'Data',
  description:
    'Key of the data store, only needed when several stores have an entity of this name.',
}

export const layoutParameter: ModuleParameter = {
  name: 'layoutDescription',
  title: 'Layout',
  type: 'layout',
  group: 'Display',
  description:
    'Layout description with one entry per entity: labels, columns of the table, sections of the form, value formats.',
}

export const titleParameter: ModuleParameter = {
  name: 'title',
  title: 'Heading',
  type: 'text',
  group: 'Display',
  description: 'Heading above the content. Not needed when the tab already says it.',
}

export const recordEventArgs: ModuleEvent['args'] = [
  { name: 'entityName', description: 'Entity of the record.' },
  { name: 'key', description: 'Key of the record.' },
  { name: 'label', description: 'Label of the record, for example for the title of the tab.' },
  { name: 'record', description: 'The whole record; pass on single fields with record.<Field>.' },
]

export const fixedValuesParameter: ModuleParameter = {
  name: 'fixedValues',
  title: 'Fixed values',
  type: 'values',
  group: 'Data',
  perInstance: true,
  description:
    'Only records with these values are shown, new records get them. Typical: the key of the customer whose orders are shown.',
}

export const filterParameter: ModuleParameter = {
  name: 'filter',
  title: 'Fixed filter',
  type: 'filter',
  group: 'Data',
  description: 'Filter the user neither sees nor removes, for everything beyond equal values.',
}

export const defaultValuesParameter: ModuleParameter = {
  name: 'defaultValues',
  title: 'Values of new records',
  type: 'values',
  group: 'Data',
  description: 'Start values of a new record, the user can change them.',
}

export const editInDialogParameter: ModuleParameter = {
  name: 'editInDialog',
  title: 'Dialog for records',
  type: 'boolean',
  default: true,
  group: 'Behavior',
  description:
    'Without a command for "Record opened" or "New record" a dialog with the form opens. Off: a double click does nothing then.',
}

export const allowNewParameter: ModuleParameter = {
  name: 'allowNew',
  title: 'New records',
  type: 'boolean',
  default: true,
  group: 'Behavior',
  description: 'Shows "New" when the data source can add records.',
}

export const allowDeleteParameter: ModuleParameter = {
  name: 'allowDelete',
  title: 'Delete records',
  type: 'boolean',
  default: true,
  group: 'Behavior',
  description: 'Offers \"Delete\" when the data source can delete records.',
}

export const readOnlyParameter: ModuleParameter = {
  name: 'readOnly',
  title: 'Read only',
  type: 'boolean',
  default: false,
  group: 'Behavior',
  description: 'No new records, no changes, no deleting.',
}

export const newRecordEvent: ModuleEvent = {
  name: 'newRecord',
  title: 'New record',
  description: 'Click on "New".',
  args: [
    { name: 'entityName', description: 'Entity of the module.' },
    { name: 'values', description: 'Start values: defaultValues and fixedValues together.' },
  ],
}

export const recordOpenedEvent: ModuleEvent = {
  name: 'recordOpened',
  title: 'Record opened',
  description: 'Click or Enter on an entry. Without a command the dialog opens.',
  args: recordEventArgs,
}

/** parameters about the records that every list of records has */
export const recordDataParameters: ModuleParameter[] = [
  fixedValuesParameter,
  filterParameter,
  defaultValuesParameter,
  storeNameParameter,
]

export const recordBehaviorParameters: ModuleParameter[] = [
  editInDialogParameter,
  allowNewParameter,
  allowDeleteParameter,
  readOnlyParameter,
]

export const maxRecordsParameter = (count: number): ModuleParameter => ({
  name: 'maxRecords',
  title: 'Most records',
  type: 'number',
  default: count,
  group: 'Data',
  description: 'More records are not loaded, a note tells when there are more.',
})
