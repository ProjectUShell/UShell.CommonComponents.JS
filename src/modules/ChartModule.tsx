import React, { useContext } from 'react'
import { IWidget } from 'ushell-modulebase'
import DataSourceChart, { DataSourceChartProps } from '../binding/DataSourceChart'
import {
  AnalysisParameters,
  analysisParameters,
  formatParameter,
  recordsOpenedEvent,
  showRecordsParameter,
  useDrillDown,
} from './analysis'
import { cx } from '../controls/controlStyles'
import { StandardModule } from './moduleDescription'
import { ModuleArea, ModuleInCardContext } from './ModuleFrame'
import { RecordModule, useRecordModule, useReloadKey } from './moduleRecords'

type ChartOptions = Pick<
  DataSourceChartProps,
  | 'type'
  | 'orientation'
  | 'groupBy'
  | 'splitBy'
  | 'sideBySide'
  | 'value'
  | 'sortBy'
  | 'limit'
  | 'maxRecords'
  | 'legend'
  | 'categoryAxis'
  | 'valueAxis'
  | 'valueLabels'
  | 'curve'
  | 'dots'
  | 'maxSlices'
  | 'referenceLines'
  | 'format'
  | 'tableToggle'
>

interface ChartModuleParameters extends AnalysisParameters, ChartOptions {
  description?: string
}

const ChartModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<ChartModuleParameters>(widget, chartModule.parameters)
  if (m.problems) return <>{m.problems}</>
  return (
    <ModuleArea>
      <RecordChart key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName} {...m} />
    </ModuleArea>
  )
}

const RecordChart: React.FC<RecordModule<ChartModuleParameters>> = (module) => {
  const { parameters: p, dataSource, manager } = module
  const inCard: boolean = useContext(ModuleInCardContext)
  const { reloadKey } = useReloadKey(dataSource.entitySchema!.name)
  const { filter, open, dialog } = useDrillDown(module)
  return (
    <>
      {/* clipped: the chart follows a new size a moment later, no scrollbars meanwhile */}
      <div className={cx('flex-1 overflow-hidden', inCard ? 'min-h-0' : 'min-h-72')}>
        <DataSourceChart
          dataSource={dataSource}
          dataSourceManager={manager}
          layout={p.layoutDescription}
          title={inCard ? undefined : p.title}
          aria-label={p.title}
          description={p.description}
          height='100%'
          className='h-full'
          type={p.type}
          orientation={p.orientation}
          groupBy={p.groupBy}
          splitBy={p.splitBy}
          sideBySide={p.sideBySide}
          value={p.value}
          sortBy={p.sortBy}
          limit={p.limit}
          maxRecords={p.maxRecords}
          legend={p.legend}
          categoryAxis={p.categoryAxis}
          valueAxis={p.valueAxis}
          valueLabels={p.valueLabels}
          curve={p.curve}
          dots={p.dots}
          maxSlices={p.maxSlices}
          referenceLines={p.referenceLines}
          format={p.format}
          tableToggle={p.tableToggle}
          filter={filter}
          reloadKey={reloadKey}
          onSelect={
            open
              ? (point) => {
                  // "Other" of a pie has no filter of its own
                  if (!point.filter) return
                  open(
                    point.filter,
                    [point.category, point.splitLabel].filter(Boolean).join(', '),
                    point.value,
                  )
                }
              : undefined
          }
        />
      </div>
      {dialog}
    </>
  )
}

export const chartModule: StandardModule = {
  widgetClass: 'chart',
  title: 'Chart',
  description:
    'Records of one entity counted or summed up as bars, lines, areas, pie or donut, for example the turnover per month. A click shows the records behind a value.',
  category: 'Analysis',
  icon: 'chart-bar',
  component: ChartModule,
  parameters: [
    ...analysisParameters,
    {
      name: 'groupBy',
      title: 'Groups',
      type: 'groups',
      required: true,
      group: 'Data',
      description:
        'Field of the categories, or a period of a date: year(OrderDate), quarter, month, day. Also a list.',
    },
    {
      name: 'value',
      title: 'Value',
      type: 'aggregates',
      default: 'count(1)',
      group: 'Data',
      description:
        'count(1) counts the records; sum(Field), avg(Field), min(Field), max(Field). Also a list.',
    },
    {
      name: 'splitBy',
      title: 'Colors',
      type: 'groups',
      group: 'Data',
      description: 'One color per value of this field.',
    },
    {
      name: 'sortBy',
      title: 'Sorting',
      type: 'text',
      group: 'Data',
      description:
        'Field or value, with ^ in front descending, for example ^sum(Amount). Default: the order of the groups.',
    },
    {
      name: 'limit',
      title: 'Most groups',
      type: 'number',
      group: 'Data',
      description: 'Default: 20, all for periods and pies.',
    },
    {
      name: 'type',
      title: 'Kind of chart',
      type: 'choice',
      default: 'bar',
      choices: [
        { value: 'bar', label: 'Bars' },
        { value: 'line', label: 'Line' },
        { value: 'area', label: 'Area' },
        { value: 'pie', label: 'Pie' },
        { value: 'donut', label: 'Donut' },
      ],
      group: 'Display',
      description: 'Lines and areas for periods, pie and donut for few parts of a whole.',
    },
    {
      name: 'orientation',
      title: 'Direction of the bars',
      type: 'choice',
      default: 'vertical',
      choices: [
        { value: 'vertical', label: 'Upright' },
        { value: 'horizontal', label: 'Lying, for long names' },
      ],
      group: 'Display',
      description: 'Only for bars.',
    },
    {
      name: 'sideBySide',
      title: 'Colors side by side',
      type: 'boolean',
      default: false,
      group: 'Display',
      description: 'Bars: the colors stand next to each other instead of on top of each other.',
    },
    formatParameter,
    {
      name: 'description',
      title: 'Description',
      type: 'text',
      group: 'Display',
      description: 'Smaller text above the chart, for example the unit.',
    },
    {
      name: 'legend',
      title: 'Legend',
      type: 'boolean',
      default: true,
      group: 'Display',
      description: 'Names of the colors when there are several.',
    },
    {
      name: 'categoryAxis',
      title: 'Axis of the groups',
      type: 'boolean',
      default: true,
      group: 'Display',
      description: 'Names below or beside the chart.',
    },
    {
      name: 'valueAxis',
      title: 'Axis of the values',
      type: 'boolean',
      default: true,
      group: 'Display',
      description: 'Not needed when the bars show their values.',
    },
    {
      name: 'valueLabels',
      title: 'Values at the bars',
      type: 'boolean',
      default: false,
      group: 'Display',
      description: 'Only for bars.',
    },
    {
      name: 'curve',
      title: 'Shape of the line',
      type: 'choice',
      default: 'linear',
      choices: [
        { value: 'linear', label: 'Straight' },
        { value: 'smooth', label: 'Smooth' },
        { value: 'step', label: 'Steps' },
      ],
      group: 'Display',
      description: 'Only for lines and areas.',
    },
    {
      name: 'dots',
      title: 'Dots',
      type: 'boolean',
      default: false,
      group: 'Display',
      description: 'Lines and areas: a dot at every value.',
    },
    {
      name: 'maxSlices',
      title: 'Most slices',
      type: 'number',
      group: 'Display',
      description: 'Pie and donut: the smallest ones become "Other".',
    },
    {
      name: 'referenceLines',
      title: 'Lines for targets',
      type: 'items',
      group: 'Display',
      description: 'Lines for a target, a limit or an average, not for pie and donut.',
      items: [
        {
          name: 'value',
          title: 'Value',
          type: 'number',
          required: true,
          description: 'Where the line is.',
        },
        {
          name: 'label',
          title: 'Text',
          type: 'text',
          required: true,
          description: 'Name of the line.',
        },
      ],
    },
    {
      name: 'tableToggle',
      title: 'Values as table',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'A button shows the values as table. Keep it: it is the accessible form.',
    },
    showRecordsParameter,
  ],
  events: [recordsOpenedEvent],
  outputs: [],
}

export default ChartModule
