import React, { useEffect, useState } from 'react'
import { EntitySchema } from 'fusefx-modeldescription'
import Tabs from '../../../controls/Tabs'
import { IReportService } from '../IReportService'
import { ReportDefinition } from '../ReportDefinition'
import { ReportChart1 } from '../_Molecules/ReportChart'
import ReportTable from '../_Molecules/ReportTable'

/** the result of a report as chart or table; starts with what the report is made for */
const ReportResultViewer: React.FC<{
  report: ReportDefinition
  reportService: IReportService
  entitySchema: EntitySchema
  /** @deprecated without effect, the colors follow the theme */
  dark?: boolean
  /** content right of the tabs */
  actions?: React.ReactNode
  /** changing this value loads again */
  reloadKey?: unknown
}> = ({ report, reportService, entitySchema, actions, reloadKey }) => {
  const preferred: string = report.type == 'Table' ? 'table' : 'chart'
  const [tab, setTab] = useState<string>(preferred)
  useEffect(() => setTab(preferred), [preferred, report.type])
  return (
    <Tabs
      fill
      size='small'
      aria-label='Result'
      value={tab}
      onChange={setTab}
      panelClassName='overflow-auto p-3'
      actions={actions}
      items={[
        {
          id: 'chart',
          label: 'Chart',
          content: () => (
            <ReportChart1
              reportService={reportService}
              report={report}
              entitySchema={entitySchema}
              reloadKey={reloadKey}
              // there is a tab for the table
              tableToggle={false}
              legend
              xAxis
              yAxis
            />
          ),
        },
        {
          id: 'table',
          label: 'Table',
          content: () => (
            <ReportTable
              reportService={reportService}
              report={report}
              entitySchema={entitySchema}
              reloadKey={reloadKey}
            />
          ),
        },
      ]}
    />
  )
}

export default ReportResultViewer
