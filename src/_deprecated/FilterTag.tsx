import React, { useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { FieldSchema, RelationSchema } from 'fusefx-modeldescription'
import Popover from '../controls/Popover'
import { describeExpression } from '../binding/filterModel'
import { IDataSourceManagerWidget } from '../components/guifad/_Templates/IDataSourceManagerWidget'
import LogicalExpressionEditor from './LogicalExpressionEditor'
import { legacyFilterFields } from './legacyFilterFields'

/**
 * @deprecated use `DataSourceTable` with `advancedFilter` (filters as chips) or `FilterBuilder`.
 * Shell with the props of the former guifad FilterTag: a chip with the readable filter; click edits
 * it, x removes it.
 */
const FilterTag: React.FC<{
  filter: LogicalExpression
  fields: FieldSchema[]
  fkRelations: RelationSchema[]
  onUpdateFilter: (f: LogicalExpression) => void
  onDelete: () => void
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
}> = ({ filter, fields, fkRelations, onUpdateFilter, onDelete, dataSourceManagerForNavigations }) => {
  const [open, setOpen] = useState(false)
  const text: string = describeExpression(
    filter,
    legacyFilterFields(fields, fkRelations, dataSourceManagerForNavigations),
  )
  return (
    <span className='inline-flex max-w-[32rem] items-center gap-1 rounded-full border border-border bg-primary-subtle py-0.5 pl-2.5 pr-1 text-xs text-primary-text'>
      <Popover
        open={open}
        onOpenChange={setOpen}
        role='dialog'
        content={() => (
          <div className='w-[40rem] max-w-[calc(100vw-2rem)] p-1'>
            <LogicalExpressionEditor
              intialExpression={filter}
              fields={fields}
              fkRelations={fkRelations}
              dataSourceManagerForNavigations={dataSourceManagerForNavigations}
              onUpdateExpression={(e) => {
                onUpdateFilter(e)
                setOpen(false)
              }}
            />
          </div>
        )}
      >
        <button type='button' className='truncate text-left' title={text} aria-label={`Edit filter: ${text}`}>
          {text}
        </button>
      </Popover>
      <button
        type='button'
        aria-label='Remove filter'
        onClick={onDelete}
        className='inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full hover:bg-hover'
      >
        <svg viewBox='0 0 16 16' className='h-3 w-3' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
          <path d='M4 4l8 8M12 4l-8 8' strokeLinecap='round'></path>
        </svg>
      </button>
    </span>
  )
}

export default FilterTag
