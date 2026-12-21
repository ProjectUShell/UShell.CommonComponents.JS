import React, { useEffect, useMemo, useRef, useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import {
  IDataSource,
  IDataSourceCapabilities,
  IDataSourceManagerWidget,
  IWidget,
} from 'ushell-modulebase'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { ColumnFilterValue, combineExpressions } from '../binding/columnFilters'
import DataSourceTable from '../binding/DataSourceTable'
import RecordDialog from '../binding/RecordDialog'
import { createRecordOf, entityLayoutOf, fieldsFromSchema } from '../binding/schemaFields'
import { DataSourceTableState } from '../binding/useDataSourceTable'
import Button from '../controls/Button'
import { confirmDialog } from '../controls/confirmDialog'
import { DataTableDensity } from '../controls/DataTable'
import { DataTableRowId, DataTableSort } from '../controls/dataTableModel'
import { MenuItem } from '../controls/MenuButton'
import { showToast } from '../controls/Toast'
import Icon from '../icons/Icon'
import {
  entityNameParameter,
  layoutParameter,
  recordEventArgs,
  storeNameParameter,
  titleParameter,
} from './commonParameters'
import { StandardModule } from './moduleDescription'
import { ModuleArea, ModuleProblems, moduleProblems } from './ModuleFrame'
import {
  announceRecordsChanged,
  fireModuleEvent,
  recordArgs,
  recordLabelOf,
  updateUnitOfWork,
  useModuleContext,
  useRecordsChanged,
  useViewState,
  valuesToExpression,
} from './moduleRuntime'

interface TableModuleParameters {
  entityName: string
  storeName?: string
  title?: string
  layoutDescription?: LayoutDescriptionRoot
  fields?: string[]
  hiddenFields?: string[]
  fixedValues?: { [field: string]: unknown }
  filter?: LogicalExpression
  sorting?: DataTableSort[]
  defaultValues?: { [field: string]: unknown }
  pageSize: number
  pageSizes: number[]
  selectionMode: 'none' | 'single' | 'multiple'
  density?: DataTableDensity
  showSearch: boolean
  advancedFilter: boolean
  savedFilters: boolean
  massEdit: boolean
  editInDialog: boolean
  allowNew: boolean
  allowDelete: boolean
  readOnly: boolean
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
  const {
    parameters: p,
    manager,
    widget: latest,
  } = useModuleContext<TableModuleParameters>(widget, tableModule.parameters)
  const dataSource: IDataSource | null = useMemo(
    () => (p.entityName ? manager.tryGetDataSource(p.entityName, p.storeName) : null),
    [manager, p.entityName, p.storeName],
  )
  const problems = moduleProblems(widget, tableModule.parameters, dataSource, p.entityName)
  if (problems.length > 0)
    return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />
  return (
    <ModuleArea title={p.title}>
      <RecordTable
        // another entity starts with a new table
        key={dataSource!.dataSourceUid + '|' + p.entityName}
        parameters={p}
        dataSource={dataSource!}
        manager={manager}
        widget={latest}
      />
    </ModuleArea>
  )
}

const RecordTable: React.FC<{
  parameters: TableModuleParameters
  dataSource: IDataSource
  manager: IDataSourceManagerWidget
  widget: React.MutableRefObject<IWidget>
}> = ({ parameters: p, dataSource, manager, widget }) => {
  const schema = dataSource.entitySchema!
  const layout = p.layoutDescription
  const entityLabel: string = entityLayoutOf(layout, schema.name)?.displayLabel || schema.name
  const table = useRef<DataSourceTableState | null>(null)
  const [capabilities, setCapabilities] = useState<IDataSourceCapabilities>({})
  const [edited, setEdited] = useState<{ record: any; isNew: boolean } | null>(null)
  const { initial, save: saveViewState } = useViewState<TableViewState>(widget)
  const [initialSelection] = useState<DataTableRowId[]>(
    () => widget.current.state.unitOfWork?.selectedKeys ?? [],
  )
  useRecordsChanged(schema.name, () => table.current?.reload())

  const filter: LogicalExpression | null = useMemo(
    () => combineExpressions([p.filter, valuesToExpression(p.fixedValues)]) ?? null,
    [p.filter, p.fixedValues],
  )
  // other fixed records (e.g. those of another customer): the shown page does not fit any more
  const filterText: string = JSON.stringify(filter)
  const shownFilter = useRef(filterText)
  useEffect(() => {
    if (shownFilter.current == filterText) return
    shownFilter.current = filterText
    const paging = table.current?.tableProps.paging
    if (paging) table.current!.tableProps.onPagingChange?.({ ...paging, page: 1 })
  }, [filterText])

  const events: any = widget.current.state.unitOfWork?.events
  const canUpdate: boolean = !p.readOnly && capabilities.canUpdate !== false
  const canDelete: boolean = !p.readOnly && p.allowDelete && capabilities.canDelete !== false
  const opens: boolean = p.editInDialog || !!events?.recordOpened
  const creates: boolean =
    !p.readOnly &&
    p.allowNew &&
    capabilities.canAdd !== false &&
    (p.editInDialog || !!events?.newRecord)

  const open = (record: any) => {
    if (fireModuleEvent(widget.current, 'recordOpened', recordArgs(dataSource, record, layout)))
      return
    if (p.editInDialog) setEdited({ record, isNew: false })
  }
  const create = () => {
    const values = { ...p.defaultValues, ...p.fixedValues }
    if (fireModuleEvent(widget.current, 'newRecord', { entityName: schema.name, values })) return
    const fields = fieldsFromSchema(schema, {
      schemaRoot: manager.getSchemaRoot(),
      layout,
      showParentKeys: true,
    })
    setEdited({ record: createRecordOf(dataSource, fields, values), isNew: true })
  }
  const remove = async (record: any) => {
    const ok: boolean = await confirmDialog({
      title: `Delete "${recordLabelOf(schema, record, layout) || entityLabel}"?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try {
      if (((await dataSource.entityDeleteMethod([record])) as unknown) === false)
        throw new Error('The data source did not accept the change.')
      announceRecordsChanged(schema.name)
    } catch (e: any) {
      showToast({ level: 'danger', title: 'Not deleted', message: String(e?.message ?? e) })
    }
  }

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
    if (JSON.stringify(state.capabilities) != JSON.stringify(capabilities))
      setCapabilities(state.capabilities)
    saveViewState({
      search: state.search,
      sorting: state.tableProps.sorting ?? [],
      page: state.tableProps.paging?.page ?? 1,
      pageSize: state.tableProps.paging?.pageSize ?? p.pageSize,
      filters: state.filters,
      advancedFilters: state.advancedFilters,
    })
  }

  const onSelectionChange = (keys: DataTableRowId[], records: any[]) => {
    updateUnitOfWork(widget.current, { selectedKeys: keys })
    const args =
      records.length == 1
        ? recordArgs(dataSource, records[0], layout)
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
        massEdit={p.massEdit && canUpdate && p.selectionMode == 'multiple'}
        selectionMode={p.selectionMode}
        selectionStyle={p.selectionMode == 'single' ? 'row' : undefined}
        defaultSelectedIds={initialSelection}
        onSelectionChange={p.selectionMode == 'none' ? undefined : onSelectionChange}
        onRowOpen={opens ? open : undefined}
        rowActions={opens || canDelete ? rowActions : undefined}
        toolbar={
          creates ? (
            <Button size='small' variant='primary' icon={<Icon name='plus' />} onClick={create}>
              New {entityLabel}
            </Button>
          ) : undefined
        }
        onStateChange={onStateChange}
      />
      {edited && (
        <RecordDialog
          dataSource={dataSource}
          dataSourceManager={manager}
          layout={layout}
          // the parent record can be chosen, unless the table only shows the records of one parent
          showParentKeys
          exclude={Object.keys(p.fixedValues ?? {})}
          record={edited.record}
          isNew={edited.isNew}
          readOnly={!edited.isNew && !canUpdate}
          heading={
            edited.isNew
              ? `New ${entityLabel}`
              : recordLabelOf(schema, edited.record, layout) || entityLabel
          }
          canDelete={!edited.isNew && canDelete}
          onClose={(changed) => {
            setEdited(null)
            if (changed) announceRecordsChanged(schema.name)
          }}
        />
      )}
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
    {
      name: 'fixedValues',
      title: 'Fixed values',
      type: 'values',
      group: 'Data',
      perInstance: true,
      description:
        'Only records with these values are shown, new records get them. Typical: the key of the customer whose orders are shown.',
    },
    {
      name: 'filter',
      title: 'Fixed filter',
      type: 'filter',
      group: 'Data',
      description: 'Filter the user neither sees nor removes, for everything beyond equal values.',
    },
    {
      name: 'defaultValues',
      title: 'Values of new records',
      type: 'values',
      group: 'Data',
      description: 'Start values of a new record, the user can change them.',
    },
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
    {
      name: 'editInDialog',
      title: 'Dialog for records',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description:
        'Without a command for "Record opened" or "New record" a dialog with the form opens. Off: a double click does nothing then.',
    },
    {
      name: 'allowNew',
      title: 'New records',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'Shows "New" when the data source can add records.',
    },
    {
      name: 'allowDelete',
      title: 'Delete records',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'Shows "Delete" in the row menu when the data source can delete records.',
    },
    {
      name: 'readOnly',
      title: 'Read only',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description: 'No new records, no changes, no deleting.',
    },
  ],
  events: [
    {
      name: 'recordOpened',
      title: 'Record opened',
      description: 'Double click or Enter on a row, or "Open" in its menu.',
      args: recordEventArgs,
    },
    {
      name: 'newRecord',
      title: 'New record',
      description: 'Click on "New".',
      args: [
        { name: 'entityName', description: 'Entity of the table.' },
        { name: 'values', description: 'Start values: defaultValues and fixedValues together.' },
      ],
    },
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
