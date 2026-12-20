import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/DataTableExamples'

const raw: string = require('!!raw-loader!../examples/DataTableExamples.tsx').default

/** one example: the component of the examples file with the same name, its source as code */
const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
  layout?: 'row' | 'column' | 'free'
}> = ({ name, title, description, layout = 'free' }) => {
  const Component = ex[name] as React.FC
  return (
    <Example title={title} description={description} layout={layout} code={region(raw, name)}>
      <Component />
    </Example>
  )
}

// ================================================================== DataTable

export const DataTablePage = () => (
  <DocPage
    title='DataTable'
    status='new'
    lead='Table for records: sorting, paging on the client or the server, selection, row actions, details and trees, column settings the user keeps - and full keyboard access. It knows nothing about data sources: for FUSE-fx repositories and other IDataSources use DataSourceTable.'
    imports={['DataTable', 'DataTableColumn']}
  >
    <Section title='Basics'>
      <E
        name='DataTableBasic'
        title='Basic'
        description='records and columns; key is also the property (dots are paths).'
      />
      <E
        name='DataTableColumnTypes'
        title='Column types'
        description="type formats, aligns and sorts: 'text' | 'number' | 'integer' | 'decimal' | 'currency' | 'percent' | 'date' | 'datetime' | 'time' | 'boolean' | 'guid'."
      />
      <E
        name='DataTableFormatOptions'
        title='Locale, format options and alignment'
        description='locale on the table, formatOptions (Intl) and align per column.'
      />
      <E
        name='DataTableCustomCells'
        title='Own cells'
        description='render(value, record, context) - context.formatted is the default text.'
      />
    </Section>

    <Section title='Sorting'>
      <E
        name='DataTableSorting'
        title='Controlled sorting, several columns'
        description='Click: ascending, descending, off. Shift+click adds a column.'
      />
      <E
        name='DataTableSortingOptions'
        title='Sortable columns, own order, no sorting'
        description='sortable: false per column, compare per column, multiSort={false}, sortable={false} on the table.'
      />
    </Section>

    <Section title='Paging'>
      <E
        name='DataTablePagingOptions'
        title='Page size and no paging'
        description='defaultPageSize, pageSizeOptions; pagination={false} with maxHeight scrolls instead.'
      />
      <E
        name='DataTableServer'
        title='Server paging and sorting'
        description='total switches to server paging (records is the current page); manualSorting leaves the order to the server. loading shows skeletons first, then a progress line.'
      />
    </Section>

    <Section title='Selection and rows'>
      <E
        name='DataTableSingleSelection'
        title='Single selection'
        description="selectionMode='single': click or Space."
      />
      <E
        name='DataTableMultiSelection'
        title='Multiple selection'
        description="selectionMode='multiple': checkboxes, select all on the page, Ctrl+click, Shift+click (range). The selection spans pages."
      />
      <E
        name='DataTableActiveRow'
        title='Current row and opening'
        description='activeId marks the record shown elsewhere (e.g. in a detail panel); onRowOpen on double click or Enter.'
      />
      <E
        name='DataTableRowSelection'
        title='Row selection (GuiFAD lists)'
        description="selectionStyle='row': no checkboxes - a click selects and makes the row current, Ctrl+click adds, Shift+click selects a range, ↑ ↓ select the next row. With activeStyle='strong' the current row is inverted; with several selected rows there is no current one."
      />
      <E
        name='DataTableActiveStrong'
        title="activeStyle='strong'"
        description='The current row inverted instead of the subtle default (see "Current row and opening").'
      />
      <E
        name='DataTableRowActions'
        title='Row actions'
        description='rowActions(record) returns menu entries.'
      />
      <E
        name='DataTableExpandable'
        title='Expandable details'
        description='renderExpanded; isExpandable hides the chevron of rows without details.'
      />
      <E
        name='DataTableTree'
        title='Tree'
        description='getChildren shows a tree; childrenFromFlatList / rootsOfFlatList build it from a parent id. Paging applies to the roots.'
      />
    </Section>

    <Section title='Look'>
      <E
        name='DataTableDensity'
        title='Density'
        description="density: 'compact' | 'normal' | 'comfortable' - the heights follow the look."
      />
      <E name='DataTableStyles' title='Stripes, grid lines, frame' />
      <E
        name='DataTablePinned'
        title='Pinned columns and sticky header'
        description='pinned keeps the first columns visible on horizontal scrolling; with maxHeight the header stays on top.'
      />
      <E
        name='DataTableWrap'
        title='Long texts'
        description='cut off with tooltip (default) or wrap.'
      />
    </Section>

    <Section title='Columns'>
      <E
        name='DataTableColumnSettings'
        title='Resize, reorder, choose - and remember'
        description='columnChooser, defaultHidden, hideable, resizable, storageKey.'
      />
      <E
        name='DataTableColumnFilter'
        title='Column filters'
        description='filter: { render, active } adds a funnel to the header. The DataSourceTable creates FUSE filters per column type automatically.'
      />
      <E
        name='DataTableFooter'
        title='Footer row'
        description='footer per column; a function gets the records of the page.'
      />
      <E
        name='DataTableWithToolbar'
        title='With a toolbar'
        description='toolbar - e.g. Toolbar and SearchInput, bound to the selection.'
      />
    </Section>

    <Section title='States'>
      <E name='DataTableLoading' title='Loading and reloading' />
      <E name='DataTableEmpty' title='Empty' description='emptyTitle or an own empty content.' />
      <E name='DataTableError' title='Error' />
    </Section>

    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Give the table a name (aria-label) - screen readers announce it.',
          'Put the identifying column first and pin it in wide tables.',
          'Use the column types: numbers align right and sort as numbers, dates as dates.',
          'Use storageKey for tables users work with every day.',
          'Server data: pass total and manualSorting, and load in onSortingChange / onPagingChange (or use DataSourceTable).',
        ]}
        donts={[
          'Buttons in cells next to rowActions - one place for row commands.',
          'More than one or two pinned columns.',
          'Client paging for thousands of records - page on the server.',
        ]}
      />
    </Section>

    <Section title='Keyboard'>
      <p className='text-sm text-fg-muted'>
        The table is one tab stop (WAI-ARIA grid); the arrows move between the cells.
      </p>
      <KeyboardTable
        rows={[
          ['← → ↑ ↓', 'Next cell; ↑ from the first row goes to the header.'],
          ['Home / End', 'First / last cell of the row.'],
          ['Ctrl+Home / Ctrl+End', 'First / last row.'],
          ['Page Up / Page Down', '10 rows up / down.'],
          ['Space', 'Select the row (Shift+Space: range).'],
          ['Ctrl+A', 'Select all rows of the page (multiple selection).'],
          ['Enter', 'Open the row (onRowOpen); in the actions cell: open the menu.'],
          ['→ / ← (first column)', 'Expand / collapse a tree row or its details.'],
          ['Enter / Space (header)', 'Sort (Shift: add the column).'],
          ['Alt+← / Alt+→ (header)', 'Column narrower / wider.'],
          ['Alt+Shift+← / → (header)', 'Move the column.'],
          ['Alt+↓ (header)', 'Open the column filter.'],
        ]}
      />
    </Section>

    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'records',
            type: 'T[]',
            description: 'Required. With total: the current page only.',
          },
          { name: 'columns', type: 'DataTableColumn<T>[]', description: 'Required, see below.' },
          {
            name: 'getRowId',
            type: '(record, index) => string | number',
            description: 'Default: id, Id, key or uid, otherwise the index.',
          },
          { name: 'aria-label', type: 'string', description: 'Name of the table.' },
          {
            name: 'loading / error / empty / emptyTitle',
            type: 'boolean / ReactNode / ReactNode / string',
            description: 'States.',
          },
          {
            name: 'sorting / defaultSorting / onSortingChange',
            type: 'DataTableSort[]',
            description: '{ key, descending }[]; several entries sort by several columns.',
          },
          {
            name: 'manualSorting',
            type: 'boolean',
            default: 'false',
            description: 'records come sorted (server).',
          },
          {
            name: 'multiSort / sortable',
            type: 'boolean',
            default: 'true',
            description: 'Shift+click adds columns / sorting at all.',
          },
          {
            name: 'pagination',
            type: 'boolean',
            default: 'true',
            description: 'false shows all records.',
          },
          {
            name: 'paging / defaultPageSize / onPagingChange',
            type: '{ page, pageSize } / number',
            default: '20',
            description: 'page is 1-based.',
          },
          { name: 'total', type: 'number', description: 'Number of all records: server paging.' },
          {
            name: 'pageSizeOptions',
            type: 'number[]',
            default: '[10, 20, 50, 100]',
            description: '',
          },
          {
            name: 'selectionMode',
            type: "'none' | 'single' | 'multiple'",
            default: "'none'",
            description: '',
          },
          {
            name: 'selectedIds / defaultSelectedIds / onSelectionChange',
            type: '(string | number)[]',
            description: 'onSelectionChange(ids, records).',
          },
          {
            name: 'selectionStyle',
            type: "'checkbox' | 'row'",
            default: "'checkbox'",
            description: "'row': no checkbox column; click / Ctrl / Shift select, ↑ ↓ select the next row.",
          },
          { name: 'activeId', type: 'string | number', description: 'Highlights the current row.' },
          {
            name: 'activeStyle',
            type: "'subtle' | 'strong'",
            default: "'subtle'",
            description: "'strong': the current row inverted, selected rows subtle.",
          },
          {
            name: 'onRowClick / onRowOpen',
            type: '(record) => void',
            description: 'Click / double click or Enter.',
          },
          {
            name: 'rowActions',
            type: '(record) => MenuItem[]',
            description: 'Menu at the end of each row.',
          },
          { name: 'rowClassName', type: '(record) => string', description: '' },
          {
            name: 'renderExpanded / isExpandable',
            type: '(record) => ReactNode / boolean',
            description: 'Details below a row.',
          },
          { name: 'getChildren', type: '(record) => T[]', description: 'Tree.' },
          {
            name: 'expandedIds / defaultExpandedIds / onExpandedChange',
            type: '(string | number)[]',
            description: '',
          },
          {
            name: 'density',
            type: "'compact' | 'normal' | 'comfortable'",
            default: "'normal'",
            description: '',
          },
          { name: 'striped / gridLines', type: 'boolean', default: 'false', description: '' },
          { name: 'bordered / stickyHeader', type: 'boolean', default: 'true', description: '' },
          {
            name: 'maxHeight',
            type: 'number | string',
            description: 'Scrolls vertically above it.',
          },
          { name: 'wrap', type: 'boolean', default: 'false', description: 'Cell texts wrap.' },
          {
            name: 'columnChooser',
            type: 'boolean',
            default: 'false',
            description: 'Show, hide and reorder columns.',
          },
          {
            name: 'storageKey',
            type: 'string',
            description: 'Remembers widths, order, hidden columns, sorting, page size.',
          },
          { name: 'toolbar', type: 'ReactNode', description: 'Above the table.' },
          {
            name: 'locale',
            type: 'string',
            description: 'Numbers and dates; default: the browser.',
          },
        ]}
      />
      <h3 className='mt-6 text-sm font-semibold'>DataTableColumn</h3>
      <PropsTable
        rows={[
          {
            name: 'key',
            type: 'string',
            description: 'Required: id of the column, default property.',
          },
          {
            name: 'header / headerText / description',
            type: 'ReactNode / string / string',
            description: 'Header, its text for menus, tooltip.',
          },
          {
            name: 'field / value',
            type: 'string / (record) => unknown',
            description: 'Property path or computed value.',
          },
          {
            name: 'type',
            type: 'DataTableColumnType',
            default: "'text'",
            description: 'Formatting, alignment, sorting.',
          },
          {
            name: 'formatOptions / currency',
            type: 'Intl options / string',
            default: "'EUR'",
            description: '',
          },
          {
            name: 'render',
            type: '(value, record, context) => ReactNode',
            description: 'Own cell.',
          },
          {
            name: 'align',
            type: "'start' | 'center' | 'end'",
            description: 'Default from the type.',
          },
          {
            name: 'width / minWidth / maxWidth',
            type: 'number',
            description: 'px; without width the column shares the free space.',
          },
          { name: 'sortable / compare', type: 'boolean / (a, b) => number', description: '' },
          { name: 'resizable / hideable / defaultHidden', type: 'boolean', description: '' },
          { name: 'pinned', type: 'boolean', description: 'Sticky at the start.' },
          { name: 'wrap', type: 'boolean', description: '' },
          {
            name: 'filter',
            type: '{ render(close), active?, label? }',
            description: 'Funnel in the header.',
          },
          { name: 'footer', type: 'ReactNode | (records) => ReactNode', description: '' },
          { name: 'className', type: 'string', description: 'Cells of the column.' },
        ]}
      />
      <Callout>
        Helpers: <InlineCode>formatDataTableValue</InlineCode>,{' '}
        <InlineCode>sortDataTableRecords</InlineCode>,{' '}
        <InlineCode>compareDataTableValues</InlineCode>,{' '}
        <InlineCode>nextDataTableSorting</InlineCode>, <InlineCode>childrenFromFlatList</InlineCode>
        , <InlineCode>rootsOfFlatList</InlineCode>.
      </Callout>
    </Section>
  </DocPage>
)
