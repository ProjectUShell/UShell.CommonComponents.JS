import React from 'react'
import ReportChartView from './ReportChartView'

/** @deprecated use `PieChart` (`donut`) of this package; the colors follow the theme, `dark` is ignored */
const ReportDonutChart: React.FC<{
  data: { [key: string]: any }[]
  groupBy: string[]
  stackBy: string[]
  reportValues: string[]
  dark?: boolean
  prefixToRemove?: string
}> = ({ data, groupBy, stackBy, reportValues, prefixToRemove }) => (
  <ReportChartView
    data={data}
    report={{ type: 'Donut', groupBy, stackBy, reportValues, prefixToRemove }}
  />
)

export default ReportDonutChart
