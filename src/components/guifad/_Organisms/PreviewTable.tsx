import React, { useEffect, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import Table, { TableColumn } from './Table'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { getParentFilter } from '../../../data/DataSourceService'

const previewColumns: TableColumn[] = [
  { label: 'Label', fieldName: 'label', fieldType: 'text', key: 'label', maxCellLength: 40 },
]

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
    <div className='h-full w-full max-w-full pr-1 ml-0 -mt-1 border-0 border-red-400'>
      <Table
        columns={previewColumns}
        records={records}
        onRecordEnter={onRecordEnter}
        className='overflow-auto pl-1'
        classNameHeader='bg-bg1 dark:bg-bg3dark border dark:border-bg3dark'
        pagingParams={{ pageSize: 10, pageNumber: 1 }}
        totalCount={10}
        rowHeight={1}
      ></Table>
    </div>
  )
}

export default PreviewTable
