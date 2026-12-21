import React from 'react'
import {
  Callout,
  CodeBlock,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/ReportExamples'

const raw: string = require('!!raw-loader!../examples/ReportExamples.tsx').default

const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
}> = ({ name, title, description }) => {
  const Component = ex[name] as React.FC
  return (
    <Example title={title} description={description} layout='free' code={region(raw, name)}>
      <Component />
    </Example>
  )
}

// ================================================================== DataSourceChart

export const DataSourceChartPage = () => (
  <DocPage
    title='DataSourceChart'
    status='new'
    lead='A chart of a data source in one line, like DataSourceTable for tables: it loads the records, groups and aggregates them in the browser and takes the labels from the schema. The backend needs no report service.'
    imports={['DataSourceChart']}
  >
    <Section title='Examples'>
      <E
        name='ChartCount'
        title='Count per group'
        description='Only groupBy: counts the records. Known values show their labels.'
      />
      <E
        name='ChartSum'
        title='value, sortBy and orientation'
        description='The sum per country (a lookup), largest first; one customer group has no country.'
      />
      <E
        name='ChartPeriod'
        title='Periods'
        description='groupBy month(OrderDate); also year, quarter and day. Months without records are shown as 0.'
      />
      <E name='ChartSplit' title='splitBy and sideBySide' description='One color per segment.' />
      <E name='ChartArea' title="type='area'" description='Per year, split by a yes/no field.' />
      <E
        name='ChartShare'
        title="type='donut' and 'pie'"
        description='Small slices are folded into "Other".'
      />
      <E
        name='ChartValues'
        title='Several values'
        description='A list of values of the same unit.'
      />
      <E
        name='ChartDrillDown'
        title='onSelect with filter'
        description='The point carries the filter for its records, ready for a DataSourceTable.'
      />
      <E
        name='ChartFilter'
        title='filter and limit'
        description='Only active customers, the five largest groups; a note tells how many there are.'
      />
      <E
        name='ChartMaxRecords'
        title='maxRecords and note'
        description='At most 10,000 records are loaded by default. When there are more, the chart says so - here with a limit of 40.'
      />
      <E name='ChartError' title='Errors' description='A wrong field name or a failed request.' />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Set a filter (e.g. the current year) for tables that grow.',
          'Use onSelect to show the records behind a number.',
          'Raise maxRecords only for small records; for large tables use a report service in the backend.',
        ]}
        donts={[
          'Ignoring the note "Incomplete": the numbers are too small then.',
          'Values with different units in one chart.',
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        title='DataSourceChart'
        rows={[
          {
            name: 'dataSource',
            type: 'IDataSource | null',
            description: 'Required. Any data source.',
          },
          {
            name: 'dataSourceManager / schemaRoot',
            type: 'IDataSourceManagerWidget / SchemaRoot',
            description: 'For labels of lookups and known values.',
          },
          {
            name: 'type',
            type: "'bar' | 'line' | 'area' | 'pie' | 'donut'",
            default: "'bar'",
            description: 'Kind of chart.',
          },
          {
            name: 'orientation',
            type: "'vertical' | 'horizontal'",
            default: "'vertical'",
            description: 'Bars: columns or lying bars.',
          },
          {
            name: 'groupBy',
            type: 'string | string[]',
            description: 'Required. Fields of the categories, or periods: month(OrderDate).',
          },
          { name: 'splitBy', type: 'string | string[]', description: 'One color per value.' },
          {
            name: 'sideBySide',
            type: 'boolean',
            default: 'false',
            description: 'Bars: split values next to each other instead of stacked.',
          },
          {
            name: 'value',
            type: 'string | string[]',
            default: "'count(1)'",
            description: 'count(1), count(Field), sum, avg, min, max. Pies show the first one.',
          },
          {
            name: 'sortBy',
            type: 'string',
            default: 'the group',
            description: "Field or value; '^' in front: descending.",
          },
          {
            name: 'limit',
            type: 'number',
            default: '20',
            description: 'Most groups; periods and pies show all by default.',
          },
          {
            name: 'filter',
            type: 'LogicalExpression',
            description: 'Which records are evaluated.',
          },
          {
            name: 'maxRecords',
            type: 'number',
            default: '10000',
            description: 'Most records that are loaded.',
          },
          {
            name: 'format',
            type: 'ChartFormat',
            default: 'number',
            description: 'Format of the values; names with "duration" are durations.',
          },
          {
            name: 'onSelect',
            type: '(point) => void',
            description: 'Click; the point has category, value, record (the group) and filter.',
          },
          { name: 'reloadKey', type: 'unknown', description: 'Changing it loads again.' },
          {
            name: 'legend / categoryAxis / valueAxis',
            type: 'boolean',
            default: 'true',
            description: 'Parts of the chart.',
          },
          {
            name: 'referenceLines / valueLabels / curve / dots / maxSlices / centerLabel',
            type: '',
            description: 'See the chart components.',
          },
          {
            name: 'title / description / actions / height / note / ...',
            type: '',
            description: 'Frame of all charts, see Charts: overview.',
          },
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== Reports

const backendCode = `// the FUSE-fx report service of a backend instead of the browser
const service = useMemo(() => new ReportServiceConnector('https://.../ReportService'), [])
<ReportManager1 reportRepository={myRepository} reportSerivce={service} />`

const serviceCode = `const service = new DataSourceReportService(orders, { dataSourceManager })
const { page, totalCount, loadedRecords, totalRecords } = await service.generateReport(
  { groupBy: ['month(OrderDate)'], stackBy: ['Status'], reportValues: ['sum(Total)'] },
  ['^sum(Total)'], // sorted by
  20, // limit
  0, // skip
)
// page: [{ 'month(OrderDate)': '2026-03', 'sum(Total)(Open)': 1200, 'sum(Total)(Paid)': 5400 }, ...]`

export const ReportsPage = () => (
  <DocPage
    title='ReportManager'
    status='new'
    lead='Users build their own reports: choose groups, values, chart and filter, look at the result as chart or table and save it in folders.'
    imports={['ReportManager1', 'DataSourceReportService', 'LocalStorageReportRepository']}
  >
    <Section title='Examples'>
      <E
        name='ReportsLocal'
        title='Reports of a data source'
        description='Evaluated in the browser, stored in the browser. Open a report, change it with "Edit"; the star makes it a favorite.'
      />
      <E
        name='ReportsInitial'
        title='initialReport and maxRecords'
        description='Starts with a new report and its editor. Only 50 records are loaded here, the result says so.'
      />
    </Section>
    <Section title='Where the numbers come from'>
      <PropsTable
        title='Report services (IReportService)'
        rows={[
          {
            name: 'DataSourceReportService',
            type: 'in the browser',
            description:
              'Any IDataSource, at most maxRecords (10,000). Groups by periods and shows labels of lookups.',
          },
          {
            name: 'ReportServiceConnector',
            type: 'in the backend',
            description: 'A FUSE-fx report service, for large tables. No periods, no labels.',
          },
        ]}
      />
      <CodeBlock code={backendCode} />
      <Prose>Without user interface, the service returns the plain rows:</Prose>
      <CodeBlock code={serviceCode} />
    </Section>
    <Section title='Where reports are stored'>
      <Prose>
        <InlineCode>LocalStorageReportRepository</InlineCode> stores them in the browser; give each
        entity its own key. To share reports between users, implement{' '}
        <InlineCode>IReportRepository</InlineCode> (getReports, addOrUpdateReport, deleteReport,
        canSaveReport) over your backend. Folders come from the field "Folder" of the reports;
        favorites always stay in the browser of the user.
      </Prose>
      <Callout>
        A report is a plain JSON object (<InlineCode>ReportDefinition</InlineCode>). Reports stored
        by older versions still work.
      </Callout>
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Create the service with useMemo: a new one loads all records again.',
          'Ship a few example reports - users change rather than start empty.',
        ]}
        donts={['Numbers for official statements from an incomplete result.']}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        title='ReportManager1'
        rows={[
          {
            name: 'reportRepository',
            type: 'IReportRepository',
            description: 'Required. Loads and stores the reports.',
          },
          {
            name: 'reportSerivce',
            type: 'IReportService',
            description: 'Required. Evaluates them (the name is kept for compatibility).',
          },
          {
            name: 'initialReport',
            type: 'ReportDefinition',
            description: 'Opened at the start; with editor when it is not stored yet.',
          },
          {
            name: 'dark',
            type: 'boolean',
            deprecated: true,
            description: 'Without effect, the theme decides.',
          },
        ]}
      />
      <PropsTable
        title='ReportDefinition'
        rows={[
          { name: 'name / folder', type: 'string', description: 'Sub folders with "/".' },
          {
            name: 'type',
            type: "'Table' | 'Bar' | 'Line' | 'Area' | 'Pie' | 'Donut'",
            default: "'Bar'",
            description: 'How the result is shown.',
          },
          { name: 'groupBy / stackBy', type: 'string[]', description: 'Fields or periods.' },
          {
            name: 'reportValues',
            type: 'string[]',
            default: 'count(1)',
            description: 'E.g. sum(Total).',
          },
          {
            name: 'sortedBy',
            type: 'string',
            description: "Field or value, '^' in front: descending.",
          },
          {
            name: 'limit',
            type: 'number',
            default: '20',
            description: 'Most groups in the chart.',
          },
          {
            name: 'horizontal',
            type: 'boolean',
            default: 'false',
            description:
              'Bars: true are upright columns (the categories lie on the horizontal axis).',
          },
          {
            name: 'sideBySide',
            type: 'boolean',
            description: 'Bars: split values next to each other.',
          },
          {
            name: 'filter',
            type: 'LogicalExpression',
            description: 'Which records are evaluated.',
          },
          {
            name: 'prefixToRemove',
            type: 'string',
            description: 'Text that is removed from group names.',
          },
          {
            name: 'stacked / multiAxis',
            type: 'boolean',
            deprecated: true,
            description: 'Without effect.',
          },
        ]}
      />
      <PropsTable
        title='DataSourceReportService options'
        rows={[
          {
            name: 'dataSourceManager / schemaRoot',
            type: 'IDataSourceManagerWidget / SchemaRoot',
            description: 'Labels of lookups and known values, lookups in the filter.',
          },
          {
            name: 'maxRecords',
            type: 'number',
            default: '10000',
            description: 'Most records loaded.',
          },
          {
            name: 'filter',
            type: 'LogicalExpression',
            description: 'Fixed filter, not visible to the user.',
          },
          {
            name: 'cacheTime',
            type: 'number',
            default: '30000',
            description: 'How long loaded records are reused, in ms; reload() drops them.',
          },
        ]}
      />
    </Section>
  </DocPage>
)
