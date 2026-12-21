import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/GuifadExamples'

const raw: string = require('!!raw-loader!../examples/GuifadExamples.tsx').default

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

export const GuifadPage = () => (
  <DocPage
    title='Guifad'
    status='new'
    lead='GuiFAD - a GUI for any data model: browse, edit and navigate the entities of a data source manager, inferred from schema and layout, without UI code.'
    imports={['Guifad', 'GuifadModule', 'GuifadFuse']}
  >
    <Callout title='The GuiFAD pattern'>
      Guifad follows the GuiFAD pattern of Vodi&apos;s Patterns (anatomy 2025): breadcrumbs on top,
      a side panel with the tabs <b>Structure</b> and <b>Stack</b>, a main panel with the search
      list (🔎) or the details (▥) of the current entity. The structure tree only changes the side
      panel; double click or Enter on a sub entity <b>dives</b>: the breadcrumbs grow and the sub
      entity becomes the new root. A breadcrumb click ascends and brings back the navigation state
      of that level.
    </Callout>
    <Section title='Examples'>
      <E
        name='GuifadBasic'
        title='Basic'
        description='Click a customer: it becomes current (inverted row) and the structure tree shows it (⚫), its orders (🗀, 1:N) and its profile (🗎, 1:1). Click Orders for the sub-items list, double click to dive. Customer "Ember & Co." has no orders, "Falk Group" has no profile.'
      />
      <E
        name='GuifadLayout'
        title='layoutDescription'
        description='Labels (displayLabel / displayLabelPlural) and the columns of lists, sub-items lists and mini details (tableFields) come from the layout.'
      />
      <E name='GuifadRecord' title='record' description='Starts with the details of a record.' />
      <E
        name='GuifadLabelsLeft'
        title='labelPosition and pageSizes'
        description='Labels left of the fields in the details; page sizes of the search list. Root entity Order: two levels (Order, Lines).'
      />
      <E
        name='GuifadUnitOfWork'
        title='uow and persistUow'
        description='The navigation state (levels, current record, view, side panel, parent filter) is kept in the unit of work and comes back after a remount.'
      />
    </Section>
    <Section title='Relations'>
      <Prose>
        1:1 sub entities are 🗎 nodes by default; leaf entities can be embedded in the details with{' '}
        <InlineCode>embeddedRelations</InlineCode> of the entity layout. Lookups (N:1) are fields of
        the details; lookup entities show the entities referring to them as an extra, different
        folder.
      </Prose>
      <E
        name='GuifadEmbedded'
        title='embeddedRelations (1:0..1 embedded)'
        description='The profile is part of the customer details: the checkbox in the group label tells whether it exists. "Falk Group" has none - check the box to add one (Create), uncheck to delete. Unsaved embedded changes block the navigation like the main form.'
      />
      <E
        name='GuifadReferrers'
        title='Referrers of a lookup entity'
        description='Country is a lookup of Customer: select a country, the tree shows "Customers" as an italic, dashed folder - click for the referring customers, double click to dive (without host).'
      />
      <E
        name='GuifadEnterRecord'
        title='enterRecord: links instead of diving'
        description='With a host that opens records (enterRecord), guifad hands details to the host; started with a record (like a use case of the shell) the lookups of the details get an open link and rows of referrer lists open the record instead of diving. The sales rep lookup has 80 entries: it gets the [...] search dialog.'
      />
    </Section>
    <Section title='Lookups'>
      <Prose>
        <InlineCode>LookupField</InlineCode> is the lookup of the record forms: a combobox, with
        many entries also a [...] button with a search list in a dialog, and an open link when the
        entity can be administrated (<InlineCode>RecordUiProvider</InlineCode>).
      </Prose>
      <E name='LookupFieldFew' title='Few entries' description='Only the combobox (3 countries).' />
      <E
        name='LookupFieldMany'
        title='Many entries'
        description='80 sales reps - more than the threshold (50): the [...] button opens the search list; double click or Choose takes the row.'
      />
      <E
        name='LookupFieldThreshold'
        title='dialogThreshold'
        description='Own threshold (2): the dialog already for 3 countries. In guifad: lookupDialogThreshold of the entity layout.'
      />
      <E
        name='LookupFieldLink'
        title='Open link (RecordUiProvider)'
        description='openRecord / canOpenRecord of the provider: a selected entry can be opened - also read only.'
      />
    </Section>
    <Section title='Search list'>
      <Prose>
        The search list of guifad is an EntityTable after the GuiFAD rules: a click makes a row
        current (inverted), Ctrl / Shift select several rows (then there is no current entity), no
        checkboxes; the parent filter button switches between sisters and all records.
      </Prose>
      <E
        name='SearchListRules'
        title='Empty list, 1:1 and insert with type'
        description='Left: no children - headers and the dummy row "No items exist.". Middle: a 1:1 sub entity (maxRecords 1) with its one record - insert is blocked, "Only 1 item allowed here.". Right: several record types (dataSourcesForm) - the insert button opens the types (⌵).'
      />
    </Section>
    <Section title='Parts'>
      <Prose>
        The parts of the engine are exported on their own, for own entity browsers with the same
        behavior.
      </Prose>
      <E
        name='BreadcrumbsExample'
        title='GuifadBreadcrumbs'
        description='Two lines per level (type above, record below). Click a former level to ascend; disabled while there are unsaved changes; a level without record has an empty second line.'
      />
      <E
        name='StructureTreeExample'
        title='GuifadStructureTree'
        description='Click selects what the side panel shows; double click or Enter on a sub entity dives. Middle: diving blocked (unsaved changes). Right: no current entity, only the type.'
      />
      <E
        name='StackExample'
        title='GuifadStack'
        description='The neighbors of the current entity; click or arrow keys change the current entity. Middle: blocked; right: empty.'
      />
      <E
        name='MiniDetailsExample'
        title='GuifadMiniDetails'
        description='Read-only, selectable text: the first fields of the schema, or the table fields of the layout (middle); right: without record.'
      />
      <E
        name='SubItemsListExample'
        title='GuifadSubItemsList'
        description='The children of the current entity: few columns, no insert / delete / filter, single selection; double click or Enter dives.'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        title='Guifad'
        rows={[
          {
            name: 'dataSourceManager',
            type: 'IDataSourceManagerWidget',
            description: 'Schema root and the data sources of all entities.',
          },
          { name: 'rootEntityName', type: 'string', description: 'The entity of the first level.' },
          {
            name: 'layoutDescription',
            type: 'LayoutDescriptionRoot',
            default: 'empty',
            description: 'Labels, table fields, partitions of the details.',
          },
          { name: 'record', type: 'any', description: 'Start with the details of this record.' },
          {
            name: 'enterRecord',
            type: '(record, entitySchema) => void',
            description:
              'Opens the details elsewhere (e.g. a new use case of the shell) instead of in the main panel.',
          },
          {
            name: 'uow / persistUow',
            type: 'any / (uow) => void',
            description: 'Keeps the navigation state (read compatible with older units of work).',
          },
          {
            name: 'labelPosition',
            type: "'top' | 'left'",
            default: "'top'",
            description: 'Labels of the details.',
          },
          {
            name: 'pageSizes',
            type: 'number[]',
            default: '[10, 20, 50]',
            description: 'Page sizes of the search list.',
          },
          { name: 'formStyleType', type: 'number', description: 'Passed to the record form.' },
          {
            name: 'classNameContent / classNameAside / classNameAsideBorder',
            type: 'string',
            description: 'Deprecated, ignored: the look follows the theme.',
            deprecated: true,
          },
        ]}
      />
      <PropsTable
        title='GuifadStructureTree'
        rows={[
          { name: 'typeLabel', type: 'string', description: 'Header: the entity type.' },
          {
            name: 'anchorLabel',
            type: 'string | null',
            description: 'Label of the current entity; null: no current entity.',
          },
          {
            name: 'subEntities',
            type: 'GuifadSubEntity[]',
            description: 'From subEntitiesOf(schemaRoot, entitySchema, layouts).',
          },
          {
            name: 'selectedId / onSelect',
            type: 'string / (id) => void',
            description: "What the side panel shows ('anchor' or a sub entity id).",
          },
          {
            name: 'onDive',
            type: '(subEntity) => void',
            description: 'Double click or Enter on a sub entity.',
          },
          {
            name: 'diveDisabledReason',
            type: 'string | null',
            description: 'Blocks diving and explains why.',
          },
        ]}
      />
      <PropsTable
        title='Entity layout (guifad)'
        rows={[
          {
            name: 'embeddedRelations',
            type: 'string[]',
            description:
              '1:1 / 1:0..1 sub entities (navigation or entity name) embedded in the details instead of a tree node; leaf entities only.',
          },
          {
            name: 'lookupDialogThreshold',
            type: 'number',
            default: '50',
            description: 'Lookups with more entries get the [...] search dialog.',
          },
          {
            name: 'tableFields',
            type: 'string[]',
            description: 'Columns of lists, sub-items lists and mini details.',
          },
          {
            name: 'displayLabel / displayLabelPlural',
            type: 'string',
            description: 'Labels of the type in breadcrumbs, tree and lists.',
          },
        ]}
      />
      <PropsTable
        title='LookupField'
        rows={[
          {
            name: 'dataSource / dataSourceManager + entityName',
            type: 'IDataSource / ...',
            description: 'The referenced entity.',
          },
          {
            name: 'value / onChange',
            type: 'unknown / (key) => void',
            description: 'The selected key.',
          },
          { name: 'entityLabel', type: 'string', description: 'Dialog title and link label.' },
          {
            name: 'dialogThreshold',
            type: 'number',
            default: 'provider, else 50',
            description: 'More entries: [...] search dialog.',
          },
          {
            name: '...',
            type: 'LookupSelect props',
            description: 'Everything of a single LookupSelect.',
          },
        ]}
      />
      <PropsTable
        title='RecordUiProvider'
        rows={[
          {
            name: 'openRecord',
            type: '(entityName, key) => void',
            description: 'Opens a record (e.g. a use case of the shell); enables the open links.',
          },
          {
            name: 'canOpenRecord',
            type: '(entityName) => boolean',
            description: 'Which entities can be opened (administrated).',
          },
          {
            name: 'lookupDialogThreshold',
            type: 'number',
            description: 'Threshold of the lookups below.',
          },
        ]}
      />
      <PropsTable
        title='GuifadBreadcrumbs'
        rows={[
          {
            name: 'levels',
            type: '{ typeLabel, recordLabel? }[]',
            description: 'One per level, the last is the current.',
          },
          { name: 'onAscend', type: '(index) => void', description: 'Click on a former level.' },
          {
            name: 'disabled / disabledReason',
            type: 'boolean / string',
            default: 'false',
            description: 'Blocks ascending (e.g. unsaved changes).',
          },
        ]}
      />
      <PropsTable
        title='GuifadStack'
        rows={[
          {
            name: 'entries',
            type: '{ key, label, record }[]',
            description: 'The neighbors (result set of the search list).',
          },
          {
            name: 'currentKey / onSelect',
            type: 'string | null / (entry) => void',
            description: 'The current entity; selecting another.',
          },
          {
            name: 'disabledReason',
            type: 'string | null',
            description: 'Blocks changing the current entity.',
          },
          { name: 'typeLabel', type: 'string', description: 'For the accessible name.' },
        ]}
      />
      <PropsTable
        title='GuifadMiniDetails / GuifadSubItemsList'
        rows={[
          {
            name: 'dataSource / dataSourceManager / schemaRoot',
            type: 'IDataSource / ... / SchemaRoot',
            description: 'Data and lookups.',
          },
          {
            name: 'record / emptyText',
            type: 'any / ReactNode',
            description: 'Mini details: the record; text without record.',
          },
          {
            name: 'filter / onDive',
            type: 'LogicalExpression / (record) => void',
            description: 'Sub-items list: parent filter; double click or Enter.',
          },
          {
            name: 'layout',
            type: 'EntityLayout',
            description: 'tableFields decide the fields / columns.',
          },
        ]}
      />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable
        rows={[
          [
            '↑ ↓ (structure tree, stack)',
            'Move; in the stack the focused entry becomes the current entity.',
          ],
          ['Enter (structure tree)', 'On a sub entity: dive. On ⚫: mini details.'],
          ['Space (structure tree)', 'Show the node in the side panel.'],
          ['Enter (sub-items list)', 'Dive into the row.'],
          [
            '↑ ↓ (search list)',
            'Select the next row and make it current (Shift: extend the selection).',
          ],
          [
            'Click / Ctrl+click / Shift+click (search list)',
            'Make current / add to the selection / select a range; several selected rows: no current entity.',
          ],
          ['Enter / double click (search list)', 'Details of the row.'],
          ['Escape (details)', 'Back to the search list (asks when there are unsaved changes).'],
        ]}
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Name entities and relations in the layout (displayLabel, displayLabelPlural, field layout "Child.FkIndex").',
          'Give lists tableFields: they also decide the sub-items list and the mini details.',
          <>
            Use <InlineCode>enterRecord</InlineCode> to open details as a new use case of the shell.
          </>,
        ]}
        donts={[
          'Do not use the structure tree to change the main panel - it only decides the side panel.',
          'Do not build own breadcrumbs for guifad: ascending must restore the navigation state.',
        ]}
      />
    </Section>
  </DocPage>
)
