import { EntitySchema, FieldSchema, RelationSchema, SchemaRoot } from 'fusefx-modeldescription'
import { columnsFromSchema } from '../binding/schemaColumns'
import { FilterField, filterFieldsOf } from '../binding/filterModel'
import { LookupOption, lookupOptionsLoader } from '../binding/lookupOptions'
import { IDataSourceManagerWidget } from '../components/guifad/_Templates/IDataSourceManagerWidget'

/**
 * The FilterBuilder fields of the former editor props (fields + foreign key relations).
 * Used by the deprecated shells only.
 */
export function legacyFilterFields(
  fields: FieldSchema[],
  fkRelations: RelationSchema[],
  manager?: IDataSourceManagerWidget,
): FilterField[] {
  const entityName: string = fkRelations[0]?.foreignEntityName ?? 'LegacyFilterEntity'
  const entity: EntitySchema = Object.assign(new EntitySchema(), {
    name: entityName,
    fields: fields ?? [],
    indices: [],
  })
  let schemaRoot: SchemaRoot | null = null
  try {
    schemaRoot = manager?.getSchemaRoot() ?? null
  } catch {
    schemaRoot = null
  }
  if (!schemaRoot) {
    schemaRoot = Object.assign(new SchemaRoot(), { entities: [entity], relations: fkRelations ?? [] })
  }
  try {
    return filterFieldsOf(columnsFromSchema(entity, { schemaRoot, showSystemInternal: true }))
  } catch (error) {
    console.warn('legacyFilterFields: fields without relations', error)
    return filterFieldsOf(columnsFromSchema(entity, { showSystemInternal: true }))
  }
}

export function legacyLookupLoader(
  manager?: IDataSourceManagerWidget,
): ((field: FilterField, search: string) => Promise<LookupOption[]>) | undefined {
  if (!manager) return undefined
  return (field, search) =>
    field.lookupEntityName
      ? lookupOptionsLoader(manager, field.lookupEntityName)(search)
      : Promise.resolve([])
}

/** an expression without conditions (what the former editors started with) */
export function emptyExpression(): any {
  return { matchAll: true, negate: false, predicates: [], subTree: [] }
}
