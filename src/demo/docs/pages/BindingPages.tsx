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
import * as ex from '../examples/BindingExamples'

const raw: string = require('!!raw-loader!../examples/BindingExamples.tsx').default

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

const Table: React.FC<{ head: string[]; rows: React.ReactNode[][] }> = ({ head, rows }) => (
  <div className='overflow-x-auto rounded-panel border border-border'>
    <table className='w-full border-collapse text-sm'>
      <thead>
        <tr className='bg-surface-sunken text-left'>
          {head.map((h) => (
            <th key={h} className='border-b border-border px-3 py-2 font-semibold'>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className='border-b border-border last:border-b-0 align-top'>
            {r.map((c, j) => (
              <td key={j} className='px-3 py-2'>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

// ================================================================== guide

const moduleCode = `import React, { useMemo } from 'react'
import { IWidget } from 'ushell-modulebase'
import { DataSourceTable } from 'ushell-common-components'

// the widget of a use case: the shell gives the WidgetHost - it is the data store of the module
// (FuseDataStore declared in module.json, tokens handled by the shell)
const CustomerList: React.FC<{ inputData: IWidget }> = ({ inputData }) => {
  const host = inputData.widgetHost
  const customers = useMemo(() => host.tryGetDataSource('Customer'), [host])
  return (
    <DataSourceTable
      dataSource={customers}
      dataSourceManager={host}
      onRowOpen={(customer) => host.fireEvent('crm.OpenCustomer', customer)}
    />
  )
}`

const standaloneCode = `import { FuseDataStore, DataSourceTable } from 'ushell-common-components'

// outside of the shell: the data store reads the schema from the repository (GetSchemaRoot)
// and creates one IDataSource per entity
const dataStore = new FuseDataStore('https://crm.example.com/api/', '{0}', () => getToken())
await dataStore.init()

<DataSourceTable dataSource={dataStore.tryGetDataSource('Customer')} dataSourceManager={dataStore} />`

export const BindingGuidePage = () => (
  <DocPage
    title='Bind a FUSE-fx repository'
    status='new'
    lead='From a FUSE-fx repository to a complete table in one line: the entity schema brings columns, types, labels, known values and lookups; paging, sorting, counting, filters and search run on the server.'
    imports={['DataSourceTable', 'useDataSourceTable']}
  >
    <Section title='How it fits together'>
      <Prose>
        <ul>
          <li>
            <b>Repository</b> (backend, FUSE-fx.RepositoryContract): GetEntities, Count,
            GetEntityRefs, GetEntitiesBySearchExpression, GetCapabilities - one per entity, served
            by UJMW.
          </li>
          <li>
            <b>IDataSource</b> (ushell-modulebase): the client of one repository -{' '}
            <InlineCode>getRecords</InlineCode>, <InlineCode>getEntityRefs</InlineCode>,{' '}
            <InlineCode>count</InlineCode>, <InlineCode>getCapabilities</InlineCode>,{' '}
            <InlineCode>getRecordsBySearchExpression</InlineCode> and its{' '}
            <InlineCode>entitySchema</InlineCode>.
          </li>
          <li>
            <b>IDataSourceManager</b>: finds the data source of an entity - the WidgetHost in a
            module, a <InlineCode>FuseDataStore</InlineCode> stand-alone, a{' '}
            <InlineCode>LocalStoreDataSourceManager</InlineCode> in tests and in these docs. The
            table needs it for the labels of referenced records.
          </li>
          <li>
            <b>DataSourceTable</b>: reads the schema, builds the columns, asks the data source for
            exactly one page and shows it.
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='In a module'>
      <CodeBlock code={moduleCode} />
    </Section>
    <Section title='Without the shell'>
      <CodeBlock code={standaloneCode} />
    </Section>
    <Section title='What comes from the schema'>
      <Table
        head={['Schema', 'Table']}
        rows={[
          [
            <InlineCode>field.type</InlineCode>,
            'column type: String → text, Int32/Int64 → integer, Decimal → decimal, DateTime → datetime, Boolean → yes/no, Guid → guid',
          ],
          [<InlineCode>identityLabel</InlineCode>, 'first column, used in the search'],
          [<InlineCode>systemInternal</InlineCode>, 'not shown'],
          [
            <InlineCode>knownValueRangeName</InlineCode>,
            'labels instead of values, a checklist filter',
          ],
          [
            <InlineCode>relation (isLookupRelation)</InlineCode>,
            'the foreign key shows the label of the referenced record (one GetEntityRefs per page), a lookup filter that searches the referenced entity',
          ],
          [
            <InlineCode>filterable = Substring (2)</InlineCode>,
            'searched by the search field (otherwise: identity label and indexed strings)',
          ],
          [<InlineCode>required</InlineCode>, 'no "empty" condition in the filter'],
          [<InlineCode>primary key</InlineCode>, 'row id (selection, open); a guid key is hidden'],
          [
            <InlineCode>EntityLayout</InlineCode>,
            'tableFields (order), displayLabel, dropdownStaticEntries',
          ],
        ]}
      />
    </Section>
    <Section title='Live: the demo database'>
      <Prose>
        <p>
          The examples of this section use a local database in the browser (64 customers, 5
          countries). It implements the same interfaces as a FUSE-fx repository; the table does not
          see the difference.
        </p>
      </Prose>
      <E
        name='DataSourceTableBasic'
        title='One line'
        description='dataSource and dataSourceManager - everything else comes from the schema.'
      />
      <E
        name='ColumnsFromSchemaExample'
        title='The generated columns'
        description='type, filter kind and lookup of every column of Customer.'
      />
    </Section>
    <Callout title='Capabilities'>
      <p>
        <InlineCode>getCapabilities()</InlineCode> tells what the repository can do. The table uses{' '}
        <InlineCode>supportsSearchExpressions</InlineCode> for the search; commands (add, delete,
        mass update) should check <InlineCode>canAdd</InlineCode>,{' '}
        <InlineCode>canDelete</InlineCode>, <InlineCode>supportsMassupdate</InlineCode>. All members
        are optional - older data sources work unchanged.
      </p>
    </Callout>
  </DocPage>
)

// ================================================================== DataSourceTable

export const DataSourceTablePage = () => (
  <DocPage
    title='DataSourceTable'
    status='new'
    lead='A DataTable bound to an IDataSource: columns from the schema, server paging, sorting and counting, column filters as FUSE expressions, search, filter chips, fixed filters. Every DataTable prop (selection, row actions, density, stored settings ...) can be passed.'
    imports={['DataSourceTable']}
  >
    <Section title='Basics'>
      <E
        name='DataSourceTableBasic'
        title='Basic'
        description='server paging and sorting, lookup labels (Country), known values (Segment), filters in every header.'
      />
      <E
        name='DataSourceTableSchemaOnly'
        title='Without data source manager'
        description='no manager: lookup keys are shown as they are and lookups cannot be filtered; known values need schemaRoot.'
      />
    </Section>
    <Section title='Columns'>
      <E
        name='DataSourceTableLayout'
        title='Layout'
        description='an EntityLayout: tableFields order, displayLabel.'
      />
      <E
        name='DataSourceTableIncludeExclude'
        title='include / exclude'
        description='only some fields (in this order), or all but some.'
      />
      <E
        name='DataSourceTableColumns'
        title='Own columns (list)'
        description='same key: overrides the generated column; new key: an extra column.'
      />
      <E
        name='DataSourceTableColumnsFunction'
        title='Own columns (function)'
        description='gets the generated columns: reorder, pin, remove.'
      />
    </Section>
    <Section title='Filtering and search'>
      <E
        name='DataSourceTableFixedFilter'
        title='Fixed filter'
        description='filter: always applied with AND, not visible as chip (parent record, permissions, "only active").'
      />
      <E
        name='DataSourceTableDefaultFilters'
        title='Initial column filters and sorting'
        description='defaultFilters: visible as chips, the user can change them.'
      />
      <E
        name='DataSourceTableSearch'
        title='Search'
        description="the search text becomes 'contains' on the search fields (OR); with searchMode 'backend' the repository search is used."
      />
      <Prose>
        <p>
          Open the funnel of a column: text columns have an operator (contains, starts with, ends
          with, equals, does not equal), numbers and dates a range, yes/no and known values a
          choice, lookups a search in the referenced entity. Every filter offers "empty" / "not
          empty" unless the field is required.
        </p>
      </Prose>
    </Section>
    <Section title='Data volume'>
      <E
        name='DataSourceTableClientSide'
        title='clientSide'
        description='loads all records once; sorting and paging in the browser - for small lists only.'
      />
      <E
        name='DataSourceTableNoToolbar'
        title='Plain'
        description='no search, no chips, no filters, no column chooser, no paging.'
      />
    </Section>
    <Section title='Interaction'>
      <E
        name='DataSourceTableSelection'
        title='Selection'
        description='the row id is the primary key of the schema.'
      />
      <E
        name='DataSourceTableCommands'
        title='Commands, row actions, open'
        description='toolbar gets the state (reload, records, expression); rowActions and onRowOpen as in DataTable.'
      />
      <E
        name='DataSourceTableDensity'
        title='Density, stripes, stored settings'
        description='storageKey keeps width, order and visibility of the columns.'
      />
    </Section>
    <Section title='States'>
      <E
        name='DataSourceTableStates'
        title='Loading, empty, error, no data source'
        description='the error of the data source is shown in the table.'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'dataSource',
            type: 'IDataSource | null',
            description: 'the data source; null: empty table',
          },
          {
            name: 'dataSourceManager',
            type: 'IDataSourceManagerWidget',
            description:
              'lookups (labels, filters) and the schema root - the WidgetHost or the data store',
          },
          {
            name: 'schemaRoot',
            type: 'SchemaRoot',
            description: 'relations and known values (default: from dataSourceManager)',
          },
          {
            name: 'layout',
            type: 'EntityLayout | LayoutDescriptionRoot',
            description: 'tableFields, displayLabel, dropdownStaticEntries',
          },
          {
            name: 'include / exclude',
            type: 'string[]',
            description: 'fields to show / to leave out',
          },
          {
            name: 'columns',
            type: 'Partial<SchemaColumn>[] | (generated) => SchemaColumn[]',
            description: 'overrides and extra columns',
          },
          { name: 'filter', type: 'LogicalExpression', description: 'fixed filter (AND)' },
          {
            name: 'defaultFilters',
            type: '{ [key]: ColumnFilterValue }',
            description: 'initial column filters',
          },
          { name: 'defaultSorting', type: 'DataTableSort[]', description: 'initial sorting' },
          { name: 'defaultPageSize', type: 'number', default: '20', description: 'rows per page' },
          { name: 'search', type: 'string', description: 'controlled search text' },
          {
            name: 'searchMode',
            type: "'auto' | 'filter' | 'backend'",
            default: "'auto'",
            description:
              "'filter': contains on the search fields (combinable); 'backend': repository search (alone); 'auto': backend when supported and nothing else filters",
          },
          { name: 'onSearchChange', type: '(text) => void', description: 'search text changed' },
          { name: 'showSearch', type: 'boolean', default: 'true', description: 'search field' },
          {
            name: 'searchPlaceholder',
            type: 'string',
            default: "'Search'",
            description: 'placeholder of the search field',
          },
          {
            name: 'showFilterChips',
            type: 'boolean',
            default: 'true',
            description: 'chips of the column filters',
          },
          {
            name: 'filterable',
            type: 'boolean',
            default: 'true',
            description: 'filter buttons in the headers',
          },
          {
            name: 'clientSide',
            type: 'boolean',
            default: 'false',
            description: 'load all, sort and page in the browser',
          },
          { name: 'reloadKey', type: 'unknown', description: 'a new value reloads' },
          {
            name: 'toolbar',
            type: 'ReactNode | (state) => ReactNode',
            description: 'commands left of the search',
          },
          {
            name: 'onStateChange',
            type: '(state) => void',
            description: 'the state of the hook (reload, filters, expression ...)',
          },
          {
            name: '...',
            type: 'DataTableProps',
            description:
              'selection, rowActions, onRowOpen, density, striped, storageKey, columnChooser (default true) ...',
          },
        ]}
      />
    </Section>
    <Guidelines
      dos={[
        'Pass the dataSourceManager - without it lookups show keys.',
        'Use filter for what the user must not change, defaultFilters for a sensible start.',
        'Mark the fields worth searching with filterable = Substring in the model.',
        'Give the table a storageKey when users work with it daily.',
      ]}
      donts={[
        'Do not use clientSide for repositories that can grow.',
        'Do not filter the records of a page in the browser - the total and the paging would be wrong.',
        'Do not build FUSE expressions by hand for column filters - use the ColumnFilterValue helpers.',
      ]}
    />
  </DocPage>
)

// ================================================================== hook

export const UseDataSourceTablePage = () => (
  <DocPage
    title='useDataSourceTable'
    status='new'
    lead='The binding of DataSourceTable as a hook: for own layouts around a DataTable - own filter bars, a count in the header, cards instead of rows.'
    imports={['useDataSourceTable', 'DataTable']}
  >
    <Section title='Examples'>
      <E
        name='UseDataSourceTableHook'
        title='Own filter bar'
        description='setFilter / filters, total, expression - the table gets tableProps.'
      />
      <E
        name='ColumnsFromSchemaExample'
        title='Generated columns'
        description='columns of the schema, e.g. for an own view.'
      />
    </Section>
    <Section title='Result'>
      <PropsTable
        title='DataSourceTableState'
        rows={[
          {
            name: 'tableProps',
            type: 'Partial<DataTableProps>',
            description:
              'spread into a DataTable: records, columns, total, sorting, paging, loading, error, getRowId',
          },
          {
            name: 'columns',
            type: 'SchemaColumn[]',
            description: 'the columns (with filter buttons)',
          },
          {
            name: 'records / total',
            type: 'T[] / number',
            description: 'the current page and the total count',
          },
          {
            name: 'loading / error',
            type: 'boolean / unknown',
            description: 'state of the last request',
          },
          { name: 'reload', type: '() => void', description: 'loads the page again' },
          { name: 'search / setSearch', type: 'string', description: 'search text' },
          {
            name: 'filters / setFilter / clearFilters',
            type: '{ [key]: ColumnFilterValue }',
            description: 'column filters',
          },
          {
            name: 'activeFilters',
            type: 'ActiveColumnFilter[]',
            description: 'label and description of every set filter (chips)',
          },
          {
            name: 'expression',
            type: 'LogicalExpression',
            description: 'what is sent to the data source',
          },
          {
            name: 'usesBackendSearch',
            type: 'boolean',
            description: 'the repository search is used',
          },
          {
            name: 'capabilities',
            type: 'IDataSourceCapabilities',
            description: 'result of getCapabilities',
          },
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== operators

export const FilterOperatorsPage = () => (
  <DocPage
    title='Filters and FUSE operators'
    status='new'
    lead='How column filters become FUSE-fx expressions - and how to build them yourself with columnFilterToExpression and combineExpressions.'
    imports={[
      'columnFilterToExpression',
      'columnFiltersToExpression',
      'combineExpressions',
      'ColumnFilterValue',
    ]}
  >
    <Section title='Operators (FUSE-fx.RepositoryContract)'>
      <Table
        head={['Operator', 'Numbers, dates', 'Strings']}
        rows={[
          [<InlineCode>==</InlineCode>, 'equal', 'equal'],
          [<InlineCode>!=</InlineCode>, 'not equal', 'not equal'],
          [<InlineCode>{'<'}</InlineCode>, 'less than', 'less than (ordinal)'],
          [
            <InlineCode>{'<='}</InlineCode>,
            'less or equal',
            'the field is contained in the value (SubstringOf)',
          ],
          [<InlineCode>{'>'}</InlineCode>, 'greater than', 'greater than (ordinal)'],
          [
            <InlineCode>{'>='}</InlineCode>,
            'greater or equal',
            'the field contains the value (Contains)',
          ],
          [<InlineCode>|*</InlineCode>, '-', 'starts with'],
          [<InlineCode>*|</InlineCode>, '-', 'ends with'],
          [<InlineCode>in</InlineCode>, 'one of (JSON array)', 'one of (JSON array)'],
        ]}
      />
      <Callout tone='warning' title='Strict combination'>
        <p>
          Predicates of one expression are combined with <InlineCode>matchAll</InlineCode> (AND or
          OR), sub trees too. Two predicates on the same field are not an OR - build a sub tree with{' '}
          <InlineCode>matchAll: false</InlineCode>. A repository must reject what it cannot
          evaluate; a predicate is never dropped.
        </p>
      </Callout>
    </Section>
    <Section title='Column filters'>
      <Table
        head={['ColumnFilterValue', 'Expression']}
        rows={[
          [
            <InlineCode>{"{ kind: 'text', operator: 'contains', value: 'an' }"}</InlineCode>,
            <InlineCode>{'Name >= "an"'}</InlineCode>,
          ],
          [
            <InlineCode>{"{ kind: 'text', operator: 'startsWith' | 'endsWith' }"}</InlineCode>,
            <InlineCode>{'|*  /  *|'}</InlineCode>,
          ],
          [
            <InlineCode>{"{ kind: 'text', operator: 'equals' | 'notEquals' }"}</InlineCode>,
            <InlineCode>{'==  /  !='}</InlineCode>,
          ],
          [
            <InlineCode>{"{ kind: 'range', from: 10, to: 20 }"}</InlineCode>,
            <InlineCode>{'Age >= 10 AND Age <= 20'}</InlineCode>,
          ],
          [
            <InlineCode>{"{ kind: 'range', to: '2026-12-31' } (date)"}</InlineCode>,
            <InlineCode>{'Day < "2027-01-01"  (the whole day)'}</InlineCode>,
          ],
          [
            <InlineCode>{"{ kind: 'choice', values: [1] }"}</InlineCode>,
            <InlineCode>{'Kind == 1'}</InlineCode>,
          ],
          [
            <InlineCode>{"{ kind: 'choice', values: [1, 2] }"}</InlineCode>,
            <InlineCode>{'Kind in [1,2]'}</InlineCode>,
          ],
          [
            <InlineCode>{"{ kind: 'choice', values: [1, null] }"}</InlineCode>,
            <InlineCode>{'(Kind == 1 OR Kind == null)'}</InlineCode>,
          ],
          [
            <InlineCode>{"{ kind: 'empty' } / { kind: 'notEmpty' }"}</InlineCode>,
            <InlineCode>{'== null  /  != null'}</InlineCode>,
          ],
        ]}
      />
      <Prose>
        <p>
          <InlineCode>columnFiltersToExpression(filters, columns)</InlineCode> combines the filters
          of several columns with AND (one sub tree per column);{' '}
          <InlineCode>combineExpressions([a, b])</InlineCode> joins any expressions with AND and
          skips empty ones. Values are serialized as JSON.
        </p>
      </Prose>
      <CodeBlock
        code={`const expression = combineExpressions([
  fixedFilter,
  columnFilterToExpression('Revenue', { kind: 'range', from: 1000 }, 'number'),
  columnFilterToExpression('Segment', { kind: 'choice', values: [3, 4] }),
])
dataSource.getRecords(expression, { pageNumber: 1, pageSize: 20 }, [{ fieldName: 'Name', descending: false }])`}
      />
    </Section>
  </DocPage>
)
