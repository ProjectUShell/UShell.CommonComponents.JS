import React, { useEffect, useReducer, useRef } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IWidget } from 'ushell-modulebase'
import { ColumnFilterValue } from '../binding/columnFilters'
import DataSourceTable from '../binding/DataSourceTable'
import { DataSourceTableState } from '../binding/useDataSourceTable'
import { DataTableDensity } from '../controls/DataTable'
import { DataTableRowId, DataTableSort } from '../controls/dataTableModel'
import { MenuItem } from '../controls/MenuButton'
import {
  allowDeleteParameter,
  allowNewParameter,
  defaultValuesParameter,
  editInDialogParameter,
  entityNameParameter,
  filterParameter,
  fixedValuesParameter,
  layoutParameter,
  newRecordEvent,
  readOnlyParameter,
  recordEventArgs,
  storeNameParameter,
  titleParameter,
} from './commonParameters'
import { StandardModule } from './moduleDescription'
import { ModuleArea } from './ModuleFrame'
import { RecordModule, RecordParameters, useModuleRecords, useRecordModule } from './moduleRecords'
import {
  fireModuleEvent,
  recordArgs,
  updateUnitOfWork,
  useRecordsChanged,
  useStableValue,
  useViewState,
} from './moduleRuntime'

interface TableModuleParameters extends RecordParameters {
  entityName: string
  storeName?: string
  title?: string
  fields?: string[]
  hiddenFields?: string[]
  sorting?: DataTableSort[]
  pageSize: number
  pageSizes: number[]
  selectionMode: 'none' | 'single' | 'multiple'
  density?: DataTableDensity
  showSearch: boolean
  advancedFilter: boolean
  savedFilters: boolean
  massEdit: boolean
}

interface TableViewState {
  search: string
  sorting: DataTableSort[]
  page: number
  pageSize: number
  filters: { [column: string]: ColumnFilterValue }
  advancedFilters: LogicalExpression[]
}

const TableModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<TableModuleParameters>(widget, tableModule.parameters)
  if (m.problems) return <>{m.problems}</>
  return (
    <ModuleArea title={m.parameters.title}>
      <RecordTable
        // another entity starts with a new table
        key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName}
        {...m}
      />
    </ModuleArea>
  )
}

const RecordTable: React.FC<RecordModule<TableModuleParameters>> = ({
  parameters: p,
  dataSource,
  manager,
  widget,
}) => {
  const layout = p.layoutDescription
  const records = useModuleRecords(widget, dataSource, manager, p)
  const { schema, filter, opens, canDelete, open, remove } = records
  const table = useRef<DataSourceTableState | null>(null)
  const { initial, save: saveViewState } = useViewState<TableViewState>(widget)
  // the selection stands in the unit of work, a module around the table can change it as well
  const [, render] = useReducer((n: number) => n + 1, 0)
  const selectedKeys: DataTableRowId[] = useStableValue(
    widget.current.state.unitOfWork?.selectedKeys ?? [],
  )
  useRecordsChanged(schema.name, () => table.current?.reload())

  // other fixed records (e.g. those of another customer): the shown page does not fit any more
  const filterText: string = JSON.stringify(filter)
  const shownFilter = useRef(filterText)
  useEffect(() => {
    if (shownFilter.current == filterText) return
    shownFilter.current = filterText
    const paging = table.current?.tableProps.paging
    if (paging) table.current!.tableProps.onPagingChange?.({ ...paging, page: 1 })
  }, [filterText])

  const rowActions = (record: any): MenuItem[] => {
    const items: MenuItem[] = []
    if (opens) items.push({ label: 'Open', onClick: () => open(record) })
    if (canDelete)
      items.push({
        label: 'Delete',
        danger: true,
        separatorBefore: opens,
        onClick: () => void remove(record),
      })
    return items
  }

  const onStateChange = (state: DataSourceTableState) => {
    table.current = state
    saveViewState({
      search: state.search,
      sorting: state.tableProps.sorting ?? [],
      page: state.tableProps.paging?.page ?? 1,
      pageSize: state.tableProps.paging?.pageSize ?? p.pageSize,
      filters: state.filters,
      advancedFilters: state.advancedFilters,
    })
  }

  const onSelectionChange = (keys: DataTableRowId[], selected: any[]) => {
    updateUnitOfWork(widget.current, { selectedKeys: keys })
    render()
    const args =
      selected.length == 1
        ? recordArgs(dataSource, selected[0], layout)
        : { entityName: schema.name, key: null, label: '', record: null }
    fireModuleEvent(widget.current, 'selectionChanged', { ...args, keys })
  }

  return (
    <>
      <DataSourceTable
        aria-label={p.title || schema.namePlural || schema.name}
        dataSource={dataSource}
        dataSourceManager={manager}
        layout={layout}
        include={p.fields}
        exclude={p.hiddenFields}
        filter={filter}
        defaultSorting={initial.sorting ?? p.sorting}
        defaultPageSize={initial.pageSize ?? p.pageSize}
        defaultPage={initial.page}
        defaultSearch={initial.search}
        defaultFilters={initial.filters}
        defaultAdvancedFilters={initial.advancedFilters}
        pageSizeOptions={p.pageSizes}
        density={p.density}
        showSearch={p.showSearch}
        advancedFilter={p.advancedFilter}
        savedFilters={p.savedFilters}
        massEdit={p.massEdit && records.canUpdate && p.selectionMode == 'multiple'}
        selectionMode={p.selectionMode}
        selectionStyle={p.selectionMode == 'single' ? 'row' : undefined}
        selectedIds={selectedKeys}
        onSelectionChange={p.selectionMode == 'none' ? undefined : onSelectionChange}
        onRowOpen={opens ? open : undefined}
        rowActions={opens || canDelete ? rowActions : undefined}
        toolbar={records.newButton}
        onStateChange={onStateChange}
      />
      {records.dialog}
    </>
  )
}

export const tableModule: StandardModule = {
  widgetClass: 'table',
  title: 'Table',
  description:
    'Records of one entity with search, filters, sorting and paging. A double click opens the record: in a dialog, or with a command, for example in a new tab.',
  category: 'Records',
  icon: 'table',
  component: TableModule,
  parameters: [
    entityNameParameter,
    fixedValuesParameter,
    filterParameter,
    defaultValuesParameter,
    storeNameParameter,
    titleParameter,
    layoutParameter,
    {
      name: 'fields',
      title: 'Columns',
      type: 'fields',
      group: 'Display',
      description:
        'Only these fields, in this order. Default: tableFields of the layout, otherwise all.',
    },
    {
      name: 'hiddenFields',
      title: 'Hidden columns',
      type: 'fields',
      group: 'Display',
      description: 'Fields that never appear as column.',
    },
    {
      name: 'sorting',
      title: 'Sorting at the start',
      type: 'sorting',
      group: 'Display',
      description: 'List of { key, descending }; the user can sort differently.',
    },
    {
      name: 'pageSize',
      title: 'Rows per page',
      type: 'number',
      default: 20,
      group: 'Display',
      description: 'Number of rows at the start.',
    },
    {
      name: 'pageSizes',
      title: 'Page sizes to choose from',
      type: 'numbers',
      default: [10, 20, 50, 100],
      group: 'Display',
      description: 'The sizes the user can choose.',
    },
    {
      name: 'density',
      title: 'Row height',
      type: 'choice',
      choices: [
        { value: 'compact', label: 'Compact' },
        { value: 'normal', label: 'Normal' },
        { value: 'comfortable', label: 'Comfortable' },
      ],
      group: 'Display',
      description: 'Default: the density of the look.',
    },
    {
      name: 'selectionMode',
      title: 'Selection',
      type: 'choice',
      default: 'none',
      choices: [
        { value: 'none', label: 'None' },
        { value: 'single', label: 'One row' },
        { value: 'multiple', label: 'Several rows' },
      ],
      group: 'Behavior',
      description:
        'The selected keys stand in selectedKeys of the unit of work, for commands of the use case.',
    },
    {
      name: 'showSearch',
      title: 'Search field',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'Free text search above the table.',
    },
    {
      name: 'advancedFilter',
      title: 'Filter builder',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description: 'A "Filter" button for conditions with AND and OR.',
    },
    {
      name: 'savedFilters',
      title: 'Saved filters',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description: 'The user can store filters under a name.',
    },
    {
      name: 'massEdit',
      title: 'Edit several records',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description:
        '"Edit selected" sets the same values in several records. Needs the selection "Several rows".',
    },
    editInDialogParameter,
    allowNewParameter,
    allowDeleteParameter,
    readOnlyParameter,
  ],
  events: [
    {
      name: 'recordOpened',
      title: 'Record opened',
      description: 'Double click or Enter on a row, or "Open" in its menu.',
      args: recordEventArgs,
    },
    newRecordEvent,
    {
      name: 'selectionChanged',
      title: 'Selection changed',
      description:
        'Rows were selected or deselected. key, label and record are empty unless exactly one row is selected.',
      args: [...recordEventArgs, { name: 'keys', description: 'Keys of all selected rows.' }],
    },
  ],
  outputs: [
    {
      name: 'selectedKeys',
      title: 'Selected keys',
      description: 'List of the keys of the selected rows; the first one is selectedKeys.0.',
    },
  ],
}

export default TableModule
