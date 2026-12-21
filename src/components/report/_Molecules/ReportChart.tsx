import React, { useMemo } from 'react'
import { EntitySchema } from 'fusefx-modeldescription'
import { IReportService } from '../IReportService'
import { ReportServiceConnector } from '../ReportServiceConnector'
import { ReportDefinition } from '../ReportDefinition'
import { describeIncomplete } from '../ReportUtils'
import { useReportResult } from '../useReportResult'
import { useReportFields } from '../useReportFields'
import ReportChartView from './ReportChartView'

/** the count of a FUSE-fx report service as chart */
const ReportChart: React.FC<{ reportServiceUrl: string; dark: boolean }> = ({
  reportServiceUrl,
  dark,
}) => {
  const reportService = useMemo(
    () => new ReportServiceConnector(reportServiceUrl),
    [reportServiceUrl],
  )
  const report = useMemo(() => new ReportDefinition(), [])
  return (
    <ReportChart1
      reportService={reportService}
      report={report}
      dark={dark}
      legend={true}
      xAxis={true}
      yAxis={true}
    />
  )
}

export interface ReportChart1Props {
  reportService: IReportService
  report: ReportDefinition
  /** @deprecated without effect, the colors follow the theme */
  dark?: boolean
  legend: boolean
  xAxis: boolean
  yAxis: boolean
  /** labels of the fields and known values */
  entitySchema?: EntitySchema
  /** button that shows the values as a table (default true) */
  tableToggle?: boolean
  /** changing this value loads again */
  reloadKey?: unknown
}

/** the chart of a report */
export const ReportChart1: React.FC<ReportChart1Props> = ({
  reportService,
  report,
  legend,
  xAxis,
  yAxis,
  entitySchema,
  tableToggle,
  reloadKey,
}) => {
  const { result, resultReport, loading, error, reload } = useReportResult(
    reportService,
    report,
    [report.sortedBy ?? ''],
    report.limit,
    0,
    reloadKey,
  )
  const { labels } = useReportFields(entitySchema, reportService.schemaRoot, reportService.layout)
  return (
    <div className='flex h-full max-h-full min-h-48 w-full'>
      <ReportChartView
        data={result?.page ?? []}
        // the data of the last result with the current look
        report={{
          ...report,
          groupBy: resultReport.groupBy,
          stackBy: resultReport.stackBy,
          reportValues: resultReport.reportValues,
        }}
        legend={legend}
        xAxis={xAxis}
        yAxis={yAxis}
        fieldLabels={labels}
        tableToggle={tableToggle}
        loading={loading}
        error={error}
        onRetry={reload}
        note={describeIncomplete(result, { limited: true })}
      />
    </div>
  )
}

/** @deprecated use ReportChart1 */
export const ReportChart1Inner = ReportChart1

export default ReportChart
