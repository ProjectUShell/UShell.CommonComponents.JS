import React, { useMemo, useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IWidget } from 'ushell-modulebase'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { combineExpressions } from '../binding/columnFilters'
import { DataSourceReportService } from '../components/report/DataSourceReportService'
import { IReportRepository } from '../components/report/IReportRepository'
import { LocalStorageReportRepository } from '../components/report/LocalStorageReportRepository'
import { ReportDefinition } from '../components/report/ReportDefinition'
import { ReportManager1 } from '../components/report/_Templates/ReportManager'
import { analysisParameters } from './analysis'
import { StandardModule } from './moduleDescription'
import { ModuleArea } from './ModuleFrame'
import { RecordModule, useRecordModule } from './moduleRecords'
import { updateUnitOfWork, valuesToExpression } from './moduleRuntime'

interface ReportsModuleParameters {
  entityName: string
  storeName?: string
  title?: string
  layoutDescription?: LayoutDescriptionRoot
  fixedValues?: { [field: string]: unknown }
  filter?: LogicalExpression
  maxRecords: number
  reports?: Partial<ReportDefinition>[]
  report?: string
  storageKey?: string
}

/** reports of the module description that nobody changes, and those of the user */
export function withGivenReports(
  given: Partial<ReportDefinition>[],
  own: IReportRepository,
): IReportRepository {
  const isGiven = (name: string): boolean => given.some((r) => r.name == name)
  const fixed: ReportDefinition[] = given.map((r) => ({
    ...new ReportDefinition(),
    folder: 'Standard',
    horizontal: true,
    ...r,
  }))
  return {
    getReports: async () => [
      ...fixed,
      // an own report that had the name first: the given one wins
      ...(await own.getReports()).filter((r) => !isGiven(r.name)),
    ],
    canSaveReport: (r) =>
      isGiven(r.name)
        ? { success: false, reason: 'This report is given. Save it under another name.' }
        : own.canSaveReport(r),
    canDeleteReport: (r) => !isGiven(r.name),
    addOrUpdateReport: (r) =>
      isGiven(r.name)
        ? Promise.reject(new Error('This report is given.'))
        : own.addOrUpdateReport(r),
    deleteReport: (r) =>
      isGiven(r.name) ? Promise.reject(new Error('This report is given.')) : own.deleteReport(r),
  }
}

const ReportsModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<ReportsModuleParameters>(widget, reportsModule.parameters)
  if (m.problems) return <>{m.problems}</>
  return (
    <ModuleArea title={m.parameters.title}>
      <Reports key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName} {...m} />
    </ModuleArea>
  )
}

const Reports: React.FC<RecordModule<ReportsModuleParameters>> = ({
  parameters: p,
  dataSource,
  manager,
  widget,
}) => {
  const service = useMemo(
    () =>
      new DataSourceReportService(dataSource, {
        dataSourceManager: manager,
        layout: p.layoutDescription,
        maxRecords: p.maxRecords,
        filter: combineExpressions([p.filter, valuesToExpression(p.fixedValues)]) ?? null,
      }),
    [dataSource, manager, p.layoutDescription, p.maxRecords, p.filter, p.fixedValues],
  )
  const entityName: string = dataSource.entitySchema!.name
  const repository = useMemo(
    () =>
      withGivenReports(
        p.reports ?? [],
        new LocalStorageReportRepository(`UShell_Reports_${p.storageKey ?? entityName}`),
      ),
    [p.reports, p.storageKey, entityName],
  )
  const [start] = useState<string | undefined>(
    () => widget.current.state.unitOfWork?.viewState?.report ?? p.report,
  )
  return (
    <div className='min-h-0 flex-1'>
      <ReportManager1
        reportRepository={repository}
        reportSerivce={service}
        openReport={start}
        onOpenReport={(name) => updateUnitOfWork(widget.current, { viewState: { report: name } })}
      />
    </div>
  )
}

export const reportsModule: StandardModule = {
  widgetClass: 'reports',
  title: 'Reports',
  description:
    'Reports over one entity that users build themselves: groups, values, filter, as table or chart. Given reports can stand in the module description.',
  category: 'Analysis',
  icon: 'chart-line',
  component: ReportsModule,
  parameters: [
    ...analysisParameters,
    {
      name: 'reports',
      title: 'Given reports',
      type: 'items',
      group: 'Data',
      description:
        'Reports for all users. Users cannot change them, but save a changed one under another name.',
      items: [
        {
          name: 'name',
          title: 'Name',
          type: 'text',
          required: true,
          description: 'Unique name of the report.',
        },
        {
          name: 'folder',
          title: 'Folder',
          type: 'text',
          default: 'Standard',
          description: 'Where the report is listed.',
        },
        {
          name: 'type',
          title: 'Shown as',
          type: 'choice',
          default: 'Bar',
          choices: ['Table', 'Bar', 'Line', 'Area', 'Pie', 'Donut'].map((t) => ({
            value: t,
            label: t,
          })),
          description: 'Table or kind of chart.',
        },
        {
          name: 'groupBy',
          title: 'Groups',
          type: 'groups',
          description: 'List of fields and periods, for example ["month(OrderDate)"].',
        },
        {
          name: 'stackBy',
          title: 'Colors',
          type: 'groups',
          description: 'List of fields, one color per value.',
        },
        {
          name: 'reportValues',
          title: 'Values',
          type: 'aggregates',
          description: 'List of values, for example ["sum(Amount)"].',
        },
        {
          name: 'filter',
          title: 'Filter',
          type: 'filter',
          description: 'Only these records.',
        },
        {
          name: 'sortedBy',
          title: 'Sorting',
          type: 'text',
          description: 'Field or value, with ^ in front descending.',
        },
        {
          name: 'limit',
          title: 'Most groups',
          type: 'number',
          default: 20,
          description: 'Number of groups that are shown.',
        },
      ],
    },
    {
      name: 'report',
      title: 'Report at the start',
      type: 'text',
      group: 'Behavior',
      perInstance: true,
      description: 'Name of the report that is open first. Default: the list of the reports.',
    },
    {
      name: 'storageKey',
      title: 'Where own reports are stored',
      type: 'text',
      group: 'Behavior',
      description:
        'Own reports are kept in the browser of the user, by default together for all use cases of the entity. Another key separates them.',
    },
  ],
  events: [],
  outputs: [],
}

export default ReportsModule
