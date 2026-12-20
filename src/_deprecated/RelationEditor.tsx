import React from 'react'
import { FieldSchema, RelationSchema } from 'fusefx-modeldescription'
import { FieldPredicate } from 'fusefx-repositorycontract/lib/FieldPredicate'
import { IDataSourceManagerWidget } from '../components/guifad/_Templates/IDataSourceManagerWidget'
import LogicalExpressionTree from './LogicalExpressionTree'

/**
 * @deprecated use `FilterBuilder`. Shell with the props of the former guifad RelationEditor: one
 * condition (field, operator, value); reports the first condition of the builder.
 */
const RelationEditor: React.FC<{
  initialRelation: FieldPredicate
  onUpdateRelation: (r: FieldPredicate) => void
  fields: FieldSchema[]
  fkRelations: RelationSchema[]
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
  classNameBgInput?: string
  classNameBgInputHover?: string
  classNameBgInputHoverDark?: string
}> = ({ initialRelation, onUpdateRelation, fields, fkRelations, dataSourceManagerForNavigations }) => (
  <LogicalExpressionTree
    expression={{
      matchAll: true,
      negate: false,
      subTree: [],
      predicates: initialRelation?.fieldName ? [initialRelation] : [],
    }}
    fields={fields}
    fkRelations={fkRelations}
    dataSourceManagerForNavigations={dataSourceManagerForNavigations}
    onUpdateExpression={(e) => {
      const first: FieldPredicate | undefined = e.predicates?.[0] ?? e.subTree?.[0]?.predicates?.[0]
      if (first) onUpdateRelation(first)
    }}
  />
)

export default RelationEditor
