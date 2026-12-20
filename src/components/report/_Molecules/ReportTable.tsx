import React, { useMemo, useState } from 'react'
import { IReportService } from '../IReportService'
import { useQuery } from '@tanstack/react-query'
import { LogicalExpression, PagingParams, SortingField } from 'fusefx-repositorycontract'
import DataTable from '../../../controls/DataTable'
import { DataTableColumn } from '../../../controls/dataTableModel'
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
    const c: DataTableColumn[] = []
    if (!data?.page) return []
    if (data.page?.length == 0) {
      // sorted copies: the report definition must not be changed
      ;[...(report.groupBy || [])].sort().forEach((g) => {
        c.push({ key: g, header: g, sortable: true })
      })
      ;[...(report.reportValues || [])].sort().forEach((v) => {
        c.push({ key: v, header: v, sortable: false })
      })
    } else {
      const dataRef: any = data.page[0]
      Object.keys(dataRef).forEach((k: string) => {
        const isDuration: boolean = k.toLocaleLowerCase().includes('duration')
        const sample: any = dataRef[k]
        c.push({
          key: k,
          header: k,
          sortable: true,
          type: !isDuration && typeof sample == 'number' ? 'number' : 'text',
          render: isDuration ? (cellValue) => getTimeSpanString(cellValue as number) : undefined,
        })
      })
    }
    return c
  }, [data, report])

  if (error) {
    return <ReportError error={error}></ReportError>
  }

  if (isLoading) {
    return <DataTable aria-label='Report' columns={[]} records={[]} loading />
  }

  if (!data) {
    return <div>No data</div>
  }

  return (
    <div className='h-full'>
      <DataTable
        aria-label={'Report'}
        columns={columns}
        records={data.page || []}
        getRowId={(_: any, i: number) => i}
        manualSorting
        multiSort={false}
        sorting={sortingParams.map((sp) => ({ key: sp.fieldName, descending: !!sp.descending }))}
        onSortingChange={(s) => {
          setSortingParams(s.slice(-1).map((x) => ({ fieldName: x.key, descending: x.descending })))
          setPagingParams((pp) => ({ ...pp, pageNumber: 1 }))
        }}
        paging={{ page: pagingParams.pageNumber, pageSize: pagingParams.pageSize }}
        onPagingChange={(p) => setPagingParams({ pageNumber: p.page, pageSize: p.pageSize })}
        total={data.totalCount}
        pageSizeOptions={[20, 50, 100, 200]}
        stickyHeader
      />
    </div>
  )
}

export default ReportTable
