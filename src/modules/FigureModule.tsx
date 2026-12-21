import React, { useContext, useMemo } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IWidget } from 'ushell-modulebase'
import { combineExpressions } from '../binding/columnFilters'
import { countRecords } from '../binding/useDataSourceTable'
import { ChartFormat, toChartNumber } from '../charts/chartModel'
import StatTile from '../charts/StatTile'
import { DataSourceReportService } from '../components/report/DataSourceReportService'
import { IReportService } from '../components/report/IReportService'
import { ReportDefinition } from '../components/report/ReportDefinition'
import {
  DatePart,
  datePartOf,
  formatPeriod,
  parseReportValue,
  periodStart,
  ReportRow,
} from '../components/report/reportEvaluation'
import { describeIncomplete } from '../components/report/ReportUtils'
import { useReportResult } from '../components/report/useReportResult'
import { FieldOperators } from '../data/FieldOperators'
import Icon from '../icons/Icon'
import {
  AnalysisParameters,
  analysisParameters,
  formatParameter,
  recordsOpenedEvent,
  showRecordsParameter,
  useDrillDown,
} from './analysis'
import { StandardModule } from './moduleDescription'
import { ModuleArea, ModuleInCardContext } from './ModuleFrame'
import { RecordModule, useRecordModule, useReloadKey } from './moduleRecords'

interface FigureModuleParameters extends AnalysisParameters {
  value: string
  maxRecords: number
  dateField?: string
  period: DatePart
  shownPeriod: 'last' | 'current'
  trendPeriods: number
  goodDirection: 'up' | 'down' | 'neutral'
  compact: boolean
  icon?: string
  format?: ChartFormat
}

/** the periods that end with the shown one, oldest first: ['2026-10', '2026-11', '2026-12'] */
export function periodsUntil(
  today: Date,
  part: DatePart,
  shown: 'last' | 'current',
  count: number,
): string[] {
  const current: string = datePartOf(today, part)!
  const end: number = shown == 'last' ? -1 : 0
  return Array.from({ length: count }, (_, i) =>
    datePartOf(periodStart(current, part, end - (count - 1 - i)), part)!,
  )
}

const FigureModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<FigureModuleParameters>(widget, figureModule.parameters)
  const inCard: boolean = useContext(ModuleInCardContext)
  if (m.problems) return <>{m.problems}</>
  return (
    <ModuleArea>
      <div className={inCard ? 'h-full' : 'w-80 max-w-full'}>
        <RecordFigure key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName} {...m} />
      </div>
    </ModuleArea>
  )
}

const RecordFigure: React.FC<RecordModule<FigureModuleParameters>> = (module) => {
  const { parameters: p, dataSource, manager } = module
  const schema = dataSource.entitySchema!
  const { reloadKey } = useReloadKey(schema.name)
  const { filter, open, dialog } = useDrillDown(module)

  const { dateField, period, shownPeriod } = p
  // the day is part of the key: a dashboard may stay open over midnight
  const today: string = datePartOf(new Date(), 'day')!
  const periods: string[] = useMemo(
    () =>
      dateField
        ? // the one before is needed for the comparison
          periodsUntil(new Date(), period, shownPeriod, Math.max(2, p.trendPeriods))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateField, period, shownPeriod, p.trendPeriods, today],
  )
  /** records from the first to the last period */
  const between = (first: string, last: string): LogicalExpression => {
    const predicate = (operator: string, day: string): any => ({
      fieldName: dateField,
      operator,
      valueSerialized: JSON.stringify(day),
    })
    return {
      matchAll: true,
      negate: false,
      predicates: [
        predicate(FieldOperators.GreaterOrEqual, periodStart(first, period)),
        predicate(FieldOperators.Less, periodStart(last, period, 1)),
      ],
      subTree: [],
    }
  }

  const parsed = parseReportValue(p.value)
  const onlyCounts: boolean = !dateField && parsed?.fn == 'count' && !parsed.field
  const service = useMemo(() => {
    const evaluated: IReportService = new DataSourceReportService(dataSource, {
      dataSourceManager: manager,
      layout: p.layoutDescription,
      maxRecords: p.maxRecords,
    })
    if (!onlyCounts) return evaluated
    // the server counts, no records are loaded
    return {
      getEntitySchema: () => evaluated.getEntitySchema(),
      generateReport: async (r: ReportDefinition) => ({
        page: [{ [p.value]: await countRecords(dataSource, r.filter) }],
        totalCount: 1,
      }),
    }
  }, [dataSource, manager, p.layoutDescription, p.maxRecords, onlyCounts, p.value])
  const group: string = `${period}(${dateField})`
  const report: ReportDefinition = {
    ...new ReportDefinition(),
    groupBy: dateField ? [group] : [],
    reportValues: [p.value],
    filter:
      (dateField
        ? combineExpressions([filter, between(periods[0], periods[periods.length - 1])])
        : filter) ?? undefined,
  }
  const { result, loading, error } = useReportResult(service, report, [], 0, 0, reloadKey)

  // nothing happened in a period: that is 0, but there is no average of nothing
  const fn = parsed?.fn
  const nothing: number | null = fn == 'count' || fn == 'sum' ? 0 : null
  const valueOf = (row: ReportRow | undefined): number | null =>
    row ? toChartNumber(row[p.value]) : nothing
  const rows: ReportRow[] = result?.page ?? []
  const values: (number | null)[] = dateField
    ? periods.map((x) => valueOf(rows.find((r) => r[group] == x)))
    : [valueOf(rows[0])]
  const value: number | null = result ? values[values.length - 1] : null
  const before: number | null = values.length > 1 ? values[values.length - 2] : null
  // an unfinished period cannot be compared with a whole one
  const compares: boolean =
    !!result && !!dateField && shownPeriod == 'last' && value !== null && !!before

  const last: string | undefined = periods[periods.length - 1]
  const periodText: string = last ? formatPeriod(last, period) : ''
  const label: string = [p.title ?? schema.namePlural ?? schema.name, periodText]
    .filter(Boolean)
    .join(' · ')
  const incomplete: string | undefined = describeIncomplete(result, { limited: true })

  return (
    <>
      <StatTile
        className='h-full'
        label={label}
        value={value}
        format={p.format}
        compact={p.compact}
        icon={p.icon ? <Icon name={p.icon} /> : undefined}
        loading={loading}
        error={error ?? incomplete}
        delta={compares ? (value! - before!) / Math.abs(before!) : undefined}
        deltaLabel={
          compares ? `vs. ${formatPeriod(periods[periods.length - 2], period)}` : undefined
        }
        upIsGood={p.goodDirection == 'neutral' ? 'neutral' : p.goodDirection == 'up'}
        trend={result && dateField && p.trendPeriods > 1 ? values : undefined}
        onClick={
          open ? () => open(last ? between(last, last) : null, periodText, value) : undefined
        }
      />
      {dialog}
    </>
  )
}

export const figureModule: StandardModule = {
  widgetClass: 'figure',
  aliases: ['kpi'],
  title: 'Key figure',
  description:
    'One number: how many records or their sum, with the change against the period before and a trend. Made for the cards of a dashboard.',
  category: 'Analysis',
  icon: 'trending-up',
  component: FigureModule,
  parameters: [
    ...analysisParameters,
    {
      name: 'value',
      title: 'Value',
      type: 'aggregates',
      default: 'count(1)',
      group: 'Data',
      description:
        'count(1) counts the records; sum(Field), avg(Field), min(Field), max(Field). Only one.',
    },
    {
      name: 'dateField',
      title: 'Field with the date',
      type: 'field',
      group: 'Data',
      description:
        'With it the value belongs to one period and is compared with the one before. Without it all records count.',
    },
    {
      name: 'period',
      title: 'Period',
      type: 'choice',
      default: 'month',
      choices: [
        { value: 'day', label: 'Day' },
        { value: 'month', label: 'Month' },
        { value: 'quarter', label: 'Quarter' },
        { value: 'year', label: 'Year' },
      ],
      group: 'Data',
      description: 'Needs the field with the date.',
    },
    {
      name: 'shownPeriod',
      title: 'Which period',
      type: 'choice',
      default: 'last',
      choices: [
        { value: 'last', label: 'The last complete one' },
        { value: 'current', label: 'The current one, without comparison' },
      ],
      group: 'Data',
      description: 'The current period is not complete, so it is not compared.',
    },
    {
      name: 'trendPeriods',
      title: 'Periods of the trend',
      type: 'number',
      default: 12,
      group: 'Display',
      description: 'Length of the small line; 0: no line.',
    },
    {
      name: 'goodDirection',
      title: 'What is good',
      type: 'choice',
      default: 'up',
      choices: [
        { value: 'up', label: 'More is better' },
        { value: 'down', label: 'Less is better' },
        { value: 'neutral', label: 'No rating' },
      ],
      group: 'Display',
      description: 'Color of the change.',
    },
    formatParameter,
    {
      name: 'compact',
      title: 'Short numbers',
      type: 'boolean',
      default: true,
      group: 'Display',
      description: '1.3M instead of 1,284,000; the whole number stands in the tooltip.',
    },
    {
      name: 'icon',
      title: 'Icon',
      type: 'text',
      group: 'Display',
      description: 'Name of an icon, for example users.',
    },
    showRecordsParameter,
  ],
  events: [recordsOpenedEvent],
  outputs: [],
}

export default FigureModule
