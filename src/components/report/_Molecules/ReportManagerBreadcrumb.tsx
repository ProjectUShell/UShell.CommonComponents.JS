import React from 'react'
import Breadcrumb from '../../../controls/Breadcrumb'
import { ReportDefinition } from '../ReportDefinition'

const ReportManagerBreadcrumb: React.FC<{
  reportCollection: ReportDefinition[]
  report: ReportDefinition | null
  setReport: (r: ReportDefinition | null) => void
}> = ({ report, setReport }) => (
  <Breadcrumb
    aria-label='Report'
    items={[
      { id: 'reports', label: 'Reports', onClick: () => setReport(null) },
      ...(report
        ? [
            ...(report.folder ? [{ id: 'folder', label: report.folder }] : []),
            { id: 'report', label: report.name || '(no name)' },
          ]
        : []),
    ]}
  />
)

export default ReportManagerBreadcrumb
