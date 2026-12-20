import React from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import SavedFilters from '../binding/SavedFilters'

/**
 * @deprecated use `SavedFilters` (or `DataSourceTable` with `savedFilters`).
 * Shell with the props of the former guifad QueryLibrary; same storage (`QueryLib_<entity>`).
 */
const QueryLibrary: React.FC<{
  entityName: string
  expressions: LogicalExpression[]
  applySavedQuery: (q: LogicalExpression[]) => void
}> = ({ entityName, expressions, applySavedQuery }) => (
  <SavedFilters
    entityName={entityName}
    current={expressions}
    onApply={(parts) => applySavedQuery(parts)}
  />
)

export default QueryLibrary
