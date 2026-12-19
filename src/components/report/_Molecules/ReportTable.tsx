import React, { useMemo, useState } from 'react'
import { IReportService } from '../IReportService'
import { useQuery } from '@tanstack/react-query'
import { LogicalExpression, PagingParams, SortingField } from 'fusefx-repositorycontract'
import Table, { TableColumn } from '../../guifad/_Organisms/Table'
import { ReportDefinition } from '../ReportDefinition'
import { EntitySchema } from 'fusefx-modeldescription'
import { getTimeSpanString } from '../ReportUtils'
import { ReportError } from '../EnsureQueryClient'

const ReportTable: React.FC<{
  reportService: IReportService
  report: ReportDefinition
  entitySchema: EntitySchema
}> = ({ reportService, report, entitySchema }) => {
  const [sortingParams, setSortingParams] = useState<SortingField[]>([])
  const [pagingParams, setPagingParams] = useState<PagingParams>({ pageNumber: 1, pageSize: 100 })

  const { isLoading, error, data } = useQuery({
    queryKey: ['report', report, sortingParams, pagingParams],
    // errors (also synchronous ones) reject the query and are rendered below
    queryFn: async () =>
      reportService.generateReport(
        report,
        sortingParams.map((sp) => (sp.descending ? '^' + sp.fieldName : sp.fieldName)),
        pagingParams.pageSize,
        (pagingParams.pageNumber - 1) * pagingParams.pageSize,
      ),
  })

  const columns = useMemo(() => {
    const c: TableColumn[] = []
    if (!data?.page) return []
    if (data.page?.length == 0) {
      // sorted copies: the report definition must not be changed
      ;[...(report.groupBy || [])].sort().forEach((g) => {
        c.push({ fieldName: g, fieldType: 'string', key: g, label: g, sortable: true })
      })
      ;[...(report.reportValues || [])].sort().forEach((v) => {
        c.push({ fieldName: v, fieldType: 'string', key: v, label: v, sortable: false })
      })
    } else {
      const dataRef: any = data.page[0]
      Object.keys(dataRef).forEach((k: string) => {
        c.push({
          fieldName: k,
          fieldType: 'string',
          key: k,
          label: k,
          sortable: true,
          onRenderCell: k.toLocaleLowerCase().includes('duration')
            ? (cellValue, record) => {
                return <div>{getTimeSpanString(cellValue as number)}</div>
              }
            : undefined,
        })
      })
    }
    return c
  }, [data, report])

  if (error) {
    return <ReportError error={error}></ReportError>
  }

  if (isLoading) {
    return <div>Loading</div>
  }

  if (!data) {
    return <div>No data</div>
  }

  return (
    <div className='border-0 border-blue-500 h-full'>
      <Table
        columns={columns}
        records={data.page || []}
        onSortingParamsChange={(sp, csp) => {
          setSortingParams([csp])
        }}
        initialSortingParams={sortingParams}
        pagingParams={pagingParams}
        onPagingParamsChange={(pp) => setPagingParams(pp)}
        totalCount={data.totalCount}
      ></Table>
    </div>
  )
}

export default ReportTable
