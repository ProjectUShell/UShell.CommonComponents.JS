import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropRow,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/ChartExamples'

const raw: string = require('!!raw-loader!../examples/ChartExamples.tsx').default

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

const frameRows: PropRow[] = [
  {
    name: 'title / description',
    type: 'ReactNode',
    description: 'Heading; the title is also the accessible name.',
  },
  { name: 'actions', type: 'ReactNode', description: 'Content right of the title.' },
  {
    name: 'height',
    type: 'number | string',
    default: '280',
    description: "Height of the plot; '100%' fills the parent (which needs a height).",
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description: 'Placeholder without data; with data the chart stays, dimmed.',
  },
  {
    name: 'error / onRetry',
    type: 'ReactNode / () => void',
    description: 'Message instead of the chart, with "Try again".',
  },
  { name: 'emptyText', type: 'string', default: "'No data'", description: 'Text without data.' },
  { name: 'note', type: 'ReactNode', description: 'Small text below the chart, e.g. the source.' },
  {
    name: 'tableToggle / defaultShowTable',
    type: 'boolean',
    default: 'true / false',
    description: 'Button for the values as a table; start with the table.',
  },
  { name: 'aria-label', type: 'string', description: 'Accessible name when there is no title.' },
  { name: 'className', type: 'string', description: 'Class names of the figure.' },
]

const cartesianRows: PropRow[] = [
  { name: 'data', type: 'T[]', description: 'Required. One record per category.' },
  { name: 'categoryKey', type: 'string', description: 'Required. Property with the category.' },
  {
    name: 'categoryLabel',
    type: 'string',
    default: 'categoryKey',
    description: 'Header of the category in the table view.',
  },
  {
    name: 'series',
    type: '(ChartSeries | string)[]',
    description: 'Required. The value properties, see ChartSeries.',
  },
  {
    name: 'format',
    type: 'ChartFormat',
    description:
      "Format of the values: { type, currency, locale, formatOptions }; the types of DataTable columns and 'duration' (ms).",
  },
  {
    name: 'categoryFormat',
    type: 'ChartFormat',
    description: "Format of the categories, e.g. { type: 'date' }.",
  },
  { name: 'legend', type: 'boolean', default: 'from 2 series', description: 'Shows the legend.' },
  {
    name: 'legendToggle',
    type: 'boolean',
    default: 'true',
    description: 'A legend entry hides / shows its series.',
  },
  {
    name: 'categoryAxis / valueAxis / grid',
    type: 'boolean',
    default: 'true',
    description: 'Parts of the plot.',
  },
  { name: 'referenceLines', type: '{ value, label }[]', description: 'Limits, targets, averages.' },
  {
    name: 'onSelect',
    type: '(point: ChartPoint) => void',
    description: 'Click on a bar / point: category, seriesKey, value, record.',
  },
]

const lineRows: PropRow[] = [
  {
    name: 'curve',
    type: "'linear' | 'smooth' | 'step'",
    default: "'linear'",
    description: 'Shape between the points.',
  },
  { name: 'dots', type: 'boolean', default: 'false', description: 'Markers at all points.' },
  {
    name: 'connectNulls',
    type: 'boolean',
    default: 'false',
    description: 'Draws the line across missing values.',
  },
]

const seriesRows: PropRow[] = [
  { name: 'key', type: 'string', description: 'Required. Property with the value.' },
  {
    name: 'label',
    type: 'string',
    default: 'key',
    description: 'Name in legend, tooltip and table.',
  },
  {
    name: 'color',
    type: "1..8 | 'primary' | 'muted' | css color",
    default: 'its position',
    description: 'Set it when series come and go, so each keeps its color.',
  },
  {
    name: 'stack',
    type: 'string',
    description: 'Series with the same stack are stacked (bar, area).',
  },
  {
    name: 'format',
    type: 'ChartFormat',
    description: 'Own format of the series in tooltip and table.',
  },
]

const keyboard = (
  <Section title='Keyboard and accessibility'>
    <KeyboardTable
      rows={[
        ['Tab', 'Legend entries, "Show as table", the plot.'],
        ['← →', 'In the plot: previous / next category with its tooltip.'],
        ['Enter / Space', 'Legend: hide / show the series.'],
      ]}
    />
    <Prose>
      Every value is also in the table view (<InlineCode>tableToggle</InlineCode>), so nothing
      depends on color or on hovering.
    </Prose>
  </Section>
)

// ================================================================== guide

export const ChartsGuidePage = () => (
  <DocPage
    title='Charts: overview'
    status='new'
    lead='Charts for business data in the look of the shell: they take plain records, follow theme, density and dark mode, and format values like DataTable. This page has what all charts share.'
    imports={['BarChart', 'LineChart', 'AreaChart', 'PieChart', 'StatTile']}
  >
    <Section title='Which chart?'>
      <PropsTable
        title='The question decides'
        rows={[
          {
            name: 'One number',
            type: 'StatTile',
            description: 'With its change and a small trend.',
          },
          {
            name: 'Compare categories',
            type: 'BarChart',
            description: "Many or long labels: orientation='horizontal'.",
          },
          { name: 'Change over time', type: 'LineChart', description: 'Up to about four series.' },
          {
            name: 'Total and its parts over time',
            type: 'AreaChart / BarChart stacked',
            description: 'The total is easy to read, the upper parts are not.',
          },
          {
            name: 'Parts of one whole',
            type: 'PieChart',
            description: 'Few parts; otherwise a horizontal BarChart.',
          },
          {
            name: 'Exact values',
            type: 'DataTable',
            description: 'A table is no worse than a chart.',
          },
        ]}
      />
    </Section>
    <Section title='States'>
      <E
        name='ChartStates'
        title='loading, emptyText, error'
        description='A reload keeps the last chart, dimmed - no jumping layout.'
      />
    </Section>
    <Section title='Table view'>
      <E
        name='ChartTable'
        title='defaultShowTable'
        description='The button at the top right switches between chart and values.'
      />
    </Section>
    <Section title='Size'>
      <E
        name='ChartInCard'
        title="height='100%' in a Card"
        description='The chart fills its parent and follows its width.'
      />
    </Section>
    <Section title='Colors'>
      <E
        name='ChartColors'
        title='Palette'
        description='Tokens --us-chart-1 to --us-chart-8, with own values for dark mode. The order keeps neighbours apart for color blind readers.'
      />
      <E
        name='ChartPrimary'
        title="color: 'primary' and 'muted'"
        description='One series in focus, the other one as context.'
      />
      <Callout>
        Colors are never repeated: from the ninth series on they are grey, a pie folds small slices
        into "Other". Four of the light colors have little contrast to white - keep the table view
        or use <InlineCode>valueLabels</InlineCode>.
      </Callout>
    </Section>
    {keyboard}
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Say in title and description what is measured, the unit and the period.',
          'Give a series a fixed color when filters add or remove series.',
          'Keep to one unit per chart; two measures are two charts.',
        ]}
        donts={[
          'Status colors (red, green) for ordinary series.',
          'More than about four lines in one chart.',
          'A chart for two or three numbers - use StatTile.',
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable title='All charts' rows={frameRows} />
      <PropsTable title='ChartSeries' rows={seriesRows} />
    </Section>
  </DocPage>
)

// ================================================================== BarChart

export const BarChartPage = () => (
  <DocPage
    title='BarChart'
    status='new'
    lead='Compares the values of categories: columns or bars, side by side or stacked.'
    imports={['BarChart']}
  >
    <Section title='Examples'>
      <E name='BarBasic' title='Basic' description='One series: no legend, the title names it.' />
      <E
        name='BarGrouped'
        title='Several series'
        description='Click a legend entry to hide a series.'
      />
      <E name='BarStacked' title='stacked' description='All series on top of each other.' />
      <E name='BarStacks' title='Single stacks' description='Series with the same stack.' />
      <E
        name='BarHorizontal'
        title="orientation='horizontal'"
        description='For long labels and rankings; here with value labels instead of the axis.'
      />
      <E
        name='BarValueLabels'
        title='valueLabels'
        description='The value at the end of each bar.'
      />
      <E name='BarReferenceLine' title='referenceLines' description='A target.' />
      <E name='BarNegative' title='Negative values' description='Bars start at zero.' />
      <E
        name='BarSelect'
        title='onSelect'
        description='E.g. to filter a table by the clicked bar.'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        title='BarChart'
        rows={[
          {
            name: 'orientation',
            type: "'vertical' | 'horizontal'",
            default: "'vertical'",
            description: 'Columns or bars.',
          },
          { name: 'stacked', type: 'boolean', default: 'false', description: 'Stacks all series.' },
          {
            name: 'valueLabels',
            type: 'boolean',
            default: 'false',
            description: 'Values at the bars (not when stacked).',
          },
          ...cartesianRows,
        ]}
      />
      <PropsTable title='ChartSeries' rows={seriesRows} />
      <PropsTable title='Frame (all charts)' rows={frameRows} />
    </Section>
  </DocPage>
)

// ================================================================== LineChart

export const LineChartPage = () => (
  <DocPage
    title='LineChart'
    status='new'
    lead='Shows change over time or along another ordered axis.'
    imports={['LineChart']}
  >
    <Section title='Examples'>
      <E
        name='LineBasic'
        title='Basic'
        description='Dates as categories; connectNulls bridges two missing days of the API.'
      />
      <E
        name='LineGaps'
        title='Missing values'
        description='Without connectNulls the line has a gap.'
      />
      <E name='LineCurves' title='curve and dots' description='linear, smooth or step.' />
      <E
        name='LineReference'
        title='referenceLines'
        description="A limit; values as duration (format { type: 'duration' }) and a fixed series color."
      />
      <E name='LineBare' title='Without axes' description='A small line, e.g. in a tile.' />
    </Section>
    <Section title='Props'>
      <PropsTable title='LineChart' rows={[...lineRows, ...cartesianRows]} />
      <PropsTable title='ChartSeries' rows={seriesRows} />
      <PropsTable title='Frame (all charts)' rows={frameRows} />
    </Section>
  </DocPage>
)

// ================================================================== AreaChart

export const AreaChartPage = () => (
  <DocPage
    title='AreaChart'
    status='new'
    lead='Like LineChart, with the volume below the line. Stacked it shows a total and its parts over time.'
    imports={['AreaChart']}
  >
    <Section title='Examples'>
      <E name='AreaBasic' title='Basic' description='One series.' />
      <E
        name='AreaStacked'
        title='stacked'
        description='The parts of a total, with smooth curves.'
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={['Stack the most stable series at the bottom.']}
        donts={['Several areas that are not stacked - they cover each other; use LineChart.']}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        title='AreaChart'
        rows={[
          { name: 'stacked', type: 'boolean', default: 'false', description: 'Stacks all series.' },
          ...lineRows,
          ...cartesianRows,
        ]}
      />
      <PropsTable title='ChartSeries' rows={seriesRows} />
      <PropsTable title='Frame (all charts)' rows={frameRows} />
    </Section>
  </DocPage>
)

// ================================================================== PieChart

export const PieChartPage = () => (
  <DocPage
    title='PieChart'
    status='new'
    lead='The parts of one whole, as pie or donut. The legend names value and share of every slice.'
    imports={['PieChart']}
  >
    <Section title='Examples'>
      <E name='PieBasic' title='Basic' description='Largest slice first.' />
      <E name='PieDonut' title='donut' description='A ring with the total in the middle.' />
      <E
        name='PieCenter'
        title='centerLabel'
        description='Own content in the middle; null for nothing.'
      />
      <E
        name='PieOther'
        title='maxSlices and otherLabel'
        description='Nine cost types: the smallest ones are folded into one slice.'
      />
      <E
        name='PieColors'
        title='colors and sort={false}'
        description='Fixed colors per category, slices in the order of the data.'
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={['Use it for two to six parts that add up to a whole.']}
        donts={[
          'Comparing nearly equal parts - bars show the difference.',
          'Negative values: they are left out.',
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        title='PieChart'
        rows={[
          { name: 'data', type: 'T[]', description: 'Required. One record per slice.' },
          {
            name: 'categoryKey / valueKey',
            type: 'string',
            description: 'Required. Properties with category and value.',
          },
          {
            name: 'categoryLabel / valueLabel',
            type: 'string',
            default: 'the keys',
            description: 'Headers in the table view.',
          },
          { name: 'donut', type: 'boolean', default: 'false', description: 'Ring instead of pie.' },
          {
            name: 'centerLabel',
            type: 'ReactNode',
            default: 'the total',
            description: 'Middle of the ring.',
          },
          {
            name: 'maxSlices / otherLabel',
            type: 'number / string',
            default: "6 / 'Other'",
            description: 'Folds the smallest slices (at most 8 slices).',
          },
          { name: 'sort', type: 'boolean', default: 'true', description: 'Largest slice first.' },
          { name: 'colors', type: '{ [category]: ChartColor }', description: 'Fixed colors.' },
          {
            name: 'format / categoryFormat',
            type: 'ChartFormat',
            description: 'Formats of values and categories.',
          },
          {
            name: 'legend',
            type: 'boolean',
            default: 'true',
            description: 'Legend with value and share.',
          },
          {
            name: 'onSelect',
            type: '(point: ChartPoint) => void',
            description: 'Click on a slice; record is undefined for "Other".',
          },
        ]}
      />
      <PropsTable title='Frame (all charts)' rows={frameRows} />
    </Section>
  </DocPage>
)

// ================================================================== StatTile

export const StatTilePage = () => (
  <DocPage
    title='StatTile'
    status='new'
    lead='One key figure, with its change against a period and a small trend line.'
    imports={['StatTile']}
  >
    <Section title='Examples'>
      <E
        name='StatBasic'
        title='Basic'
        description='Large values are shortened, the tooltip has the full value.'
      />
      <E
        name='StatDelta'
        title='delta and upIsGood'
        description="Green and red follow the meaning: rising costs are bad; 'neutral' is not rated."
      />
      <E
        name='StatTrend'
        title='trend'
        description='The last periods, the current one highlighted.'
      />
      <E name='StatStates' title='States' description='loading, reloading, no value, error.' />
      <E
        name='StatClick'
        title='onClick, compact={false}, text'
        description='The first tile is a button.'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'label', type: 'ReactNode', description: 'Required. What is measured.' },
          {
            name: 'value',
            type: 'number | string | null',
            description: 'Required. Numbers are formatted.',
          },
          { name: 'format', type: 'ChartFormat', description: 'Format of the value.' },
          { name: 'compact', type: 'boolean', default: 'true', description: '1,284,000 as 1.3M.' },
          {
            name: 'delta / deltaLabel',
            type: 'number / ReactNode',
            description: 'Change (0.05 = 5 %) and the period it refers to.',
          },
          {
            name: 'deltaFormat',
            type: 'ChartFormat',
            default: "{ type: 'percent' }",
            description: 'Format of the change.',
          },
          {
            name: 'upIsGood',
            type: "boolean | 'neutral'",
            default: 'true',
            description: 'Rating of a rise.',
          },
          { name: 'trend', type: '(number | null)[]', description: 'Values of the last periods.' },
          { name: 'icon', type: 'ReactNode', description: 'Before the label.' },
          { name: 'loading / error', type: 'boolean / ReactNode', description: 'States.' },
          { name: 'onClick', type: '() => void', description: 'Makes the tile a button.' },
        ]}
      />
    </Section>
  </DocPage>
)
