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
