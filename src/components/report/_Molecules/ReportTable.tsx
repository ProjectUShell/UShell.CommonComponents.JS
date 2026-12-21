import React, { useEffect, useMemo, useState } from 'react'
import { EntitySchema } from 'fusefx-modeldescription'
import DataTable from '../../../controls/DataTable'
import { DataTableColumn, DataTablePaging, DataTableSort } from '../../../controls/dataTableModel'
import { formatChartValue } from '../../../charts/chartModel'
import { IReportService } from '../IReportService'
import { ReportDefinition } from '../ReportDefinition'
import {
  describeIncomplete,
  describeReportKey,
  formatReportField,
  getReportSeries,
  stackLabelOf,
} from '../ReportUtils'
import { useReportFields } from '../useReportFields'
import { useReportResult } from '../useReportResult'
import { reportValueFormat } from './ReportChartView'

/** the result of a report as table: all groups, with paging and sorting by the report service */
const ReportTable: React.FC<{
  reportService: IReportService
  report: ReportDefinition
  entitySchema: EntitySchema
  /** changing this value loads again */
  reloadKey?: unknown
}> = ({ reportService, report, entitySchema, reloadKey }) => {
  const sortedBy: string = report.sortedBy ?? ''
  const initial = (): DataTableSort[] =>
    sortedBy.replace('^', '')
      ? [{ key: sortedBy.replace('^', ''), descending: sortedBy.startsWith('^') }]
      : []
  const [sorting, setSorting] = useState<DataTableSort[]>(initial)
  const [paging, setPaging] = useState<DataTablePaging>({ page: 1, pageSize: 100 })
  const definitionKey: string = JSON.stringify([
    report.filter,
    report.groupBy,
    report.stackBy,
    report.reportValues,
    sortedBy,
  ])
  useEffect(() => {
    setSorting(initial())
    setPaging((p) => ({ ...p, page: 1 }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [definitionKey])

  const { result, resultReport, loading, error } = useReportResult(
    reportService,
    report,
    sorting.map((s) => (s.descending ? '^' + s.key : s.key)),
    paging.pageSize,
    (paging.page - 1) * paging.pageSize,
    reloadKey,
  )
  const { labels } = useReportFields(entitySchema, reportService.schemaRoot, reportService.layout)

  const columns: DataTableColumn[] = useMemo(() => {
    const groupBy: string[] = resultReport.groupBy ?? []
    const stackBy: string[] = resultReport.stackBy ?? []
    const page = result?.page ?? []
    const found = getReportSeries(page, groupBy, stackBy, resultReport.reportValues ?? [])
    const names = page.length ? groupBy.filter((g) => page.some((d) => g in d)) : groupBy
    return [
      ...names.map((g) => ({
        key: g,
        header: describeReportKey(g, labels),
        value: (r: any) => r[g],
        render: (v: unknown) => formatReportField(g, v),
      })),
      ...found.flatMap((g) =>
        g.keys.map((key) => {
          const stack: string | undefined = stackLabelOf(key, g.reportValue)
          const label: string = describeReportKey(g.reportValue, labels)
          const numeric: boolean = page.every((d) => d[key] == null || typeof d[key] == 'number')
          return {
            key,
            header: stack ? (found.length > 1 ? `${stack}: ${label}` : stack) : label,
            value: (r: any) => r[key],
            type: numeric ? ('number' as const) : ('text' as const),
            render: (v: unknown) =>
              numeric
                ? formatChartValue(v, reportValueFormat(key))
                : v == null
                  ? ''
                  : formatReportField(key, v),
          }
        }),
      ),
    ]
  }, [result, resultReport, labels])
  const note: string | undefined = describeIncomplete(result)

  return (
    <div className='flex h-full min-h-0 flex-col gap-2'>
      <DataTable
        className='min-h-0 flex-1'
        aria-label={report.name || 'Report'}
        columns={columns}
        records={error ? [] : (result?.page ?? [])}
        getRowId={(_, i) => i}
        loading={loading}
        error={error}
        manualSorting
        multiSort={false}
        sorting={sorting}
        onSortingChange={(s) => {
          setSorting(s.slice(-1))
          setPaging((p) => ({ ...p, page: 1 }))
        }}
        paging={paging}
        onPagingChange={setPaging}
        total={result?.totalCount ?? 0}
        pageSizeOptions={[20, 50, 100, 200]}
        stickyHeader
      />
      {note && <div className='text-xs text-fg-muted'>{note}</div>}
    </div>
  )
}

export default ReportTable
