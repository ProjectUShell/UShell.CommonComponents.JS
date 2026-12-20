import React, { useMemo } from 'react'
import { IDataSource } from 'ushell-modulebase'
import { SchemaRoot } from 'fusefx-modeldescription'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'
import DataSourceForm from '../../../binding/DataSourceForm'
import { fieldsFromSchema } from '../../../binding/schemaFields'

/** number of fields of the mini details when the layout names no table fields */
const MINI_FIELD_COUNT = 6

/**
 * GuiFAD entity mini details: a small read-only form with enough fields to identify the record (the table
 * fields of the layout, else the first fields of the schema); the text can be selected and copied.
 */
const GuifadMiniDetails: React.FC<{
  dataSource: IDataSource
  dataSourceManager?: IDataSourceManagerWidget
  schemaRoot?: SchemaRoot | null
  record: any | null
  layout?: EntityLayout
  /** shown without record */
  emptyText?: React.ReactNode
}> = ({ dataSource, dataSourceManager, schemaRoot, record, layout, emptyText }) => {
  const include: string[] | undefined = useMemo(() => {
    if (!dataSource.entitySchema) return undefined
    const names: string[] = fieldsFromSchema(dataSource.entitySchema, {
      schemaRoot,
      layout,
    }).map((f) => f.name)
    const table: string[] = (layout?.tableFields ?? []).filter((n) => names.includes(n))
    return (table.length > 0 ? table : names).slice(0, MINI_FIELD_COUNT)
  }, [dataSource, schemaRoot, layout])
  if (!record) {
    return <p className='m-0 px-3 py-2 text-sm text-fg-muted'>{emptyText ?? 'Nothing selected.'}</p>
  }
  return (
    <div className='UShell_GuifadMiniDetails px-3 py-2'>
      <DataSourceForm
        dataSource={dataSource}
        dataSourceManager={dataSourceManager}
        schemaRoot={schemaRoot}
        record={record}
        layout={layout}
        include={include}
        readOnly
        toolbar='none'
        sectionsAs='plain'
        columns={1}
        warnOnUnload={false}
        aria-label='Mini details'
      />
    </div>
  )
}

export default GuifadMiniDetails
