import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import { propertyKeyOf } from '../binding/schemaFields'
import { getParentFilter, setParentId } from '../data/DataSourceService'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { getValue } from '../utils/StringUtils'
import { DocumentInfo, contentTypeOf } from './fileModel'
import { FileStore, FileTransferOptions, throwIfAborted } from './fileStore'

/** names of the fields of the entity that describes the files */
export interface DocumentFields {
  /** file name; default: `FileName`, `Name` or `Title` */
  name?: string
  /** key of the content in the store; default: `FileKey`, `ContentKey`, `ContentId` or `StorageKey` */
  key?: string
  /** default: `FileSize`, `Size`, `FileSizeBytes` or `Length` */
  size?: string
  /** default: `ContentType` or `MimeType` */
  contentType?: string
  /** default: `UploadedAt`, `ModifiedAt`, `CreatedAt` or `Date` */
  modified?: string
  /** default: `Category` or `DocumentType` */
  category?: string
}

/** the record the documents belong to */
export interface DocumentParent {
  entityName: string
  record: any
}

/** where the documents of a record are kept: descriptions in a data source, contents in a store */
export interface DocumentTarget {
  /** the entity that describes the files, e.g. `PersonDocument` */
  dataSource: IDataSource
  store: FileStore
  /** needed for the relation to the parent */
  dataSourceManager?: IDataSourceManagerWidget | null
  schemaRoot?: SchemaRoot | null
  /** the relation of the schema sets the foreign key */
  parent?: DocumentParent | null
  /** further values of new documents, e.g. a category */
  values?: { [field: string]: unknown }
  /** only necessary when the fields have other names than the usual ones */
  fields?: DocumentFields
  /** folder of new contents; default: entity and key of the parent (`Person/42`) */
  directory?: string
}

const usualNames: { [k in keyof Required<DocumentFields>]: string[] } = {
  name: ['FileName', 'Name', 'Title'],
  key: ['FileKey', 'ContentKey', 'ContentId', 'StorageKey'],
  size: ['FileSize', 'Size', 'FileSizeBytes', 'Length'],
  contentType: ['ContentType', 'MimeType'],
  modified: ['UploadedAt', 'ModifiedAt', 'CreatedAt', 'Date'],
  category: ['Category', 'DocumentType'],
}

/** the fields that exist in the schema: the given ones, otherwise the usual names */
export function documentFieldsOf(
  schema: EntitySchema | undefined,
  given: DocumentFields = {},
): DocumentFields {
  const result: DocumentFields = {}
  ;(Object.keys(usualNames) as (keyof DocumentFields)[]).forEach((k) => {
    const candidates: string[] = given[k] ? [given[k]!] : usualNames[k]
    for (const c of candidates) {
      const field = schema?.fields.find((f) => f.name.toLowerCase() == c.toLowerCase())
      if (field) {
        result[k] = field.name
        return
      }
    }
  })
  return result
}

function safeSchemaRoot(target: DocumentTarget): SchemaRoot | null {
  try {
    return target.schemaRoot ?? target.dataSourceManager?.getSchemaRoot?.() ?? null
  } catch {
    return null
  }
}

/** schemas for the relation; throws when it does not exist */
function relationOf(target: DocumentTarget): {
  root: SchemaRoot
  parent: EntitySchema
  child: EntitySchema
} {
  const { parent, dataSource } = target
  const root: SchemaRoot | null = safeSchemaRoot(target)
  const child: EntitySchema | undefined = dataSource.entitySchema
  const parentSchema = root?.entities.find((e) => e.name == parent!.entityName)
  if (
    !root ||
    !child ||
    !parentSchema ||
    !root.relations.some(
      (r) => r.primaryEntityName == parentSchema.name && r.foreignEntityName == child.name,
    )
  )
    throw new Error(
      `The schema has no relation from ${parent!.entityName} to ${child?.name ?? 'the documents'}`,
    )
  return { root, parent: parentSchema, child }
}

/** the filter for the documents of the parent (undefined without parent) */
export function documentFilterOf(target: DocumentTarget): LogicalExpression | undefined {
  if (!target.parent) return undefined
  const { root, parent, child } = relationOf(target)
  return getParentFilter(root, parent, child, target.parent.record) ?? undefined
}

/** the parent has a key: it is saved and can have documents */
export function hasParentKey(target: DocumentTarget): boolean {
  if (!target.parent) return true
  const { parent } = relationOf(target)
  const key: any = EntitySchemaService.getPrimaryKey(parent, target.parent.record ?? {})
  const values: unknown[] = key && typeof key == 'object' ? Object.values(key) : [key]
  return values.every((v) => v !== undefined && v !== null && v !== '')
}

/** a record as entry of a `DocumentList` */
export function documentOfRecord(
  record: any,
  schema: EntitySchema,
  fields: DocumentFields,
  categoryLabel?: (value: unknown) => string | null | undefined,
): DocumentInfo {
  const read = (name?: string) => (name ? getValue(record, name) : undefined)
  const key: unknown = EntitySchemaService.getPrimaryKey(schema, record)
  const name: string = String(read(fields.name) ?? '')
  const category: unknown = read(fields.category)
  return {
    id: key && typeof key == 'object' ? JSON.stringify(key) : String(key),
    name,
    size: read(fields.size),
    contentType: read(fields.contentType) || contentTypeOf(name),
    modified: read(fields.modified),
    category: categoryLabel?.(category) ?? (category == null ? null : String(category)),
    key: read(fields.key),
    record,
  }
}

/**
 * Stores one file: first the content, then the record that describes it. When the record cannot be
 * saved (or the upload was cancelled) the content is removed again.
 */
export async function saveDocument(
  file: File,
  target: DocumentTarget,
  options: FileTransferOptions & { name?: string } = {},
): Promise<void> {
  const { dataSource, store, parent } = target
  const schema: EntitySchema | undefined = dataSource.entitySchema
  const fields: DocumentFields = documentFieldsOf(schema, target.fields)
  if (!schema || !fields.name || !fields.key)
    throw new Error('The entity needs fields for the file name and the key of the content')
  if (!hasParentKey(target)) throw new Error('Save the record before adding documents')

  const name: string = options.name ?? file.name
  const contentType: string = file.type || contentTypeOf(name)
  const record: any = dataSource.entityFactoryMethod()
  const set = (field: string | undefined, value: unknown) => {
    if (field) record[propertyKeyOf(record, field)] = value
  }
  let directory: string | undefined = target.directory
  if (parent) {
    const { root, parent: parentSchema, child } = relationOf(target)
    setParentId(record, root, parentSchema, child, parent.record)
    if (directory === undefined) {
      const key: any = EntitySchemaService.getPrimaryKey(parentSchema, parent.record)
      const values: unknown[] = key && typeof key == 'object' ? Object.values(key) : [key]
      directory = [parentSchema.name, ...values].join('/')
    }
  }
  Object.keys(target.values ?? {}).forEach((f) => set(f, target.values![f]))
  set(fields.name, name)
  set(fields.size, file.size)
  set(fields.contentType, contentType)
  set(fields.modified, new Date().toISOString())

  const key: string = await store.upload(file, {
    fileName: name,
    contentType,
    directory,
    onProgress: options.onProgress,
    signal: options.signal,
  })
  try {
    throwIfAborted(options.signal)
    set(fields.key, key)
    const saved: unknown = await dataSource.entityInsertMethod(record)
    if (saved === false) throw new Error('The document was not saved')
  } catch (e: any) {
    await store.delete(key).catch(() => undefined)
    throw typeof e == 'string' ? new Error(e) : e
  }
}

export interface SaveDocumentsResult {
  saved: number
  failed: { file: File; error: string }[]
}

/**
 * Stores several files one after the other, e.g. the ones of a `FileInput` in `onSaved` of a new
 * record. Never rejects: files that failed are part of the result.
 *
 * @example
 * onSaved={async (person) => {
 *   const result = await saveDocuments(files, { ...target, parent: { entityName: 'Person', record: person } })
 *   if (result.failed.length > 0) ...
 * }}
 */
export async function saveDocuments(
  files: File[],
  target: DocumentTarget,
): Promise<SaveDocumentsResult> {
  const result: SaveDocumentsResult = { saved: 0, failed: [] }
  for (const file of files) {
    try {
      await saveDocument(file, target)
      result.saved++
    } catch (e: any) {
      result.failed.push({ file, error: String(e?.message ?? e) })
    }
  }
  return result
}

/**
 * Deletes the record and then the content: a content without record only takes space, a record without
 * content would be a file that cannot be opened.
 */
export async function deleteDocument(record: any, target: DocumentTarget): Promise<void> {
  const { dataSource, store } = target
  const fields: DocumentFields = documentFieldsOf(dataSource.entitySchema, target.fields)
  const deleted: unknown = await dataSource.entityDeleteMethod([record])
  if (deleted === false) throw new Error('The document was not deleted')
  const key: unknown = fields.key ? getValue(record, fields.key) : undefined
  if (!key) return
  try {
    await store.delete(String(key))
  } catch (e) {
    console.warn('The record of a document was deleted, its content was not', key, e)
  }
}
