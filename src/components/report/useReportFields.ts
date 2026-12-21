import { useMemo } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { columnsFromSchema, SchemaColumn } from '../../binding/schemaColumns'
import { FieldLabels, fieldLabelsOf } from './ReportUtils'

/** the fields of an entity as columns (labels, types, choices, lookups) for reports */
export function useReportFields(
  entitySchema: EntitySchema | null | undefined,
  schemaRoot?: SchemaRoot | null,
): { columns: SchemaColumn[]; labels: FieldLabels } {
  return useMemo(() => {
    const columns: SchemaColumn[] = entitySchema
      ? columnsFromSchema(entitySchema, { schemaRoot })
      : []
    return { columns, labels: fieldLabelsOf(columns) }
  }, [entitySchema, schemaRoot])
}
