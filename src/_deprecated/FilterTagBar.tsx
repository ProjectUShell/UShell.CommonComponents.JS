import React from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { FieldSchema, RelationSchema } from 'fusefx-modeldescription'
import { IDataSourceManagerWidget } from '../components/guifad/_Templates/IDataSourceManagerWidget'
import FilterTag from './FilterTag'

/**
 * @deprecated use `DataSourceTable` with `advancedFilter` (one chip per filter).
 * Shell with the props of the former guifad FilterTagBar.
 */
const FilterTagBar: React.FC<{
  filters: LogicalExpression[]
  onUpdateFilters: (f: LogicalExpression[]) => void
  fields: FieldSchema[]
  fkRelations: RelationSchema[]
  className?: string
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
}> = ({ filters, onUpdateFilters, fields, fkRelations, className, dataSourceManagerForNavigations }) => (
  <div className={`flex flex-wrap items-center gap-1.5 ${className ?? ''}`} role='group' aria-label='Filters'>
    {filters.map((f, i) => (
      <FilterTag
        key={i}
        filter={f}
        fields={fields}
        fkRelations={fkRelations}
        dataSourceManagerForNavigations={dataSourceManagerForNavigations}
        onUpdateFilter={(uf) => onUpdateFilters(filters.map((x, j) => (j == i ? uf : x)))}
        onDelete={() => onUpdateFilters(filters.filter((_, j) => j != i))}
      />
    ))}
    {filters.length == 0 && <span className='px-1 text-xs text-fg-muted'>No filters</span>}
  </div>
)

export default FilterTagBar
