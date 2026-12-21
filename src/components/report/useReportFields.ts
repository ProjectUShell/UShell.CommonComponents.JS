import { useMemo } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { columnsFromSchema, SchemaColumn } from '../../binding/schemaColumns'
import { entityLayoutOf } from '../../binding/schemaFields'
import { EntityLayout } from '../../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { FieldLabels, fieldLabelsOf } from './ReportUtils'

/** labels and static dropdown entries of a layout; its choice of table columns does not limit reports */
export function reportLayoutOf(
  layout: EntityLayout | LayoutDescriptionRoot | null | undefined,
  entityName: string,
): EntityLayout | undefined {
  const own: EntityLayout | undefined = entityLayoutOf(layout, entityName)
  return own && ({ ...own, tableFields: undefined } as unknown as EntityLayout)
}

/** the fields of an entity as columns (labels, types, choices, lookups) for reports */
export function useReportFields(
  entitySchema: EntitySchema | null | undefined,
  schemaRoot?: SchemaRoot | null,
  layout?: EntityLayout | LayoutDescriptionRoot | null,
): { columns: SchemaColumn[]; labels: FieldLabels } {
  return useMemo(() => {
    const columns: SchemaColumn[] = entitySchema
      ? columnsFromSchema(entitySchema, {
          schemaRoot,
          layout: reportLayoutOf(layout, entitySchema.name),
        })
      : []
    return { columns, labels: fieldLabelsOf(columns) }
  }, [entitySchema, schemaRoot, layout])
}
