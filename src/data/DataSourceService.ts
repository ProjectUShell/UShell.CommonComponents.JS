import { EntitySchema, IndexSchema, RelationSchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { capitalizeFirstLetter, lowerFirstLetter } from '../utils/StringUtils'
import { FieldOperators } from './FieldOperators'

/** key field name assumed when the parent schema has no (resolvable) primary key index */
const defaultIdFieldName: string = 'Id'

/**
 * A filter that matches no record: an empty expression is 'true' (client side and in FUSE-fx),
 * the negation of it is 'false'.
 */
export function createMatchNothingFilter(): LogicalExpression {
  return { matchAll: true, negate: true, predicates: [], subTree: [] }
}

function getFieldValue(entity: any, fieldName: string): any {
  if (!entity) return undefined
  if (fieldName in entity) return entity[fieldName]
  if (lowerFirstLetter(fieldName) in entity) return entity[lowerFirstLetter(fieldName)]
  if (capitalizeFirstLetter(fieldName) in entity) return entity[capitalizeFirstLetter(fieldName)]
  return undefined
}

export function findChildToParentRelation(
  schemaRoot: SchemaRoot,
  parentSchema: EntitySchema,
  childSchema: EntitySchema,
): RelationSchema | null {
  const relation: RelationSchema | undefined = schemaRoot.relations.find(
    (r) => r.primaryEntityName === parentSchema.name && r.foreignEntityName === childSchema.name,
  )
  return relation ?? null
}

function getParentKeyFieldNames(parentSchema: EntitySchema): string[] {
  const pk: IndexSchema | undefined = parentSchema.indices.find(
    (i) => i.name === parentSchema.primaryKeyIndexName,
  )
  if (!pk || !pk.memberFieldNames || pk.memberFieldNames.length == 0) return [defaultIdFieldName]
  return pk.memberFieldNames
}

/**
 * Pairs of (foreign key field of the child, key field of the parent).
 * The relation's foreignKeyIndexName is resolved via the indices of the child schema
 * (memberFieldNames, paired by position with the members of the parent's primary key).
 * If the child schema has no index with that name, the index name is used as field name.
 */
export function getForeignKeyFieldMapping(
  parentSchema: EntitySchema,
  childSchema: EntitySchema,
  relation: RelationSchema,
): { foreignFieldName: string; parentFieldName: string | undefined }[] {
  const parentKeyFieldNames: string[] = getParentKeyFieldNames(parentSchema)
  const fkIndex: IndexSchema | undefined = childSchema.indices?.find(
    (i) => i.name === relation.foreignKeyIndexName,
  )
  if (!fkIndex || !fkIndex.memberFieldNames || fkIndex.memberFieldNames.length == 0) {
    // fallback (old behaviour): the index name is the name of the foreign key field
    return [
      {
        foreignFieldName: relation.foreignKeyIndexName,
        parentFieldName:
          parentKeyFieldNames.length == 1 ? parentKeyFieldNames[0] : defaultIdFieldName,
      },
    ]
  }
  return fkIndex.memberFieldNames.map((fn, i) => ({
    foreignFieldName: fn,
    parentFieldName: parentKeyFieldNames[i],
  }))
}

/**
 * Filter for the children of the given parent.
 * Returns null if there is no relation between parent and child.
 * Returns a filter that matches nothing if the parent has no key (yet).
 */
export function getParentFilter(
  schemaRoot: SchemaRoot,
  parentSchema: EntitySchema,
  childSchema: EntitySchema,
  parent: any,
): LogicalExpression | null {
  const relation: RelationSchema | null = findChildToParentRelation(
    schemaRoot,
    parentSchema,
    childSchema,
  )
  if (!relation) return null

  const result: LogicalExpression = new LogicalExpression()
  const mapping = getForeignKeyFieldMapping(parentSchema, childSchema, relation)
  for (let m of mapping) {
    const parentKeyValue: any = m.parentFieldName
      ? getFieldValue(parent, m.parentFieldName)
      : undefined
    // a parent without key (e.g. not saved yet) has no children (0 is a valid key)
    if (parentKeyValue === null || parentKeyValue === undefined) {
      return createMatchNothingFilter()
    }
    result.predicates.push({
      operator: FieldOperators.Equal,
      fieldName: m.foreignFieldName,
      valueSerialized: JSON.stringify(parentKeyValue),
    })
  }
  return result
}

/**
 * Sets the foreign key field(s) of the (new) child to the key of the parent.
 * If the child schema has no such field, the parent is set as navigation property.
 */
export function setParentId(
  child: any,
  schemaRoot: SchemaRoot,
  parentSchema: EntitySchema,
  childSchema: EntitySchema,
  parent: any,
): void {
  const relation: RelationSchema | null = findChildToParentRelation(
    schemaRoot,
    parentSchema,
    childSchema,
  )
  if (!relation) return

  const mapping = getForeignKeyFieldMapping(parentSchema, childSchema, relation).map((m) => ({
    ...m,
    foreignField: childSchema.fields.find((f) => f.name == m.foreignFieldName),
  }))
  if (mapping.every((m) => m.foreignField)) {
    for (let m of mapping) {
      child[m.foreignField!.name] = m.parentFieldName
        ? getFieldValue(parent, m.parentFieldName)
        : undefined
    }
  } else {
    child[relation.foreignNavigationName] = parent
  }
}

/**
 * The key of the parent of a child record (from its foreign key fields), as the parent data source
 * expects it in `getRecord`: the single value, or an object for composite keys. undefined: no relation or
 * no foreign key value (e.g. a navigation object only).
 */
export function getParentKey(
  schemaRoot: SchemaRoot,
  parentSchema: EntitySchema,
  childSchema: EntitySchema,
  child: any,
): any {
  const relation: RelationSchema | null = findChildToParentRelation(
    schemaRoot,
    parentSchema,
    childSchema,
  )
  if (!relation || !child) return undefined
  const mapping = getForeignKeyFieldMapping(parentSchema, childSchema, relation)
  const values: any[] = mapping.map((m) => getFieldValue(child, m.foreignFieldName))
  if (values.some((v) => v === null || v === undefined)) return undefined
  if (mapping.length == 1) return values[0]
  const key: any = {}
  mapping.forEach((m, i) => (key[m.parentFieldName ?? m.foreignFieldName] = values[i]))
  return key
}
