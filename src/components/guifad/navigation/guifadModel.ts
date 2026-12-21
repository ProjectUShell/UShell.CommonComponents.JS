import { EntitySchema, RelationSchema, SchemaRoot } from 'fusefx-modeldescription'
import { EntitySchemaService } from '../../../data/EntitySchemaService'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { FieldLayout } from '../../../[Move2LayoutDescription]/FieldLayout'

/**
 * The model of the GuiFAD navigation (see the skill reference guifad-spec.md): which sub entities an
 * entity has and how they are labeled.
 */

/**
 * a sub entity of the anchor entity: 1:N (`many`, folder node), 1:1 / 1:0..1 (`one`, document node) or the
 * entities referring to a lookup entity (`referrer`, a folder node that looks different)
 */
export interface GuifadSubEntity {
  /** stable id (also the id of the tree node) */
  id: string
  relation: RelationSchema
  kind: 'many' | 'one' | 'referrer'
  /** name of the sub entity type */
  entityName: string
  label: string
}

/** label of an entity type from the layout (displayLabel / displayLabelPlural), else the schema name */
export function typeLabelOf(
  entityName: string,
  layouts: EntityLayout[] | undefined,
  plural: boolean = false,
  schema?: EntitySchema | null,
): string {
  const layout: EntityLayout | undefined = layouts?.find(
    (l) => l.entityName?.toLocaleLowerCase() == entityName.toLocaleLowerCase(),
  )
  if (plural)
    return layout?.displayLabelPlural || schema?.namePlural || layout?.displayLabel || entityName
  return layout?.displayLabel || entityName
}

/** label of a record (identity label fields of the schema) */
export function recordLabelOf(schemaRoot: SchemaRoot, entityName: string, record: any): string {
  if (!record) return ''
  return EntitySchemaService.getLabel(schemaRoot, entityName, record)
}

/** label of a relation from the anchor to its sub entities (field layout 'Child.FkIndex', navigation name) */
function relationLabel(
  schemaRoot: SchemaRoot,
  relation: RelationSchema,
  layout: EntityLayout | undefined,
  layouts: EntityLayout[] | undefined,
  kind: 'many' | 'one' | 'referrer',
): string {
  const fieldLayout: FieldLayout | undefined = layout?.fieldLayouts?.find((f) => {
    const dot: number = f.fieldName?.indexOf('.') ?? -1
    if (dot < 0) return false
    return (
      f.fieldName.substring(0, dot) == relation.foreignEntityName &&
      f.fieldName.substring(dot + 1) == relation.foreignKeyIndexName
    )
  })
  if (fieldLayout?.displayLabel) return fieldLayout.displayLabel
  if (relation.primaryNavigationName) return relation.primaryNavigationName
  const foreignSchema: EntitySchema | undefined = schemaRoot.entities.find(
    (e) => e.name == relation.foreignEntityName,
  )
  const byLayout: string = typeLabelOf(
    relation.foreignEntityName,
    layouts,
    kind != 'one',
    foreignSchema,
  )
  return byLayout || EntitySchemaService.getLabelForRelationToForeign(schemaRoot, relation)
}

function isEmbedded(relation: RelationSchema, layout: EntityLayout | undefined): boolean {
  const names: string[] = (layout?.embeddedRelations ?? []).map((n) => n.toLocaleLowerCase())
  return (
    names.includes((relation.primaryNavigationName ?? '').toLocaleLowerCase()) ||
    names.includes(relation.foreignEntityName.toLocaleLowerCase())
  )
}

/** has the entity own sub entities (then it must stay a node, it cannot be embedded) */
function hasSubEntities(schemaRoot: SchemaRoot, entityName: string): boolean {
  return schemaRoot.relations.some((r) => r.primaryEntityName == entityName && !r.isLookupRelation)
}

/**
 * The navigation items of an entity: its sub entities (relations where it is the principal, without the 1:1
 * ones embedded by the layout) and, for a lookup entity, the entities referring to it. Lookups of the entity
 * itself (N:1) are no navigation items - they are fields of the details.
 */
export function subEntitiesOf(
  schemaRoot: SchemaRoot,
  entitySchema: EntitySchema,
  layouts?: EntityLayout[],
): GuifadSubEntity[] {
  const layout: EntityLayout | undefined = layouts?.find((l) => l.entityName == entitySchema.name)
  const children: GuifadSubEntity[] = childEntitiesOf(schemaRoot, entitySchema, layouts).filter(
    (s) =>
      !(
        s.kind == 'one' &&
        isEmbedded(s.relation, layout) &&
        !hasSubEntities(schemaRoot, s.entityName)
      ),
  )
  const referrers: GuifadSubEntity[] = schemaRoot.relations
    .filter((r) => r.primaryEntityName == entitySchema.name && r.isLookupRelation)
    .map((relation) => ({
      id: 'ref:' + String(EntitySchemaService.getKey(relation)),
      relation,
      kind: 'referrer' as const,
      entityName: relation.foreignEntityName,
      label: relationLabel(schemaRoot, relation, layout, layouts, 'referrer'),
    }))
  return [...children, ...referrers]
}

/** the 1:1 / 1:0..1 sub entities that the layout embeds into the details (leaf entities only) */
export function embeddedSubEntitiesOf(
  schemaRoot: SchemaRoot,
  entitySchema: EntitySchema,
  layouts?: EntityLayout[],
): GuifadSubEntity[] {
  const layout: EntityLayout | undefined = layouts?.find((l) => l.entityName == entitySchema.name)
  return childEntitiesOf(schemaRoot, entitySchema, layouts).filter(
    (s) =>
      s.kind == 'one' &&
      isEmbedded(s.relation, layout) &&
      !hasSubEntities(schemaRoot, s.entityName),
  )
}

/** the sub entities of an entity (relations where it is the principal; lookups are not navigation items) */
function childEntitiesOf(
  schemaRoot: SchemaRoot,
  entitySchema: EntitySchema,
  layouts?: EntityLayout[],
): GuifadSubEntity[] {
  const layout: EntityLayout | undefined = layouts?.find((l) => l.entityName == entitySchema.name)
  return EntitySchemaService.getRelations(schemaRoot, entitySchema, false).map((relation) => {
    const kind: 'many' | 'one' = relation.foreignEntityIsMultiple === false ? 'one' : 'many'
    return {
      id: 'sub:' + String(EntitySchemaService.getKey(relation)),
      relation,
      kind,
      entityName: relation.foreignEntityName,
      label: relationLabel(schemaRoot, relation, layout, layouts, kind),
    }
  })
}
