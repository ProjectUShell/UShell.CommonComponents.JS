import React from 'react'
import {
  Callout,
  CodeBlock,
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
import * as ex from '../examples/BoardExamples'

const raw: string = require('!!raw-loader!../examples/BoardExamples.tsx').default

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

const kanbanKeyboard = (
  <KeyboardTable
    rows={[
      ['Tab', 'Goes to the board (one stop) and out of it.'],
      ['Arrow keys', 'Go from card to card. With a picked up card: move it.'],
      ['Space', 'Picks the card up; drops it.'],
      ['Enter', 'Opens the card (onCardClick); drops a picked up card.'],
      ['Escape', 'Puts a picked up card back.'],
    ]}
  />
)

export const KanbanBoardPage = () => (
  <DocPage
    title='KanbanBoard'
    status='new'
    lead='Cards in columns, moved by drag and drop, keyboard or menu. For work that passes through a few states.'
    imports={['KanbanBoard']}
  >
    <Section title='Examples'>
      <E
        name='KanbanBasic'
        title='Basic'
        description='The board reports a move, the caller changes the cards. priorityField keeps the order inside the columns.'
      />
      <E
        name='KanbanCards'
        title='Own cards, colors and click'
        description='renderCard, column color and description, onCardClick.'
      />
      <E
        name='KanbanLimits'
        title='Limits'
        description='More cards than the limit are marked, or refused with limitMode block.'
      />
      <E
        name='KanbanRules'
        title='canMove, without order and menu'
        description='Which moves are allowed. Without priorityField a card only changes the column.'
      />
      <E
        name='KanbanReadOnly'
        title='Read only and empty column'
        description='columnValues is the short form of columns.'
      />
      <E name='KanbanLoading' title='Loading' />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use three to six columns in the order of the work.',
          'Show on the card only what is needed to choose it; the rest opens with onCardClick.',
          'Save all cards of changedCards: neighbours may have a new priority.',
        ]}
        donts={[
          'A board for hundreds of cards per column: use a DataTable with a filter.',
          'Colors as the only sign of a state.',
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      {kanbanKeyboard}
      <Prose>
        The board announces each step of a move to screen readers. Dragging does not work on touch
        screens: there the menu of the card moves it.
      </Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        title='KanbanBoard'
        rows={[
          { name: 'cards', type: 'T[]', description: 'Required. The board never changes them.' },
          {
            name: 'columnField',
            type: 'string',
            description: 'Required. Field that decides the column.',
          },
          { name: 'columns', type: 'KanbanColumn[]', description: 'The columns, in order.' },
          {
            name: 'columnValues',
            type: 'any[]',
            description: 'Short form of columns: only the values.',
          },
          { name: 'titleField', type: 'string', description: 'Heading and name of the cards.' },
          {
            name: 'priorityField',
            type: 'string',
            description: 'Number field with the order; without it cards only change the column.',
          },
          {
            name: 'getCardId',
            type: '(card) => string | number',
            default: 'card.id',
            description: 'Unique id of a card.',
          },
          { name: 'renderCard', type: '(card) => ReactNode', description: 'Content of a card.' },
          {
            name: 'cardLabel',
            type: '(card) => string',
            description: 'Name for screen readers without titleField.',
          },
          {
            name: 'onMove',
            type: '(move: KanbanMove) => void',
            description:
              'card, from, to, index and changedCards (copies to save, the moved card last).',
          },
          {
            name: 'canMove',
            type: '(card, toColumnValue) => boolean',
            description: 'False: the move is not possible.',
          },
          { name: 'onCardClick', type: '(card) => void', description: 'Click or Enter on a card.' },
          {
            name: 'limitMode',
            type: "'warn' | 'block'",
            default: "'warn'",
            description: 'Mark or refuse more cards than the limit.',
          },
          { name: 'readOnly', type: 'boolean', default: 'false', description: 'No moves.' },
          {
            name: 'moveMenu',
            type: 'boolean',
            default: 'true',
            description: 'Menu "Move to ...".',
          },
          { name: 'loading', type: 'boolean', default: 'false', description: 'Placeholders.' },
          {
            name: 'emptyText',
            type: 'ReactNode',
            default: "'No cards'",
            description: 'Empty column.',
          },
          {
            name: 'columnColors',
            type: '{ [value]: string }',
            deprecated: true,
            description: 'Background of the columns; use the color of the columns.',
          },
          {
            name: 'updateCard / updateCards',
            type: '(card) => void / (cards) => void',
            deprecated: true,
            description: 'Former callbacks, they still work; use onMove.',
          },
        ]}
      />
      <PropsTable
        title='KanbanColumn'
        rows={[
          { name: 'value', type: 'unknown', description: 'Required. Value of the column field.' },
          { name: 'title', type: 'ReactNode', default: 'the value', description: 'Heading.' },
          { name: 'description', type: 'ReactNode', description: 'Text below the heading.' },
          { name: 'color', type: 'string', description: 'Line above the heading, a CSS color.' },
          { name: 'limit', type: 'number', description: 'Most cards.' },
        ]}
      />
    </Section>
  </DocPage>
)

export const DataSourceKanbanPage = () => (
  <DocPage
    title='DataSourceKanban'
    status='new'
    lead='A kanban board of a data source in one line: columns and labels come from the schema, moved cards are saved.'
    imports={['DataSourceKanban']}
  >
    <Section title='Examples'>
      <E
        name='KanbanSource'
        title='Known values as columns'
        description='columnField is enough. cardFields adds fields with labels and formats of the schema.'
      />
      <E
        name='KanbanLookup'
        title='Lookup, own cards and maxRecords'
        description='The records of the lookup are the columns. Only 20 records are loaded, a note says so.'
      />
      <E
        name='KanbanSourceColumns'
        title='Own columns, limit and filter'
        description='A yes/no field; own columns decide what is shown.'
      />
    </Section>
    <Section title='Saving'>
      <Prose>
        A move is visible at once. It is saved with <InlineCode>entityUpdateMethod</InlineCode>, one
        move after the other, then the board loads again and shows changes of other users too. When
        saving fails, the card goes back and a message appears. The board is read only when the
        schema does not allow changing the field (setability) or the repository does not support
        updates.
      </Prose>
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Set a filter that keeps the board small, e.g. without tasks that were closed long ago.',
          'Add a number field to the entity and set priorityField when users decide the order.',
        ]}
        donts={['A field with many values or free text as columnField.']}
      />
    </Section>
    <Section title='Accessibility'>{kanbanKeyboard}</Section>
    <Section title='Props'>
      <PropsTable
        title='DataSourceKanban'
        rows={[
          {
            name: 'dataSource',
            type: 'IDataSource | null',
            description: 'Required. Any data source.',
          },
          {
            name: 'columnField',
            type: 'string',
            description:
              'Required. Known values, yes/no, a lookup or another field with few values.',
          },
          {
            name: 'dataSourceManager / schemaRoot / layout',
            type: '',
            description: 'Labels of lookups and known values, as in DataSourceTable.',
          },
          {
            name: 'columns',
            type: 'KanbanColumn[]',
            default: 'from the schema',
            description: 'Own columns; missing titles come from the schema.',
          },
          { name: 'limits', type: '{ [value]: number }', description: 'Most cards per column.' },
          {
            name: 'titleField',
            type: 'string',
            default: 'identity label',
            description: 'Heading of the cards.',
          },
          { name: 'cardFields', type: 'string[]', description: 'Further fields on the cards.' },
          { name: 'priorityField', type: 'string', description: 'Number field with the order.' },
          {
            name: 'renderCard',
            type: '(record, text) => ReactNode',
            description: "Own card; text('Field') is the formatted value.",
          },
          { name: 'filter', type: 'LogicalExpression', description: 'Which records are shown.' },
          { name: 'search', type: 'string', description: 'Search text.' },
          {
            name: 'maxRecords',
            type: 'number',
            default: '500',
            description: 'Most records; a note tells when there are more.',
          },
          { name: 'onMoved', type: '(move) => void', description: 'After a move was saved.' },
          { name: 'reloadKey', type: 'unknown', description: 'Changing it loads again.' },
          { name: 'locale', type: 'string', description: 'Formats of numbers and dates.' },
          {
            name: 'canMove / onCardClick / limitMode / readOnly / moveMenu / emptyText',
            type: '',
            description: 'As in KanbanBoard.',
          },
        ]}
      />
    </Section>
  </DocPage>
)

const cardCode = `const cards: DashboardCard[] = [
  // content with its own frame: frame false
  { id: 'open', title: 'Open orders', width: 3, height: 2, frame: false,
    content: <StatTile className='h-full' label='Open orders' value={42} /> },
  // height='100%' fills the card
  { id: 'month', title: 'Revenue', width: 9, height: 4,
    content: <DataSourceChart dataSource={orders} groupBy='month(OrderDate)' height='100%' /> },
]`

export const DashboardPage = () => (
  <DocPage
    title='Dashboard'
    status='new'
    lead='Grid of cards for figures, charts and lists. Users arrange it themselves: move, resize, remove and add cards.'
    imports={['Dashboard', 'StatTile', 'DataSourceChart']}
  >
    <Section title='Examples'>
      <E
        name='DashboardBasic'
        title='Dashboard of a data source'
        description='"Customize" changes the layout, storageKey keeps it in this browser. "Add card" offers a card that is hidden by default.'
      />
      <E
        name='DashboardLayoutOutside'
        title='layout and onLayoutChange'
        description='Store the layout elsewhere, e.g. per user in the backend. The card "Three" cannot be removed.'
      />
      <E name='DashboardFixed' title='Fixed, with actions, rowHeight and gap' />
      <E
        name='DashboardEditing'
        title='editing'
        description='The mode "Customize" can be controlled from outside.'
      />
    </Section>
    <Section title='Cards'>
      <CodeBlock code={cardCode} />
      <Prose>
        The grid has 12 columns, below 960 px 6 and below 560 px one. The layout is plain JSON with
        the ids of the cards: keep the ids stable. New cards of a later version appear at the end of
        a stored layout.
      </Prose>
      <Callout>The content stays mounted: customizing does not load the charts again.</Callout>
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Start with the most important figure at the top left.',
          'Offer rare cards with defaultHidden instead of showing everything.',
          'Set minWidth and minHeight for charts and tables.',
        ]}
        donts={['More than about ten visible cards by default.', 'Forms inside dashboard cards.']}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Arrow keys', 'While customizing: move the focused card forward or back.'],
          ['Shift + Arrow keys', 'Change the width and height.'],
          ['Delete', 'Removes the card.'],
        ]}
      />
      <Prose>Everything is also in the menu of each card, for touch screens.</Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        title='Dashboard'
        rows={[
          {
            name: 'cards',
            type: 'DashboardCard[]',
            description: 'Required. All cards of the program.',
          },
          { name: 'title / description / actions', type: 'ReactNode', description: 'Heading.' },
          { name: 'storageKey', type: 'string', description: 'Stores the layout in this browser.' },
          {
            name: 'layout',
            type: 'DashboardLayout | null',
            description: 'Layout from outside; null is the one of the program.',
          },
          {
            name: 'onLayoutChange',
            type: '(layout | null) => void',
            description: 'After each change; null after "Reset".',
          },
          {
            name: 'customizable',
            type: 'boolean',
            default: 'when it can be stored',
            description: 'Shows "Customize".',
          },
          {
            name: 'editing / onEditingChange',
            type: 'boolean / (editing) => void',
            description: 'Controls the mode "Customize".',
          },
          {
            name: 'rowHeight',
            type: 'number',
            default: '80',
            description: 'Height of a row in px.',
          },
          { name: 'gap', type: 'number', default: '16', description: 'Space between cards in px.' },
        ]}
      />
      <PropsTable
        title='DashboardCard'
        rows={[
          {
            name: 'id',
            type: 'string',
            description: 'Required. Stable: the stored layout refers to it.',
          },
          {
            name: 'title',
            type: 'string',
            description: 'Required. Heading and name in the menus.',
          },
          {
            name: 'content / render',
            type: 'ReactNode / () => ReactNode',
            description: 'The content; render is only called for visible cards.',
          },
          {
            name: 'frame',
            type: 'boolean',
            default: 'true',
            description: 'False: no frame and heading, e.g. for StatTile.',
          },
          {
            name: 'icon / description / actions',
            type: 'ReactNode',
            description: 'Further parts of the heading.',
          },
          { name: 'width', type: 'number', default: '4', description: 'Columns of 12.' },
          { name: 'height', type: 'number', default: '3', description: 'Rows.' },
          {
            name: 'minWidth / minHeight',
            type: 'number',
            default: '2 / 1',
            description: 'Smallest size.',
          },
          {
            name: 'defaultHidden',
            type: 'boolean',
            default: 'false',
            description: 'The user adds the card with "Add card".',
          },
          {
            name: 'hideable',
            type: 'boolean',
            default: 'true',
            description: 'False: always shown.',
          },
        ]}
      />
    </Section>
  </DocPage>
)
