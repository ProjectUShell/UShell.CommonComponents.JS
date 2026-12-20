import React, { useRef, useState } from 'react'
import { FieldSchema, RelationSchema } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import FilterBuilder from '../binding/FilterBuilder'
import { IDataSourceManagerWidget } from '../components/guifad/_Templates/IDataSourceManagerWidget'
import { emptyExpression, legacyFilterFields, legacyLookupLoader } from './legacyFilterFields'

/**
 * @deprecated use `FilterBuilder` (fields from `filterFieldsOf(columnsFromSchema(...))`).
 * Shell with the props of the former guifad LogicalExpressionTree: edits `expression` and reports every
 * change (an expression without complete conditions is reported as an empty one).
 * The `classNameBg*` props are ignored (the look decides).
 */
const LogicalExpressionTree: React.FC<{
  expression: LogicalExpression
  onUpdateExpression: (e: LogicalExpression) => void
  fields: FieldSchema[]
  fkRelations: RelationSchema[]
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
  classNameBg?: string
  classNameBgInput?: string
  classNameBgInputHover?: string
  classNameBgInputHoverDark?: string
}> = ({ expression, onUpdateExpression, fields, fkRelations, dataSourceManagerForNavigations }) => {
  // the builder keeps incomplete conditions itself: it is reset only when the expression changes
  // from outside (not when it is the echo of what it reported)
  const reported = useRef<string>(JSON.stringify(expression ?? null))
  const [version, setVersion] = useState(0)
  const signature: string = JSON.stringify(expression ?? null)
  if (signature !== reported.current) {
    reported.current = signature
    setVersion((v) => v + 1)
  }
  return (
    <FilterBuilder
      key={version}
      fields={legacyFilterFields(fields, fkRelations, dataSourceManagerForNavigations)}
      defaultValue={expression}
      loadLookupOptions={legacyLookupLoader(dataSourceManagerForNavigations)}
      onChange={(e) => {
        const next: LogicalExpression = e ?? emptyExpression()
        reported.current = JSON.stringify(next)
        onUpdateExpression(next)
      }}
    />
  )
}

export default LogicalExpressionTree
