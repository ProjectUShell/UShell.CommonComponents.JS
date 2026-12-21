import React, { useMemo } from 'react'
import { SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import { EntityLayout } from '../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { ChartFrameProps } from '../charts/ChartFrame'
import { ChartPoint } from '../charts/chartModel'
import { DataSourceReportService } from '../components/report/DataSourceReportService'
import { ChartType, ReportDefinition } from '../components/report/ReportDefinition'
import { parseReportField, reportRowFilter } from '../components/report/reportEvaluation'
import { describeIncomplete, stackLabelOf } from '../components/report/ReportUtils'
import { useReportFields } from '../components/report/useReportFields'
import { useReportResult } from '../components/report/useReportResult'
import ReportChartView, {
  ReportChartOptions,
} from '../components/report/_Molecules/ReportChartView'

export interface DataSourceChartPoint extends ChartPoint {
  /** the records behind the bar / point / slice, e.g. for the `filter` of a DataSourceTable */
  filter: LogicalExpression | null
  /** the clicked color (value of `splitBy`) */
  splitLabel?: string
}

export interface DataSourceChartProps
  extends Omit<ChartFrameProps, 'loading' | 'error' | 'onRetry'>, ReportChartOptions {
  /** the data source (FUSE-fx repository, local store, ...); null shows an empty chart */
  dataSource: IDataSource | null | undefined
  /** labels of referenced records (lookups) and the schema root */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** relations and known values; default: from `dataSourceManager` */
  schemaRoot?: SchemaRoot | null
  /** labels and static dropdown entries */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** default 'bar' */
  type?: 'bar' | 'line' | 'area' | 'pie' | 'donut'
  /** bars: 'vertical' (default) columns, 'horizontal' bars for long names */
  orientation?: 'vertical' | 'horizontal'
  /** field(s) of the categories; periods of dates: `month(OrderDate)`, also year, quarter, day */
  groupBy: string | string[]
  /** one color per value of this field / these fields */
  splitBy?: string | string[]
  /** bars: the values of `splitBy` next to each other instead of stacked */
  sideBySide?: boolean
  /** `count(1)` (default), `sum(Field)`, `avg(Field)`, `min(Field)`, `max(Field)` */
  value?: string | string[]
  /** field or value, '^' in front: descending, e.g. `^sum(Amount)`; default: the order of the groups */
  sortBy?: string
  /** most groups that are shown (default 20, all for periods) */
  limit?: number
  /** which records are evaluated */
  filter?: LogicalExpression | null
  /** most records that are loaded (default 10,000); a note tells when there are more */
  maxRecords?: number
  legend?: boolean
  categoryAxis?: boolean
  valueAxis?: boolean
  /** click on a bar / point / slice, with the filter for its records */
  onSelect?: (point: DataSourceChartPoint) => void
  /** changing this value loads again */
  reloadKey?: unknown
}

const TYPES: { [type: string]: ChartType } = {
  bar: 'Bar',
  line: 'Line',
  area: 'Area',
  pie: 'Pie',
  donut: 'Donut',
}
const listOf = (v: string | string[] | undefined): string[] =>
  v === undefined ? [] : Array.isArray(v) ? v : [v]

/**
 * A chart of an `IDataSource` in one line: loads the records, groups and aggregates them in the browser.
 * Labels of lookups and known values come from the schema, like in DataSourceTable.
 *
 * @example
 * <DataSourceChart title='Orders' dataSource={orders} dataSourceManager={dataStore}
 *   type='line' groupBy='month(OrderDate)' value='sum(Amount)' />
 */
const DataSourceChart: React.FC<DataSourceChartProps> = ({
  dataSource,
  dataSourceManager,
  schemaRoot,
  layout,
  type = 'bar',
  orientation = 'vertical',
  groupBy: groupByProp,
  splitBy,
  sideBySide,
  value,
  sortBy = '',
  limit,
  filter,
  maxRecords,
  categoryAxis = true,
  valueAxis = true,
  onSelect,
  reloadKey,
  height = 280,
  note,
  ...viewProps
}) => {
  const service = useMemo(
    () =>
      dataSource
        ? new DataSourceReportService(dataSource, {
            dataSourceManager,
            schemaRoot,
            layout,
            maxRecords,
          })
        : null,
    [dataSource, dataSourceManager, schemaRoot, layout, maxRecords],
  )
  const groupBy: string[] = listOf(groupByProp)
  const values: string[] = listOf(value)
  const report: ReportDefinition = {
    ...new ReportDefinition(),
    type: TYPES[type],
    horizontal: orientation == 'vertical',
    groupBy,
    stackBy: listOf(splitBy),
    sideBySide,
    reportValues: values.length ? values : ['count(1)'],
    filter: filter ?? undefined,
  }
  const periods: boolean = groupBy.length == 1 && !!parseReportField(groupBy[0]).part
  // a pie folds the rest into "Other" itself
  const isPie: boolean = type == 'pie' || type == 'donut'
  const { result, resultReport, loading, error, reload } = useReportResult(
    service,
    report,
    [sortBy],
    limit ?? (periods || isPie ? 0 : 20),
    0,
    reloadKey,
  )
  const { labels } = useReportFields(dataSource?.entitySchema, service?.schemaRoot, layout)
  const incomplete: string | undefined = describeIncomplete(result, { limited: true })
  // columns lie on the horizontal axis, bars on the vertical one
  const swapped: boolean = type == 'bar' && orientation == 'horizontal'

  return (
    <ReportChartView
      {...viewProps}
      height={height}
      data={result?.page ?? EMPTY}
      report={{
        ...report,
        groupBy: resultReport.groupBy,
        stackBy: resultReport.stackBy,
        reportValues: resultReport.reportValues,
      }}
      fieldLabels={labels}
      xAxis={swapped ? valueAxis : categoryAxis}
      yAxis={swapped ? categoryAxis : valueAxis}
      loading={loading}
      error={error}
      onRetry={reload}
      note={
        incomplete || note ? (
          <>
            {incomplete} {note}
          </>
        ) : undefined
      }
      onSelect={
        onSelect
          ? (p) => {
              const stackBy: string[] = resultReport.stackBy ?? []
              // "sum(Amount)(Paid)" -> "Paid"; not for "Other", it has several values
              const reportValue = resultReport.reportValues?.find((v) =>
                p.seriesKey.startsWith(v + '('),
              )
              const column: string = p.seriesKey
              onSelect({
                ...p,
                filter: reportRowFilter(p.record, resultReport.groupBy ?? [], { stackBy, column }),
                splitLabel:
                  stackBy.length && reportValue && p.record && column in p.record
                    ? stackLabelOf(column, reportValue)
                    : undefined,
              })
            }
          : undefined
      }
    />
  )
}

const EMPTY: any[] = []

export default DataSourceChart
