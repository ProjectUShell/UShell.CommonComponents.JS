import React from 'react'
import DataTable from '../controls/DataTable'

/**
 * @deprecated use `DataTable` (columns are resizable there). Shell with the props of the former
 * guifad ResizeableTable (second variant, initial widths per column).
 */
const ResizableTable: React.FC<{
  columns: { key: string; name: string; width: number }[]
  data: { [key: string]: string | number }[]
}> = ({ columns, data }) => (
  <DataTable
    records={data ?? []}
    columns={(columns ?? []).map((c) => ({ key: c.key, header: c.name, width: c.width }))}
    pagination={false}
    sortable={false}
  />
)

export default ResizableTable
