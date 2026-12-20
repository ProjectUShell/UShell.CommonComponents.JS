import React from 'react'
import DataTable from '../controls/DataTable'

/**
 * @deprecated use `DataTable` (columns are resizable there). Shell with the props of the former
 * guifad ResizableTable.
 */
const ResizableTable: React.FC<{
  columns: { key: string; title: string }[]
  data: any[]
}> = ({ columns, data }) => (
  <DataTable
    records={data ?? []}
    columns={(columns ?? []).map((c) => ({ key: c.key, header: c.title, width: 150 }))}
    pagination={false}
    sortable={false}
  />
)

export default ResizableTable
