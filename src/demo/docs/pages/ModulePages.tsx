import React from 'react'
import { findStandardModule, standardModules, StandardModule } from '../../..'
import {
  Callout,
  CodeBlock,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  PropsTable,
  Prose,
  Section,
} from '../docsKit'
import ModuleDemo from '../examples/ModuleDemo'
import * as ex from '../examples/ModuleExamples'

const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
  height?: number
}> = ({ name, title, description, height }) => (
  <Example
    title={title}
    description={description}
    layout='free'
    code={JSON.stringify(ex[name], null, 2)}
  >
    <ModuleDemo {...ex[name]} height={height} />
  </Example>
)

type Rows = React.ComponentProps<typeof PropsTable>['rows']

const typeText = (p: StandardModule['parameters'][number]): string =>
  p.choices
    ? (p.type == 'choices' ? 'list of ' : '') +
      p.choices.map((c) => JSON.stringify(c.value)).join(' | ')
    : p.type

/** the tables come from the description of the module, they cannot differ from what it does */
const Reference: React.FC<{ module: StandardModule }> = ({ module }) => {
  const parameters = (group?: string): Rows =>
    module.parameters
      .filter((p) => p.group == group)
      .map((p) => ({
        name: p.name,
        type: typeText(p),
        default: p.required
          ? 'required'
          : p.default === undefined
            ? undefined
            : JSON.stringify(p.default),
        description: [
          p.description,
          p.aliases && `Also: ${p.aliases.join(', ')}.`,
          p.items &&
            `Fields: ${p.items.map((x) => `${x.name} (${x.required ? 'required, ' : ''}${x.description})`).join('; ')}`,
        ]
          .filter(Boolean)
          .join(' '),
      }))
  return (
    <>
      <Section title='Parameters'>
        <Prose>
          <p>
            Fields of <InlineCode>unitOfWorkDefaults</InlineCode>. A command can set each of them as
            well (<InlineCode>initUnitOfWork</InlineCode>).
          </p>
        </Prose>
        {['Data', 'Display', 'Behavior'].map((group) => {
          const rows: Rows = parameters(group)
          return rows.length > 0 && <PropsTable key={group} title={group} rows={rows} />
        })}
      </Section>
      {module.events.length > 0 && (
        <Section title='Events'>
          <Prose>
            <p>
              Keys below <InlineCode>events</InlineCode>; the value is the key of a command. The
              command reads the values with <InlineCode>commandArgs://name</InlineCode>.
            </p>
          </Prose>
          {module.events.map((e) => (
            <div key={e.name} className='flex flex-col gap-2'>
              <Prose>
                <p>
                  <strong>{e.name}</strong>: {e.description}
                </p>
              </Prose>
              <PropsTable
                rows={e.args.map((a) => ({
                  name: a.name,
                  type: 'commandArgs',
                  description: a.description,
                }))}
              />
            </div>
          ))}
        </Section>
      )}
      {module.outputs.length > 0 && (
        <Section title='Values for commands'>
          <Prose>
            <p>
              The module writes these values to its unit of work; commands of the use case read them
              with <InlineCode>unitOfWork://name</InlineCode>.
            </p>
          </Prose>
          <PropsTable
            rows={module.outputs.map((o) => ({
              name: o.name,
              type: 'unitOfWork',
              description: o.description,
            }))}
          />
        </Section>
      )}
    </>
  )
}

export const ModulesOverviewPage = () => (
  <DocPage
    title='Standard modules'
    lead='Whole use cases that a module description uses by name, without own code: lists, forms, boards, calendars, charts and more.'
    imports={['standardModules', 'findStandardModule', 'checkParameters']}
  >
    <Section title='Overview'>
      <PropsTable
        rows={standardModules.map((m) => ({
          name: m.widgetClass,
          type: m.category,
          description: m.description,
        }))}
      />
      <Prose>
        <p>
          A use case names the module in <InlineCode>widgetClass</InlineCode> and sets its
          parameters in <InlineCode>unitOfWorkDefaults</InlineCode>. Upper and lower case do not
          matter in the name.
        </p>
      </Prose>
      <CodeBlock
        code={`{
"usecaseKey": "crm.customers",
"title": "Customers",
"widgetClass": "table",
"unitOfWorkDefaults": { "entityName": "Customer" }
}`}
      />
    </Section>

    <Section title='Connecting use cases'>
      <Prose>
        <p>
          A module does not know what comes next. The use case says which command follows an event,
          the command says which use case starts and which values it gets.
        </p>
      </Prose>
      <E
        name='doubleClickOpensTab'
        title='A double click opens a tab'
        description='The table fires recordOpened, the command passes the key to a form. A second double click on the same record shows the open tab.'
        height={420}
      />
      <E
        name='commandForSelection'
        title='A command for the selected record'
        description='Select a customer, then use the button above the table. The command reads the key from the unit of work of the table.'
        height={420}
      />
      <Callout title='Events of several entities'>
        <Prose>
          <p>
            Where records of several entities occur (guifad, links of lookup values), an event can
            name a command per entity:{' '}
            <InlineCode>{`"recordOpened": { "Customer": "crm.open-customer", "Order": "crm.open-order" }`}</InlineCode>
            . A plain command key applies to the entity of the module only.
          </p>
        </Prose>
      </Callout>
    </Section>

    <Section title='Open tabs'>
      <Prose>
        <ul>
          <li>
            The same start values show the open tab again instead of a second one. With{' '}
            <InlineCode>singletonActionkey</InlineCode> of the use case you decide yourself what is
            the same, for example <InlineCode>{'{entityName}/{recordKey}'}</InlineCode>.
          </li>
          <li>Pass the key of a record, not the record: the form then loads the current values.</li>
          <li>
            Search text, page, filters and unsaved input stay when the user switches between tabs (
            <InlineCode>viewState</InlineCode> in the unit of work).
          </li>
          <li>
            After saving or deleting, all open modules of the entity load again. Own modules take
            part with <InlineCode>announceRecordsChanged(entityName)</InlineCode> and{' '}
            <InlineCode>useRecordsChanged(entityName, reload)</InlineCode>.
          </li>
        </ul>
      </Prose>
    </Section>

    <Section title='Mistakes in the description'>
      <E
        name='missingParameter'
        title='Missing and wrong parameters'
        description='The module says what has to be changed. checkParameters(module.parameters, unitOfWork) gives the same list.'
        height={200}
      />
    </Section>

    <Section title='When to use'>
      <Guidelines
        dos={[
          'Start with a standard module and write an own one when it is not enough.',
          'Keep labels, columns and sections in the layout description.',
          'Connect use cases with commands.',
        ]}
        donts={[
          'Pass whole records from one use case to another.',
          'Write an own module only to open a form after a double click.',
        ]}
      />
    </Section>
  </DocPage>
)

export const TableModulePage = () => (
  <DocPage
    title='Table'
    lead='Records of one entity with search, filters, sorting and paging; a double click opens the record in a dialog or with a command.'
    imports={['TableModule']}
  >
    <Section title='Data'>
      <E
        name='tableBasic'
        title='Basic'
        description='Only the entity. A double click opens a dialog.'
      />
      <E
        name='tableFixedValues'
        title='Fixed values'
        description='Only records with these values; a new record gets them.'
      />
      <E
        name='tableFilter'
        title='Fixed filter'
        description='An expression: the city starts with "M".'
      />
      <E
        name='tableDefaultValues'
        title='Values of new records'
        description='"New Customer" starts with Rome; the user can change it.'
      />
    </Section>
    <Section title='Display'>
      <E
        name='tableLayout'
        title='Layout'
        description='Labels, columns and sections of the dialog.'
      />
      <E name='tableTitle' title='Heading' />
      <E name='tableFields' title='Columns' description='These fields in this order.' />
      <E name='tableHiddenFields' title='Hidden columns' />
      <E name='tableSorting' title='Sorting at the start' />
      <E name='tablePaging' title='Page sizes' />
      <E name='tableDensityCompact' title='Compact rows' />
      <E name='tableDensityNormal' title='Normal rows' />
      <E name='tableDensityComfortable' title='Comfortable rows' />
    </Section>
    <Section title='Selection'>
      <E
        name='tableSelectSingle'
        title='One row'
        description='The line below shows the event selectionChanged.'
      />
      <E name='tableSelectMultiple' title='Several rows' />
      <E
        name='tableMassEdit'
        title='Edit several records'
        description='Select rows, then use "Edit selected".'
      />
    </Section>
    <Section title='Search and filters'>
      <E name='tableNoSearch' title='Without search field' />
      <E name='tableAdvancedFilter' title='Filter builder' />
      <E name='tableSavedFilters' title='Saved filters' />
    </Section>
    <Section title='What the user may do'>
      <E
        name='tableNoDialog'
        title='Without dialog'
        description='No command and no dialog: records can be deleted, not opened.'
      />
      <E name='tableNoNew' title='No new records' />
      <E name='tableNoDelete' title='No deleting' />
      <E name='tableReadOnly' title='Read only' />
    </Section>
    <Reference module={findStandardModule('table')!} />
  </DocPage>
)

export const FormModulePage = () => (
  <DocPage
    title='Form'
    lead='One record of an entity: a new one, or the one whose key is passed, with saving, checks and links to chosen records.'
    imports={['FormModule']}
  >
    <Section title='Record'>
      <E name='formBasic' title='Record by its key' />
      <E
        name='formNew'
        title='New record'
        description='Without a key. After "Create" the form goes on with the created record.'
      />
      <E
        name='formNoRecord'
        title='No record selected'
        description='Without a key and with allowNew off.'
        height={220}
      />
      <E name='formNotFound' title='Record not found' height={220} />
    </Section>
    <Section title='Sections'>
      <E name='formCards' title='Cards' />
      <E name='formTabs' title='Tabs' />
      <E name='formAccordion' title='Accordion' />
      <E name='formPlain' title='Plain' />
    </Section>
    <Section title='Fields and buttons'>
      <E name='formTitle' title='Heading' />
      <E name='formOneColumn' title='One column' />
      <E name='formTwoColumns' title='Two columns' />
      <E name='formThreeColumns' title='Three columns' />
      <E name='formLabelsLeft' title='Labels on the left' />
      <E name='formToolbarBottom' title='Buttons below the form' />
    </Section>
    <Section title='What the user may do'>
      <E name='formDelete' title='Delete the record' />
      <E name='formReadOnly' title='Read only' />
      <Prose>
        <p>
          <InlineCode>closeAfterSave</InlineCode> closes the tab or the dialog after saving. The use
          case has "Cancel" when it can be closed: see the tabs in the overview of the standard
          modules.
        </p>
      </Prose>
    </Section>
    <Section title='Event examples'>
      <E
        name='formEvents'
        title='After saving'
        description='Change the name and save: the line below shows the event.'
      />
      <E
        name='formLinks'
        title='Links of chosen records'
        description='The country has a link because a command is set for the entity Country.'
      />
    </Section>
    <Reference module={findStandardModule('form')!} />
  </DocPage>
)

export const GuifadModulePage = () => (
  <DocPage
    title='Guifad'
    lead='The generic interface over an entity and everything that belongs to it, as use case of a module description.'
    imports={['GuifadStandardModule']}
  >
    <Section title='Examples'>
      <E name='guifadBasic' title='Basic' height={520} />
      <E
        name='guifadOpensTab'
        title='A double click opens a tab'
        description='Customers open as form, orders as guifad of their own. All other entities open inside.'
        height={520}
      />
      <E name='guifadRecordKey' title='Start with a record' height={520} />
      <E name='guifadLayout' title='Layout' height={520} />
      <E name='guifadPageSizes' title='Page sizes' height={520} />
      <E name='guifadLabelsLeft' title='Labels on the left' height={520} />
    </Section>
    <Reference module={findStandardModule('guifad')!} />
  </DocPage>
)

export const ListDetailModulePage = () => (
  <DocPage
    title='List with detail'
    lead='A list and next to it the selected record, with its form and everything that belongs to it as tabs.'
    imports={['ListDetailModule']}
  >
    <Section title='Details'>
      <E
        name='listDetailBasic'
        title='Basic'
        description='Only the entity: the detail is the form of the record.'
        height={440}
      />
      <E
        name='listDetailTabs'
        title='Form and orders'
        description='Every detail is a standard module. keyField is the field with the key of the customer.'
        height={440}
      />
      <E
        name='listDetailOrders'
        title='Only what belongs to it'
        description='One detail has no tabs.'
        height={440}
      />
    </Section>
    <Section title='Display'>
      <E name='listDetailBelow' title='Detail below the list' height={440} />
      <E
        name='listDetailSize'
        title='Size of the list'
        description='In percent at the start; the line can be moved.'
        height={440}
      />
      <E
        name='listDetailLayout'
        title='Layout'
        description='One layout for the list and the details.'
        height={440}
      />
    </Section>
    <Section title='What the user may do'>
      <E
        name='listDetailFixedValues'
        title='Fixed values'
        description='Only customers of one country; new ones get it.'
        height={440}
      />
      <E name='listDetailNoSearch' title='Without search and new records' height={440} />
      <E name='listDetailReadOnly' title='Read only' height={440} />
    </Section>
    <Section title='Event examples'>
      <E
        name='listDetailOpensTab'
        title='A double click opens a tab'
        description='A click selects, a double click opens the form in a tab of its own.'
        height={440}
      />
    </Section>
    <Reference module={findStandardModule('list-detail')!} />
  </DocPage>
)

export const KanbanModulePage = () => (
  <DocPage
    title='Board'
    lead='Records as cards in columns; moving a card saves the new value at once.'
    imports={['KanbanModule']}
  >
    <Section title='Columns'>
      <E
        name='kanbanBasic'
        title='Known values'
        description='The columns come from the schema.'
        height={400}
      />
      <E
        name='kanbanLookup'
        title='Records of a lookup'
        description='One column per country.'
        height={400}
      />
      <E
        name='kanbanColumns'
        title='Own columns'
        description='Selection, order, color and limit.'
        height={400}
      />
      <E
        name='kanbanLimits'
        title='Limit'
        description='A column with too many cards is marked.'
        height={400}
      />
      <E
        name='kanbanBlock'
        title='Limit that blocks'
        description='A full column takes no more cards.'
        height={400}
      />
    </Section>
    <Section title='Cards'>
      <E name='kanbanTitleField' title='Heading of the cards' height={400} />
      <E name='kanbanCardFields' title='More fields' height={400} />
      <E name='kanbanTitle' title='Heading above the board' height={400} />
    </Section>
    <Section title='Which records'>
      <E name='kanbanFixedValues' title='Fixed values' height={400} />
      <E name='kanbanFilter' title='Fixed filter' height={400} />
    </Section>
    <Section title='What the user may do'>
      <E name='kanbanNoSearch' title='Without search and new records' height={400} />
      <E
        name='kanbanNoMenu'
        title='Without menu to move'
        description='Dragging still works.'
        height={400}
      />
      <E name='kanbanReadOnly' title='Read only' height={400} />
    </Section>
    <Section title='Event examples'>
      <E
        name='kanbanEvents'
        title='Commands'
        description='Click on a card or move it: the line below shows the event.'
        height={400}
      />
    </Section>
    <Reference module={findStandardModule('kanban')!} />
  </DocPage>
)

export const CalendarModulePage = () => (
  <DocPage
    title='Calendar'
    lead='Records with a date as month, week, day or agenda; entries can be moved and created.'
    imports={['CalendarModule']}
  >
    <Section title='Data'>
      <E
        name='calendarBasic'
        title='One date'
        description='Only the start: every record is on one day.'
        height={520}
      />
      <E name='calendarEnd' title='Start and end' height={520} />
      <E
        name='calendarCategories'
        title='Colors'
        description='By a field with known values.'
        height={520}
      />
      <E
        name='calendarTexts'
        title='Text of the entries'
        description='The employee as text, more fields in the tooltip.'
        height={520}
      />
      <E
        name='calendarFixedValues'
        title='Fixed values'
        description='Only one employee, with values for new records.'
        height={520}
      />
      <E name='calendarAllDay' title='Whole days' description='Times are ignored.' height={520} />
    </Section>
    <Section title='Views'>
      <E name='calendarWeek' title='Week' description='With visible hours.' height={520} />
      <E
        name='calendarWorkingHours'
        title='Working hours'
        description='Steps of 30 minutes.'
        height={520}
      />
      <E
        name='calendarDay'
        title='Day'
        description='The user can choose between day and week.'
        height={520}
      />
      <E name='calendarAgenda' title='Only the agenda' height={520} />
      <E name='calendarWeekdays' title='Without weekends' height={520} />
      <E
        name='calendarWeekStart'
        title='Week starts on Sunday'
        description='And without the numbers of the weeks.'
        height={520}
      />
      <E name='calendarNoLegend' title='Without legend' height={520} />
    </Section>
    <Section title='What the user may do'>
      <E name='calendarReadOnly' title='Read only' height={520} />
    </Section>
    <Section title='Event examples'>
      <E
        name='calendarEvents'
        title='Commands'
        description='Click on an entry or a free day, or move an entry.'
        height={520}
      />
    </Section>
    <Reference module={findStandardModule('calendar')!} />
  </DocPage>
)

export const TimelineModulePage = () => (
  <DocPage
    title='Timeline'
    lead='Records as bars in rows, for example absences per employee.'
    imports={['TimelineModule']}
  >
    <Section title='Rows'>
      <E name='timelineBasic' title='Records of a lookup' height={360} />
      <E name='timelineGroups' title='Groups' height={360} />
      <E name='timelineDescription' title='Second line' height={360} />
      <E name='timelineRowHeader' title='Heading and width' height={360} />
      <E name='timelineKnownValues' title='Known values as rows' height={360} />
      <E name='timelineUsedRows' title='Only rows with entries' height={360} />
    </Section>
    <Section title='Entries'>
      <E name='timelineCategories' title='Colors' height={360} />
      <E name='timelineConflicts' title='Mark overlaps' height={360} />
    </Section>
    <Section title='Zoom'>
      <E name='timelineZoomWeek' title='Week' height={360} />
      <E name='timelineZoomQuarter' title='Quarter' height={360} />
      <E name='timelineZoomYear' title='Year' height={360} />
      <E name='timelineOneZoom' title='Only one zoom' height={360} />
    </Section>
    <Section title='What the user may do'>
      <E name='timelineSameRow' title='Entries stay in their row' height={360} />
      <E name='timelineReadOnly' title='Read only' height={360} />
    </Section>
    <Section title='Event examples'>
      <E
        name='timelineEvents'
        title='Commands'
        description='Click on an entry or a free time, or move an entry.'
        height={360}
      />
    </Section>
    <Reference module={findStandardModule('timeline')!} />
  </DocPage>
)

export const ChartModulePage = () => (
  <DocPage
    title='Chart'
    lead='Records counted or summed up as bars, lines, areas, pie or donut. A click shows the records.'
    imports={['ChartModule']}
  >
    <Section title='Bars'>
      <E
        name='chartBasic'
        title='Number of records'
        description='Per known value, with its text.'
      />
      <E
        name='chartHorizontal'
        title='Sum, lying bars'
        description='Sorted by the sum, the values stand at the bars.'
      />
      <E
        name='chartLimit'
        title='The largest groups'
        description='A note tells how many there are.'
      />
      <E name='chartSplit' title='Colors by a second field' />
      <E name='chartSideBySide' title='Colors side by side' />
      <E name='chartValues' title='Several values' />
    </Section>
    <Section title='Lines and areas'>
      <E name='chartLine' title='Per month' description='Months without records count as 0.' />
      <E name='chartQuarter' title='Per quarter' description='Also year and day.' />
      <E name='chartSmooth' title='Smooth with dots' />
      <E name='chartStep' title='Steps' />
      <E name='chartReference' title='Line for a target' />
      <E name='chartArea' title='Area' />
    </Section>
    <Section title='Parts of a whole'>
      <E name='chartPie' title='Pie' description='The smallest slices become "Other".' />
      <E name='chartDonut' title='Donut' description='With the total in the middle.' />
    </Section>
    <Section title='Display'>
      <E name='chartTexts' title='Heading and description' />
      <E name='chartPlain' title='Without value axis and table button' />
      <E name='chartNoLegend' title='Without legend' />
    </Section>
    <Section title='Which records'>
      <E name='chartFixedValues' title='Fixed values' />
      <E name='chartFilter' title='Filter' />
    </Section>
    <Section title='What the user may do'>
      <E name='chartNoRecords' title='Without the records' description='A click does nothing.' />
    </Section>
    <Section title='Event examples'>
      <E name='chartEvents' title='Records in a new tab' description='Click on a bar.' />
    </Section>
    <Reference module={findStandardModule('chart')!} />
  </DocPage>
)

export const FigureModulePage = () => (
  <DocPage
    title='Key figure'
    lead='One number with its change and trend, mostly as card of a dashboard.'
    imports={['FigureModule']}
  >
    <Section title='All records'>
      <E
        name='figureBasic'
        title='Number of records'
        description='The server counts them.'
        height={180}
      />
      <E name='figureSum' title='Sum' height={180} />
      <E name='figureIcon' title='Icon' height={180} />
    </Section>
    <Section title='One period'>
      <E
        name='figurePeriod'
        title='Last month'
        description='Compared with the month before.'
        height={200}
      />
      <E name='figureQuarter' title='Last quarter' height={200} />
      <E
        name='figureCurrent'
        title='Current month'
        description='Not complete, so without comparison.'
        height={180}
      />
      <E name='figureNoTrend' title='Without trend' height={200} />
    </Section>
    <Section title='Display'>
      <E name='figureDown' title='Less is better' height={200} />
      <E name='figureNeutral' title='Without rating' height={200} />
      <E name='figureExact' title='The whole number' height={200} />
    </Section>
    <Section title='What the user may do'>
      <E
        name='figureNoRecords'
        title='Without the records'
        description='A click does nothing.'
        height={180}
      />
    </Section>
    <Section title='Event examples'>
      <E name='figureEvents' title='Records in a new tab' description='Click on the figure.' />
    </Section>
    <Reference module={findStandardModule('figure')!} />
  </DocPage>
)

export const DashboardModulePage = () => (
  <DocPage
    title='Dashboard'
    lead='Standard modules as cards that the user arranges.'
    imports={['DashboardModule']}
  >
    <Section title='Cards'>
      <E
        name='dashboardBasic'
        title='Figures, chart and list'
        description='"Customize" moves, resizes, removes and adds cards.'
        height={720}
      />
      <E
        name='dashboardFrame'
        title='Frame, description, icon, smallest size'
        description='The table has no frame.'
        height={480}
      />
      <E
        name='dashboardHidden'
        title='Hidden and fixed cards'
        description='"Customers" can be added, "Turnover" cannot be removed.'
        height={720}
      />
    </Section>
    <Section title='Which records'>
      <E
        name='dashboardFixedValues'
        title='Values for all cards'
        description='They only go to cards whose entity has such a field.'
        height={720}
      />
    </Section>
    <Section title='Display'>
      <E name='dashboardTexts' title='Heading' height={720} />
      <E name='dashboardDense' title='Lower rows, less space' height={560} />
    </Section>
    <Section title='What the user may do'>
      <E name='dashboardFixed' title='Fixed arrangement' height={720} />
      <E
        name='dashboardRefresh'
        title='Loads again by itself'
        description='Every 5 minutes.'
        height={720}
      />
    </Section>
    <Section title='Event examples'>
      <E
        name='dashboardEvents'
        title='Command of a card'
        description='Click on a month.'
        height={720}
      />
    </Section>
    <Reference module={findStandardModule('dashboard')!} />
  </DocPage>
)

export const ReportsModulePage = () => (
  <DocPage
    title='Reports'
    lead='Users build reports over an entity themselves.'
    imports={['ReportsModule']}
  >
    <Section title='Reports'>
      <E
        name='reportsBasic'
        title='Own reports'
        description='Kept in the browser of the user.'
        height={560}
      />
      <E
        name='reportsGiven'
        title='Given reports'
        description='Users can save a changed one under another name.'
        height={560}
      />
      <E name='reportsStart' title='Open a report at the start' height={560} />
    </Section>
    <Section title='Which records'>
      <E name='reportsFixedValues' title='Fixed values and heading' height={560} />
    </Section>
    <Section title='Storage'>
      <E
        name='reportsStorage'
        title='An own list'
        description='Another key separates the reports from the other examples.'
        height={560}
      />
    </Section>
    <Reference module={findStandardModule('reports')!} />
  </DocPage>
)

const serviceCode = `"services": [
  {
    "serviceName": "crm.files",
    "providerClass": "proxy",
    "providerArguments": { "url": "api/v1/files", "tokenSourceUid": "..." }
  }
]`

const FileServiceSection = () => (
  <Section title='The service with the files'>
    <Prose>
      <p>
        <InlineCode>fileService</InlineCode> is the name of an entry in{' '}
        <InlineCode>services</InlineCode> of the module description. The url belongs to a UJMW
        endpoint for <InlineCode>IAfsRepository</InlineCode>; a relative one starts at the folder of
        the module.json. With <InlineCode>tokenSourceUid</InlineCode> the token of this logon is
        sent with every call.
      </p>
    </Prose>
    <CodeBlock code={serviceCode} />
    <Callout tone='warning' title='The server decides'>
      Folder, allowed files and the largest size are only convenience in the browser. The service
      has to check them and the rights of the user itself.
    </Callout>
  </Section>
)

export const WizardModulePage = () => (
  <DocPage
    title='Assistant'
    lead='Creates or edits a record step by step.'
    imports={['WizardModule']}
  >
    <Section title='Steps'>
      <E
        name='wizardBasic'
        title='Create a record'
        description='The step "Work permit" only appears for Brazil, the bank account can be skipped.'
        height={520}
      />
      <E
        name='wizardSections'
        title='Without steps'
        description='The sections of the layout become the steps, a summary follows.'
        height={520}
      />
      <E name='wizardStepTexts' title='Icons and descriptions' height={520} />
    </Section>
    <Section title='Which record'>
      <E name='wizardDefaults' title='Start values' height={520} />
      <E
        name='wizardEdit'
        title='Edit a record, free order'
        description='With recordKey. Every step can be chosen directly.'
        height={520}
      />
    </Section>
    <Section title='Display'>
      <E name='wizardVertical' title='Steps on the left' height={480} />
      <E name='wizardColumns1' title='One column' height={520} />
      <E name='wizardColumns2' title='Two columns' height={480} />
      <E name='wizardColumns3' title='Three columns' height={480} />
      <E name='wizardLabelsLeft' title='Labels on the left' height={480} />
      <E name='wizardTexts' title='Heading and texts' height={560} />
    </Section>
    <Section title='Event examples'>
      <E
        name='wizardCommands'
        title='Start with "New", then open the record'
        description='"New" in the table starts the assistant. It closes after saving, and the command opens the new employee.'
        height={520}
      />
    </Section>
    <Guidelines
      dos={[
        'Use it for records that are created rarely or have many fields.',
        'Put values that decide about later steps into an early step.',
      ]}
      donts={['No assistant for five fields, a form is faster.']}
    />
    <Reference module={findStandardModule('wizard')!} />
  </DocPage>
)

export const ImportModulePage = () => (
  <DocPage
    title='Import'
    lead='Reads records from CSV and Excel files or copied cells.'
    imports={['ImportModule']}
  >
    <Section title='Import'>
      <E
        name='importBasic'
        title='New records'
        description='Use the sample rows or an own file. Copied cells can be pasted with Ctrl+V.'
        height={620}
      />
      <E
        name='importColumns'
        title='Other headings'
        description='The file says "Mitarbeiter", the field is LastName.'
        height={620}
      />
      <E name='importLayout' title='Labels of the layout' height={620} />
    </Section>
    <Section title='Existing records'>
      <E
        name='importUpdate'
        title='Change existing records'
        description='Miller exists already.'
        height={620}
      />
      <E name='importKeys' title='Known by name and e-mail' height={620} />
    </Section>
    <Section title='Which fields'>
      <E name='importFixed' title='Fixed values and heading' height={620} />
      <E name='importFields' title='Only some fields' height={620} />
      <E name='importHidden' title='Hidden fields' height={620} />
    </Section>
    <Section title='Behavior'>
      <E
        name='importWarn'
        title='Hint for large files'
        description='Here above 2 rows.'
        height={620}
      />
      <E name='importEvents' title='Event after the import' height={620} />
    </Section>
    <Reference module={findStandardModule('import')!} />
  </DocPage>
)

export const DocumentsModulePage = () => (
  <DocPage
    title='Documents'
    lead='The files that belong to a record.'
    imports={['DocumentsModule']}
  >
    <Section title='Whose documents'>
      <E name='documentsBasic' title='Of one record' height={520} />
      <E
        name='documentsDetail'
        title='Of the selected record'
        description='As a detail of list-detail; keyField passes on the person.'
        height={520}
      />
      <E
        name='documentsCategory'
        title='Only one category'
        description='New documents get it as well.'
        height={480}
      />
      <E
        name='documentsAll'
        title='Of all records'
        description='Nothing can be added, because the person is missing.'
        height={420}
      />
      <E name='documentsFilter' title='Fixed filter' height={480} />
    </Section>
    <FileServiceSection />
    <Section title='Display'>
      <E name='documentsTiles' title='Tiles' height={560} />
      <E name='documentsPanel' title='Preview next to the list' height={520} />
      <E
        name='documentsNoPreview'
        title='Without preview'
        description='A click downloads the file.'
        height={480}
      />
      <E name='documentsPlain' title='Without search and switch' height={480} />
    </Section>
    <Section title='What the user may do'>
      <E name='documentsRules' title='Allowed files, size and number' height={520} />
      <E name='documentsRename' title='Same name again: gets a number' height={480} />
      <E name='documentsAllow' title='Same name again: is stored as well' height={480} />
      <E name='documentsPaste' title='Paste with Ctrl+V' height={480} />
      <E name='documentsReadOnly' title='Read only' height={420} />
    </Section>
    <Section title='Fields of the entity'>
      <E
        name='documentsFieldNames'
        title='Named fields'
        description='Only necessary when the names differ from the usual ones.'
        height={480}
      />
    </Section>
    <Reference module={findStandardModule('documents')!} />
  </DocPage>
)

export const FilesModulePage = () => (
  <DocPage
    title='File explorer'
    lead='Folders and files of a service, without a database.'
    imports={['FilesModule']}
  >
    <Section title='Which folder'>
      <E name='filesBasic' title='Below a folder' height={480} />
      <E name='filesRoot' title='Everything of the service' height={480} />
      <E name='filesFolder' title='Start in a folder' height={480} />
    </Section>
    <FileServiceSection />
    <Section title='Display'>
      <E name='filesTiles' title='Tiles and heading' height={480} />
      <E name='filesPanel' title='Preview next to the files' height={480} />
      <E
        name='filesNoPreview'
        title='Without preview'
        description='A double click downloads the file.'
        height={480}
      />
      <E name='filesPlain' title='Without search and switch' height={440} />
    </Section>
    <Section title='What the user may do'>
      <E name='filesRules' title='Allowed files and size' height={480} />
      <E name='filesReadOnly' title='Read only' height={440} />
    </Section>
    <Reference module={findStandardModule('files')!} />
  </DocPage>
)

export const TextModulePage = () => (
  <DocPage
    title='Text'
    lead='Instructions, notes and news, written in Markdown.'
    imports={['TextModule']}
  >
    <Section title='Where the text comes from'>
      <E
        name='textBasic'
        title='In the module description'
        description='As list of lines, easier to read in JSON.'
        height={420}
      />
      <E name='textOneText' title='One text' height={180} />
      <E
        name='textFile'
        title='From a file'
        description='Relative to the folder of the module.json. Links and images start at the folder of the file.'
        height={460}
      />
    </Section>
    <Section title='Display'>
      <E
        name='textContents'
        title='List of the headings'
        description='Hidden on narrow screens.'
        height={420}
      />
      <E name='textFull' title='Full width and heading' height={220} />
    </Section>
    <Section title='Commands'>
      <E
        name='textCommands'
        title='Links that start commands'
        description='command:<key>?name=value; the command reads the values with commandArgs://name.'
        height={320}
      />
    </Section>
    <Prose>
      <p>
        What can be written: <a href='#/markdown'>Markdown</a>.
      </p>
    </Prose>
    <Reference module={findStandardModule('text')!} />
  </DocPage>
)

export const WebPageModulePage = () => (
  <DocPage
    title='Web page'
    lead='Another application or page inside of the own one.'
    imports={['WebPageModule']}
  >
    <Section title='Address'>
      <E name='webPageBasic' title='A page' height={260} />
      <E
        name='webPageValues'
        title='With values'
        description='A double click opens the customer in the other application. The values are encoded.'
        height={360}
      />
    </Section>
    <Section title='Display'>
      <E name='webPageToolbar' title='Toolbar and heading' height={300} />
    </Section>
    <Section title='What the page may do'>
      <E
        name='webPagePermissions'
        title='Without scripts'
        description='The button does nothing.'
        height={260}
      />
      <Callout tone='warning' title='When the frame stays empty'>
        The other side decides whether it may be shown in a frame. It has to allow the address of
        the application: with <InlineCode>Content-Security-Policy: frame-ancestors</InlineCode> and
        without <InlineCode>X-Frame-Options</InlineCode>. The browser does not tell the reason, only
        its console does. No token is passed on; the page signs the user in itself.
      </Callout>
    </Section>
    <Guidelines
      dos={['Use it for existing applications you cannot change.']}
      donts={[
        'No own pages in frames: a widget knows look, language, token and commands of the application.',
      ]}
    />
    <Reference module={findStandardModule('web-page')!} />
  </DocPage>
)

/** the examples of the portfolio chooser stay on this page: a click would start a shell */
const StayHere: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    onClickCapture={(e) => {
      if ((e.target as HTMLElement).closest?.('a[href*="?portfolio="]')) e.preventDefault()
    }}
  >
    {children}
  </div>
)

const PortfolioE: React.FC<React.ComponentProps<typeof E>> = (props) => (
  <StayHere>
    <E {...props} />
  </StayHere>
)

export const PortfolioChooserModulePage = () => (
  <DocPage
    title='Portfolio chooser'
    lead='The portfolios of the host to choose from; choosing one starts the shell with it.'
    imports={['PortfolioChooser', 'PortfolioChooserModule']}
  >
    <Section title='Portfolios'>
      <PortfolioE
        name='portfolioChooserBasic'
        title='Without tags'
        description='Sorted by name; the portfolio shown now (here default.portfolio) is marked. A click opens the shell with the portfolio, in the docs it does nothing.'
        height={260}
      />
      <PortfolioE
        name='portfolioChooserDescriptions'
        title='Icon and description'
        description='Optional fields of the index entries: icon and description.'
        height={240}
      />
    </Section>
    <Section title='Finding a portfolio'>
      <PortfolioE
        name='portfolioChooserTags'
        title='Filters by tags'
        description='One row per tag; a filter only offers values that still lead to a portfolio. From 7 portfolios on there is a search field.'
        height={400}
      />
      <PortfolioE
        name='portfolioChooserFilterTags'
        title='Only some tags as filters'
        description='filterTags: ["Stage"]'
        height={380}
      />
      <PortfolioE name='portfolioChooserSearch' title='Search from 3 portfolios on' height={420} />
      <PortfolioE
        name='portfolioChooserNoSearch'
        title='Never a search field'
        description='searchFrom: 100'
        height={380}
      />
    </Section>
    <Section title='Display'>
      <PortfolioE name='portfolioChooserTexts' title='Heading and description' height={320} />
    </Section>
    <Section title='States'>
      <PortfolioE name='portfolioChooserEmpty' title='No portfolios' height={140} />
      <PortfolioE
        name='portfolioChooserFailed'
        title='The index cannot be loaded'
        description='With the reason, the address and "Try again". While loading, a spinner says "Loading the portfolios…".'
        height={180}
      />
    </Section>
    <Prose>
      <p>
        The host lists its portfolios in <InlineCode>PortfolioIndex.json</InlineCode> next to the
        portfolios (<InlineCode>{'[{ label, portfolioUrl, tags?, description?, icon? }]'}</InlineCode>).
        The shell opens a portfolio with <InlineCode>?portfolio=&lt;file without .json&gt;</InlineCode>.
        The older name of the shell, <InlineCode>portfolioChooser</InlineCode>, shows this module too.
        Without own module: <InlineCode>{'<PortfolioChooser onChoose={...} />'}</InlineCode>.
      </p>
    </Prose>
    <Reference module={findStandardModule('portfolio-chooser')!} />
  </DocPage>
)

export const StartPageModulePage = () => (
  <DocPage
    title='Start page'
    lead='Tiles that lead to the important places.'
    imports={['StartPageModule']}
  >
    <Section title='Tiles'>
      <E
        name='startPageBasic'
        title='Commands and addresses'
        description='Commands without example only show their key here.'
        height={260}
      />
      <E name='startPageGroups' title='Groups' height={320} />
      <E
        name='startPageCounts'
        title='Number of records'
        description='The command gets the filter and shows exactly these records. Counted again as soon as a module saves a record.'
        height={340}
      />
    </Section>
    <Section title='Display'>
      <E name='startPageTexts' title='Heading and description' height={300} />
      <E name='startPageSmall' title='Small' height={220} />
      <E name='startPageLarge' title='Large' height={340} />
    </Section>
    <Section title='More than tiles'>
      <E
        name='startPageDashboard'
        title='Tiles and news in a dashboard'
        description='Every standard module can be a card.'
        height={420}
      />
    </Section>
    <Prose>
      <p>
        To start with this page, name its workspace in <InlineCode>landingWorkspaceName</InlineCode>{' '}
        of the portfolio.
      </p>
    </Prose>
    <Reference module={findStandardModule('start-page')!} />
  </DocPage>
)
