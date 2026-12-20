import React, { useEffect, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import DataTable from '../../../controls/DataTable'
import { DataTableColumn } from '../../../controls/dataTableModel'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { getParentFilter } from '../../../data/DataSourceService'

const previewColumns: DataTableColumn[] = [{ key: 'label', header: 'Label', maxWidth: 320 }]

/** the first records of a relation (entity refs) - double click / Enter opens one */
const PreviewTable: React.FC<{
  dataSource: IDataSource | null
  parentSchema: EntitySchema
  parent: any
  schemaRoot: SchemaRoot
  onRecordEnter: (r: any) => void
  onSelectedRecordsChange: (selectedRecords: any[]) => void
}> = ({ dataSource, onRecordEnter, onSelectedRecordsChange, schemaRoot, parentSchema, parent }) => {
  const [records, setRecords] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setRecords([])
    setError(null)
    if (!dataSource?.entitySchema) return
    let cancelled = false
    try {
      const parentFilter: LogicalExpression | null =
        parentSchema && parent && schemaRoot
          ? getParentFilter(schemaRoot, parentSchema, dataSource.entitySchema, parent)
          : null
      Promise.resolve()
        .then(() =>
          dataSource.getEntityRefs(parentFilter ? parentFilter : undefined, {
            pageNumber: 1,
            pageSize: 10,
          }),
        )
        .then((r) => {
          if (cancelled) return
          setRecords(r?.page ?? [])
        })
        .catch((ex: any) => {
          if (cancelled) return
          console.error('PreviewTable: loading the entity refs failed', ex)
          setError(`${ex?.message ?? ex}`)
        })
    } catch (ex: any) {
      setError(`${ex?.message ?? ex}`)
    }
    return () => {
      cancelled = true
    }
  }, [dataSource, parentSchema, parent, schemaRoot])

  if (!dataSource) {
    return <div className='p-2 text-xs text-gray-400'>No data source</div>
  }
  if (error) {
    return <div className='p-2 text-xs text-red-500'>{error}</div>
  }

  return (
    <div className='h-full w-full max-w-full'>
      <DataTable
        aria-label={dataSource.entitySchema?.namePlural || dataSource.entitySchema?.name || 'Preview'}
        columns={previewColumns}
        records={records}
        getRowId={(r: any, i: number) => (r?.key !== undefined ? JSON.stringify(r.key) : i)}
        onRowOpen={onRecordEnter}
        pagination={false}
        sortable={false}
        density='compact'
        bordered={false}
        columnChooser={false}
        emptyTitle='No records'
      />
    </div>
  )
}

export default PreviewTable
