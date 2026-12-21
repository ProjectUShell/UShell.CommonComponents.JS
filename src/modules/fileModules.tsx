/* What modules with files have in common: the service, the rules for uploads and the way files are shown. */
import { useMemo } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSourceManagerWidget, IWidgetHost } from 'ushell-modulebase'
import { findChildToParentRelation, getForeignKeyFieldMapping } from '../data/DataSourceService'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { AfsFileStore, createAfsFileStore } from '../files/afsFileStore'
import { DocumentParent } from '../files/documentRecords'
import { ModuleParameter, ModuleProblem } from './moduleDescription'

export interface FileParameters {
  fileService: string
  accept?: string
  maxSizeMb?: number
  view: 'list' | 'tiles'
  preview: 'dialog' | 'panel' | 'none'
  showSearch: boolean
  showViewSwitch: boolean
  readOnly: boolean
}

/** the files behind a service of the module description, or what is wrong */
export function useFileStore(
  manager: IDataSourceManagerWidget,
  serviceName: string | undefined,
  uniqueFolders: boolean,
): { store: AfsFileStore | null; problems: ModuleProblem[] } {
  return useMemo(() => {
    if (!serviceName || typeof serviceName != 'string') return { store: null, problems: [] }
    try {
      const service = (manager as IWidgetHost).getServiceByName<object>(serviceName)
      if (!service) throw new Error('It is not available.')
      return { store: createAfsFileStore(service, { uniqueFolders }), problems: [] }
    } catch (e: any) {
      return {
        store: null,
        problems: [
          {
            parameter: 'fileService',
            message: `The service '${serviceName}' cannot be used. Declare it in 'services' of the module description. (${e?.message ?? e})`,
          },
        ],
      }
    }
  }, [manager, serviceName, uniqueFolders])
}

export const maxBytes = (p: FileParameters): number | undefined =>
  p.maxSizeMb ? p.maxSizeMb * 1024 * 1024 : undefined

/**
 * The record the documents belong to, found by the fixed values: { PersonId: 5 } is the person 5 when
 * `PersonId` is the foreign key of a relation. `rest`: the fixed values that are no part of the key.
 */
export function documentParentOf(
  root: SchemaRoot | null | undefined,
  child: EntitySchema,
  fixedValues: { [field: string]: unknown } | undefined,
): { parent: DocumentParent | null; rest: { [field: string]: unknown }; hasOwner: boolean } {
  const names: string[] = Object.keys(fixedValues ?? {})
  const nameOf = (field: string) => names.find((n) => n.toLowerCase() == field.toLowerCase())
  let hasOwner = false
  for (const relation of root?.relations ?? []) {
    if (relation.foreignEntityName != child.name) continue
    const parentSchema = root!.entities.find((e) => e.name == relation.primaryEntityName)
    // the same relation the documents use
    if (!parentSchema || findChildToParentRelation(root!, parentSchema, child) !== relation)
      continue
    if (!relation.isLookupRelation) hasOwner = true
    const mapping = getForeignKeyFieldMapping(parentSchema, child, relation)
    const given = mapping.map((m) => nameOf(m.foreignFieldName))
    if (mapping.length == 0 || given.some((n) => n === undefined)) continue
    const keys: string[] = EntitySchemaService.getPrimaryKeyProps(parentSchema)
    const record: any = {}
    mapping.forEach((m, i) => (record[m.parentFieldName || keys[i]] = fixedValues![given[i]!]))
    return {
      parent: { entityName: parentSchema.name, record },
      rest: Object.fromEntries(
        names.filter((n) => !given.includes(n)).map((n) => [n, fixedValues![n]]),
      ),
      hasOwner: true,
    }
  }
  return { parent: null, rest: fixedValues ?? {}, hasOwner }
}

export const fileServiceParameter: ModuleParameter = {
  name: 'fileService',
  title: 'Service with the files',
  type: 'service',
  required: true,
  group: 'Data',
  description:
    'Name of a service in "services" of the module description. Behind it is an IAfsRepository of the AbstractFileSystem (folder, database, cloud storage).',
}

export const fileRuleParameters: ModuleParameter[] = [
  {
    name: 'accept',
    title: 'Allowed files',
    type: 'text',
    group: 'Behavior',
    description:
      'Extensions and types as in html, for example .pdf,image/*. The server has to check it as well.',
  },
  {
    name: 'maxSizeMb',
    title: 'Largest file',
    type: 'number',
    group: 'Behavior',
    description: 'In megabytes. Default: no limit here.',
  },
]

export const fileViewParameters: ModuleParameter[] = [
  {
    name: 'view',
    title: 'View at the start',
    type: 'choice',
    default: 'list',
    choices: [
      { value: 'list', label: 'List' },
      { value: 'tiles', label: 'Tiles with pictures' },
    ],
    group: 'Display',
    description: 'The user can change it when the switch is shown.',
  },
  {
    name: 'preview',
    title: 'Preview',
    type: 'choice',
    default: 'dialog',
    choices: [
      { value: 'dialog', label: 'In a dialog' },
      { value: 'panel', label: 'Next to the files' },
      { value: 'none', label: 'None, a click downloads the file' },
    ],
    group: 'Display',
    description: 'Pictures, PDF, texts, video and audio.',
  },
  {
    name: 'showSearch',
    title: 'Search field',
    type: 'boolean',
    default: true,
    group: 'Display',
    description: 'Search by the name of the file.',
  },
  {
    name: 'showViewSwitch',
    title: 'Switch of the view',
    type: 'boolean',
    default: true,
    group: 'Display',
    description: 'The user chooses between list and tiles.',
  },
]
