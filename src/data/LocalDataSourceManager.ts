import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import { LocalStoreDataSource } from './LocalStoreDataSource'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { newGuid } from '../utils/Guid'
/** takes over the records of this entity type from the old key that all entity types shared */
function migrateSharedLocalStore(
  legacyUid: string,
  uid: string,
  entitySchema: EntitySchema | undefined,
): void {
  try {
    if (!entitySchema || localStorage.getItem('datastore_' + uid) !== null) return
    const raw: string | null = localStorage.getItem('datastore_' + legacyUid)
    if (!raw) return
    const legacy: any = JSON.parse(raw)
    if (!Array.isArray(legacy)) return
    const fieldNames: string[] = entitySchema.fields.map((f) => f.name.toLocaleLowerCase())
    const own: any[] = legacy.filter(
      (r) =>
        r &&
        typeof r == 'object' &&
        Object.keys(r).every((k) => fieldNames.includes(k.toLocaleLowerCase())),
    )
    localStorage.setItem('datastore_' + uid, JSON.stringify(own))
  } catch {
    // unreadable legacy data: start empty
  }
}

export class LocalStoreDataSourceManager implements IDataSourceManagerWidget {
  private schemaRoot: SchemaRoot
  private dataSources: Map<string, LocalStoreDataSource> = new Map()

  private id: string
  constructor(schemaRoot: SchemaRoot, id?: string) {
    this.schemaRoot = schemaRoot
    this.id = id ? id : newGuid()
  }
  tryGetDataSource(entityName: string, storeName?: string): IDataSource {
    const key = storeName ? `${storeName}:${entityName}` : entityName
    if (!this.dataSources.has(key)) {
      const entitySchema = this.schemaRoot.entities.find(
        (e) => e.name.toLocaleLowerCase() == entityName.toLocaleLowerCase(),
      )
      // one storage key per entity type: all types used to share 'datastore_<id>' and overwrote each other
      const uid: string = `${this.id}_${key}`
      migrateSharedLocalStore(this.id, uid, entitySchema)
      const newDataSource = new LocalStoreDataSource(uid, entitySchema)
      this.dataSources.set(key, newDataSource)
    }
    const result = this.dataSources.get(key)!
    return result
  }

  getSchemaRoot(): SchemaRoot {
    return this.schemaRoot
  }
}
