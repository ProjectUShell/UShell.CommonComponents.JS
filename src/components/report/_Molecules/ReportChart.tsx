import React, { useMemo } from 'react'
import { IReportService } from '../IReportService'
import { ReportServiceConnector } from '../ReportServiceConnector'
import { useQuery } from '@tanstack/react-query'
import { EnsureQueryClient, ReportError } from '../EnsureQueryClient'
import { ReportDefinition } from '../ReportDefinition'
import ReportChartView from './ReportChartView'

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
    ></ReportChart1>
  )
}

export const ReportChart1: React.FC<{
  reportService: IReportService
  report: ReportDefinition
  dark: boolean
  legend: boolean
  xAxis: boolean
  yAxis: boolean
}> = ({ reportService, report, dark, legend, xAxis, yAxis }) => {
  return (
    <EnsureQueryClient>
      <ReportChart1Inner
        reportService={reportService}
        report={report}
        dark={dark}
        legend={legend}
        xAxis={xAxis}
        yAxis={yAxis}
      ></ReportChart1Inner>
    </EnsureQueryClient>
  )
}

export const ReportChart1Inner: React.FC<{
  reportService: IReportService
  report: ReportDefinition
  dark: boolean
  legend: boolean
  xAxis: boolean
  yAxis: boolean
}> = ({ reportService, report, dark, legend, xAxis, yAxis }) => {
  const { isLoading, error, data } = useQuery({
    queryKey: [`report_${report.name}`, report],
    // errors (also synchronous ones) reject the query and are rendered below
    queryFn: async () => reportService.generateReport(report, [report.sortedBy], report.limit, 0),
  })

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
    <div className='flex h-full max-h-full min-h-48 w-full'>
      <ReportChartView
        data={data.page ?? []}
        report={report}
        legend={legend}
        xAxis={xAxis}
        yAxis={yAxis}
      />
    </div>
  )
}

export default ReportChart
