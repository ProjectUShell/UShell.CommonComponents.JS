import React from 'react'
import CheckboxGroup from '../controls/CheckboxGroup'

export interface Option {
  label: string
  value: any
}

interface MultiSelectCheckboxProps {
  options: Option[]
  initialValues: any[]
  onSelectionChange: (selectedValues: any[]) => void
}

/**
 * @deprecated use `CheckboxGroup` (a few visible options) or `Select` with `multiple` (many
 * options, searchable). Kept as shell over `CheckboxGroup`: same props; as before the caller holds
 * the selection (`initialValues` are the checked values, `onSelectionChange` gets the new ones).
 */
const MultiSelect: React.FC<MultiSelectCheckboxProps> = ({
  options,
  initialValues,
  onSelectionChange,
}) => {
  return (
    <CheckboxGroup
      className='h-full overflow-auto p-2'
      options={options}
      value={initialValues ?? []}
      onChange={onSelectionChange}
    ></CheckboxGroup>
  )
}

export default MultiSelect
