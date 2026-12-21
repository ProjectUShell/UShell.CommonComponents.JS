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
  p.choices ? p.choices.map((c) => JSON.stringify(c.value)).join(' | ') : p.type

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
        description: p.aliases ? `${p.description} Also: ${p.aliases.join(', ')}.` : p.description,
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
    </>
  )
}

export const ModulesOverviewPage = () => (
  <DocPage
    title='Standard modules'
    lead='Whole use cases that a module description uses by name, without own code: tables, forms and guifad.'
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
