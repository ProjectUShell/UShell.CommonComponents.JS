import React, { useState } from 'react'
import { Option } from '../_Atoms/MultiSelect'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { TableColumn } from '../components/guifad/_Organisms/Table'
import { FieldPredicate } from 'fusefx-repositorycontract/lib/FieldPredicate'
import CheckboxGroup from '../controls/CheckboxGroup'
import Button from '../controls/Button'

/**
 * @deprecated filter panel of the legacy `Table` (renderFilter): values of a column as check boxes,
 * Ok -> `in` filter. New code: `DataSourceTable` / `DataTable` column filters (`ColumnFilterEditor`
 * with filterKind 'choice'). Kept with the same props, rendered with `CheckboxGroup` and `Button`.
 */
const MultiSelectFilter: React.FC<{
  column: TableColumn
  options: Option[]
  onFilterChanged: (filter: LogicalExpression | null) => void
  initialValues: any[]
}> = ({ options, onFilterChanged, initialValues, column }) => {
  const [selectedValues, setSelectedValues] = useState<any[]>(initialValues ?? [])

  function onSelectionChanged(sv: any[] | null) {
    if (!sv || sv.length == 0) {
      setSelectedValues([])
      onFilterChanged(null)
      return
    }
    const relation: FieldPredicate = {
      fieldName: column.fieldName,
      operator: 'in',
      valueSerialized: JSON.stringify(sv),
    }
    const columnFilter: LogicalExpression = {
      subTree: [],
      predicates: [relation],
      matchAll: true,
      negate: false,
    }
    onFilterChanged(columnFilter)
  }

  return (
    <div className='flex flex-col gap-2 p-1'>
      <CheckboxGroup
        label={column.label}
        options={options}
        value={selectedValues}
        onChange={setSelectedValues}
        showSelectAll={options.length > 5}
        maxHeight={280}
      ></CheckboxGroup>
      <div className='flex justify-end gap-1'>
        <Button size='small' variant='subtle' onClick={() => onSelectionChanged(null)}>
          Clear
        </Button>
        <Button size='small' variant='primary' onClick={() => onSelectionChanged(selectedValues)}>
          Ok
        </Button>
      </div>
    </div>
  )
}

export default MultiSelectFilter
