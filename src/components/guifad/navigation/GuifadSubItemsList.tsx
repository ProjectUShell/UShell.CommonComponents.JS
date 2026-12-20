import React, { useMemo } from 'react'
import { IDataSource } from 'ushell-modulebase'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { SchemaRoot } from 'fusefx-modeldescription'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'
import DataSourceTable from '../../../binding/DataSourceTable'
import { fieldsFromSchema } from '../../../binding/schemaFields'

/** number of columns of the sub-items list when the layout names no table fields */
const SUB_ITEM_COLUMNS = 3

/**
 * GuiFAD navigation sub-items list: the children of the current entity in the side panel - minimal
 * columns, no insert / delete / filter, single selection that is NOT a current entity; double click or
 * Enter dives to the child and shows its details.
 */
const GuifadSubItemsList: React.FC<{
  dataSource: IDataSource
  dataSourceManager?: IDataSourceManagerWidget
  schemaRoot?: SchemaRoot | null
  /** the parent filter (children of the current entity) */
  filter: LogicalExpression | null
  layout?: EntityLayout
  onDive: (record: any) => void
  'aria-label': string
}> = ({ dataSource, dataSourceManager, schemaRoot, filter, layout, onDive, 'aria-label': ariaLabel }) => {
  const include: string[] | undefined = useMemo(() => {
    if (!dataSource.entitySchema) return undefined
    const names: string[] = fieldsFromSchema(dataSource.entitySchema, {
      schemaRoot,
      layout,
    }).map((f) => f.name)
    const table: string[] = (layout?.tableFields ?? []).filter((n) => names.includes(n))
    return (table.length > 0 ? table : names).slice(0, SUB_ITEM_COLUMNS)
  }, [dataSource, schemaRoot, layout])
  return (
    <DataSourceTable
      aria-label={ariaLabel}
      className='UShell_GuifadSubItemsList'
      dataSource={dataSource}
      dataSourceManager={dataSourceManager}
      schemaRoot={schemaRoot}
      layout={layout}
      include={include}
      filter={filter ?? undefined}
      showSearch={false}
      showFilterChips={false}
      filterable={false}
      columnChooser={false}
      selectionMode='single'
      onRowOpen={onDive}
      density='compact'
      defaultPageSize={10}
      emptyTitle='No items exist.'
    />
  )
}

export default GuifadSubItemsList
