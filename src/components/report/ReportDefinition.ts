import { LogicalExpression } from 'fusefx-repositorycontract'

export type ChartType = 'Table' | 'Bar' | 'Pie' | 'Line' | 'Area' | 'Donut'

export class ReportChartDefinition {
  type: ChartType = 'Bar'
  groupBy?: string[]
  stackBy?: string[]
  reportValues?: string[]
  limit: number = 20
  sortedBy: string = ''
  name: string = ''
  folder: string = 'My Reports'
  /** bars: the categories are on the horizontal axis (upright columns); false: lying bars */
  horizontal: boolean = false
  /** without effect: charts have one value axis */
  multiAxis: boolean = false
  /** without effect: the values of `stackBy` are stacked, see `sideBySide` */
  stacked: boolean = false
  /** bars: the values of `stackBy` next to each other instead of stacked */
  sideBySide?: boolean
  prefixToRemove?: string = ''
}

export class ReportDefinition extends ReportChartDefinition {
  filter?: LogicalExpression
}
