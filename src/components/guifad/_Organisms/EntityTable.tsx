import React, { useEffect, useMemo, useRef, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import { EntitySchema } from 'fusefx-modeldescription'
import { LogicalExpression, SortingField } from 'fusefx-repositorycontract'
import { TableColors, TableColumn, densityOfRowHeight, formatCellValue, legacyColumnsToDataTable } from './Table'
import { getParentFilter } from '../../../data/DataSourceService'
import { EntitySchemaService } from '../../../data/EntitySchemaService'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'
import EntityFormModal from './EntityFormModal'
import { LayoutDescriptionRoot } from '../../../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { exportTableToCsv, exportTableToTsv, exportToCsv, exportToTsv, saveFile } from '../../../utils/IoUtils'
import { confirmDialog } from '../../../controls/confirmDialog'
import { showToast } from '../../../controls/Toast'
import IconButton from '../../../controls/IconButton'
import MenuButton from '../../../controls/MenuButton'
import DataSourceTable from '../../../binding/DataSourceTable'
import { DataSourceTableState } from '../../../binding/useDataSourceTable'
import { SchemaColumn } from '../../../binding/schemaColumns'
import { combineExpressions } from '../../../binding/columnFilters'
import { DataTableRowId } from '../../../controls/dataTableModel'

/**
 * The table of guifad: `DataSourceTable` (FUSE binding, column filters, AND / OR filters as chips,
 * saved filters, search, column chooser) plus the record commands of guifad (new, copy, delete,
 * export), the parent filter and the record form. The props are the ones of the former EntityTable.
 */

// ---------------------------------------------------------------- the filters of the former table
const FILTER_STORAGE_KEY = 'filterByEntityName'

function loadStoredFilters(): { [entityName: string]: LogicalExpression[] } {
  try {
    const json: string | null = localStorage.getItem(FILTER_STORAGE_KEY)
    if (!json) return {}
    const result: any = JSON.parse(json)
    return result && typeof result == 'object' && !Array.isArray(result) ? result : {}
  } catch (error) {
    console.warn('Invalid filterByEntityName in localStorage', error)
    return {}
  }
}

/** true, if the expression was created by the former universal search (it is the search field now) */
function isUniversalSearchExpression(e: LogicalExpression, entitySchema: EntitySchema): boolean {
  if (!e || e.matchAll !== false || (e.subTree && e.subTree.length > 0)) return false
  if (!e.predicates || e.predicates.length == 0) return false
  try {
    const reference: LogicalExpression | null = EntitySchemaService.getUniversalSearchExpression(
      entitySchema,
      e.predicates[0].valueSerialized,
    )
    return !!reference && JSON.stringify(reference.predicates) == JSON.stringify(e.predicates)
  } catch {
    return false
  }
}

function storedFiltersOf(entitySchema: EntitySchema): LogicalExpression[] {
  const list: any = loadStoredFilters()[entitySchema.name]
  return Array.isArray(list)
    ? list.filter((e: any) => e && typeof e == 'object' && !isUniversalSearchExpression(e, entitySchema))
    : []
}

function storeFilters(entityName: string, filters: LogicalExpression[]): void {
  try {
    const all = loadStoredFilters()
    if (filters.length == 0) delete all[entityName]
    else all[entityName] = filters
    localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(all))
  } catch {
    // storage full or blocked: the filters are not remembered
  }
}

function getParentSignature(parentSchema: EntitySchema | undefined, parent: any): string {
  if (parent === undefined || parent === null) return ''
  try {
    const key: any = parentSchema ? EntitySchemaService.getPrimaryKey(parentSchema, parent) : parent
    return (parentSchema?.name ?? '') + ':' + JSON.stringify(key ?? parent)
  } catch {
    return '?'
  }
}

function findEntityLayout(
  layoutDescription: LayoutDescriptionRoot | undefined,
  entityName: string,
): EntityLayout | undefined {
  return layoutDescription?.entityLayouts?.find((el) => el.entityName == entityName)
}

/** the text of a cell for the table export */
function cellText(column: SchemaColumn, value: any, lookupLabel?: string): string {
  if (value === undefined || value === null) return ''
  if (lookupLabel !== undefined) return lookupLabel
  const choice = column.choices?.find((c) => c.value === value || String(c.value) == String(value))
  if (choice) return choice.label
  const text: any = formatCellValue(value, column.fieldSchema?.type)
  return typeof text == 'string' ? text : String(text)
}

// ---------------------------------------------------------------- icons
const icon = (d: string) => (
  <svg viewBox='0 0 16 16' className='h-4 w-4' fill='none' stroke='currentColor' strokeWidth='1.5' aria-hidden='true'>
    <path d={d} strokeLinecap='round' strokeLinejoin='round' />
  </svg>
)
const ONLY_ONE = 'Only 1 item allowed here.'
const PlusIcon = () => icon('M8 3v10M3 8h10')
const CopyIcon = () => icon('M5.5 5.5h7v7h-7zM3.5 10.5v-7h7')
const DeleteIcon = () => icon('M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5')
const ExportIcon = () => icon('M8 2.5v7M5 6.5l3 3 3-3M3 11v2.5h10V11')
const ParentIcon = () => icon('M6 10L3 7l3-3M3 7h6.5a3.5 3.5 0 010 7H8')
const TreeIcon = () => icon('M3 3.5h4M5 3.5v8.5h4M5 8h4M10 8h3M10 12h3')

export interface EntityTableProps {
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
  dataSource: IDataSource
  parentSchema?: EntitySchema | undefined
  parent?: any
  layoutDescription?: LayoutDescriptionRoot
  entitySchema: EntitySchema
  className?: string
  onRecordEnter?: (r: any) => void
  onSelectedRecordsChange?: (selectedRecords: any[]) => void
  selectedRecord?: any | null
  /** insert by the host (e.g. guifad details); with several dataSourcesForm: the chosen type */
  onCreateRecord?: (dataSource?: IDataSource) => void
  /**
   * GuiFAD: 'row' (default) - click selects and makes the row current, Shift / Ctrl multi-select, ↑ ↓ move,
   * no checkboxes; 'checkbox' - a checkbox column
   */
  selectionStyle?: 'row' | 'checkbox'
  /** at most this many records (1:1 / 1:0..1 = 1): insert is disabled when reached */
  maxRecords?: number
  /** @deprecated ignored (the look decides) */
  classNameBgToolbar?: string
  enableCrud?: boolean
  enableParentFilter?: boolean
  /** controlled parent filter (default: own state, starts on) */
  parentFilterActive?: boolean
  onParentFilterChange?: (active: boolean) => void
  /** the records of the current page whenever they change (e.g. for a navigation stack) */
  onRecordsLoaded?: (records: any[]) => void
  enableQueryEditor?: boolean
  enableSearch?: boolean
  formStyleType?: number
  formLabelPosition?: 'left' | 'top'
  rowHeight?: number
  customColumns?: TableColumn[]
  reloadTriggerObject?: any
  isParent?: (c: any, p: any) => boolean
  onRecordsChanged?: () => void
  /** @deprecated ignored (the look decides) */
  tableColors?: TableColors
  minWidthInput?: number
  pageSizes?: number[]
  toolbarItems?: any
}

const EntityTable: React.FC<EntityTableProps> = (props) => (
  <EntityTable1 {...props} dataSourcesForm={null}></EntityTable1>
)

export const EntityTable1: React.FC<
  Omit<EntityTableProps, 'entitySchema'> & {
    /** data sources of the record form (default: the data source of the table) */
    dataSourcesForm: IDataSource[] | null
    entitySchema?: EntitySchema
  }
> = ({
  dataSourceManagerForNavigations,
  dataSource,
  dataSourcesForm,
  parentSchema,
  parent,
  className,
  onRecordEnter,
  onSelectedRecordsChange,
  selectedRecord,
  onCreateRecord,
  selectionStyle = 'row',
  maxRecords,
  layoutDescription,
  enableCrud = true,
  enableParentFilter = true,
  parentFilterActive,
  onParentFilterChange,
  onRecordsLoaded,
  enableQueryEditor = true,
  formStyleType,
  formLabelPosition = 'top',
  enableSearch = true,
  rowHeight = 1,
  customColumns = [],
  reloadTriggerObject,
  isParent,
  onRecordsChanged,
  minWidthInput,
  pageSizes = [10, 20, 50],
  toolbarItems,
}) => {
  const entitySchema: EntitySchema = dataSource.entitySchema!
  const entityName: string = entitySchema.name
  const stateRef = useRef<DataSourceTableState | null>(null)

  // ---------------------------------------------------------------- selection
  const getKey = (r: any): DataTableRowId | null => {
    try {
      const key: any = EntitySchemaService.getPrimaryKey(entitySchema, r)
      if (key === undefined || key === null) return null
      return typeof key == 'object' ? JSON.stringify(key) : key
    } catch {
      return null
    }
  }
  const [selectedRecords, setSelectedRecords] = useState<any[]>(selectedRecord ? [selectedRecord] : [])
  const selectedSignature: string = selectedRecord ? String(getKey(selectedRecord)) : ''
  useEffect(() => {
    // a host without current record (e.g. guifad during a multi-selection) keeps the selection
    if (selectedRecord) setSelectedRecords([selectedRecord])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSignature])
  const selectedIds: DataTableRowId[] = selectedRecords
    .map(getKey)
    .filter((k): k is DataTableRowId => k !== null)
  const changeSelection = (records: any[]) => {
    setSelectedRecords(records)
    onSelectedRecordsChange?.(records)
  }

  // ---------------------------------------------------------------- parent filter
  const [ownParentFilter, setOwnParentFilter] = useState(true)
  const useParentFilter: boolean = parentFilterActive ?? ownParentFilter
  const setUseParentFilter = (update: (active: boolean) => boolean) => {
    const next: boolean = update(useParentFilter)
    if (parentFilterActive === undefined) setOwnParentFilter(next)
    onParentFilterChange?.(next)
  }
  const parentSignature: string = getParentSignature(parentSchema, parent)
  const parentFilter: LogicalExpression | null = useMemo(() => {
    if (!useParentFilter || !dataSourceManagerForNavigations || !parentSchema || !parent) return null
    try {
      return getParentFilter(dataSourceManagerForNavigations.getSchemaRoot(), parentSchema, entitySchema, parent)
    } catch (error) {
      console.warn('EntityTable: no parent filter', error)
      return null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useParentFilter, dataSourceManagerForNavigations, parentSignature, entitySchema])

  // ---------------------------------------------------------------- custom columns
  // their own filters (renderFilter gives LogicalExpressions) are part of the fixed filter
  const [customFilters, setCustomFilters] = useState<{ [fieldName: string]: LogicalExpression }>({})
  const customTableColumns = useMemo(
    () =>
      legacyColumnsToDataTable(customColumns, {
        serverSorting: true,
        filtering: true,
        filterByColumn: customFilters,
        onColumnFilterChange: (f, c) =>
          setCustomFilters((current) => {
            const next = { ...current }
            if (f) next[c.fieldName] = f
            else delete next[c.fieldName]
            return next
          }),
        availableRecords: () => stateRef.current?.records ?? [],
      }),
    [customColumns, customFilters],
  )
  const entityLayout: EntityLayout | undefined = findEntityLayout(layoutDescription, entityName)
  const columns = useMemo(
    () =>
      (generated: SchemaColumn[]): SchemaColumn[] => {
        const own: SchemaColumn[] = customTableColumns.map((c, i) => ({
          ...c,
          fieldName: customColumns[i].fieldName,
          // a custom column with the key of a field replaces the generated one
        }))
        const all: SchemaColumn[] = [
          ...generated.map((g) => own.find((o) => o.key == g.key) ?? g),
          ...own.filter((o) => !generated.some((g) => g.key == o.key)),
        ]
        const tableFields: string[] | undefined = entityLayout?.tableFields
        if (!tableFields || tableFields.length == 0) return all
        // the layout decides the order; own columns not listed there are not shown (as before)
        return tableFields
          .map((tf) =>
            all.find(
              (c) =>
                c.fieldName.toLocaleLowerCase() == tf.toLocaleLowerCase() ||
                c.key.toLocaleLowerCase() == tf.toLocaleLowerCase(),
            ),
          )
          .filter((c): c is SchemaColumn => !!c)
      },
    [customTableColumns, customColumns, entityLayout],
  )

  const fixedFilter: LogicalExpression | null =
    combineExpressions([parentFilter, ...Object.values(customFilters)]) ?? null

  // ---------------------------------------------------------------- reload from outside
  const [reloadCounter, setReloadCounter] = useState(0)
  const lastTrigger = useRef(reloadTriggerObject)
  useEffect(() => {
    if (lastTrigger.current === reloadTriggerObject) return
    lastTrigger.current = reloadTriggerObject
    setReloadCounter((c) => c + 1)
  }, [reloadTriggerObject])
  const reload = () => stateRef.current?.reload()

  // ---------------------------------------------------------------- filters remembered per entity
  const defaultAdvancedFilters: LogicalExpression[] = useMemo(
    () => storedFiltersOf(entitySchema),
    [entitySchema],
  )
  const emittedRecords = useRef<any[] | null>(null)
  const onStateChange = (state: DataSourceTableState) => {
    const previous: DataSourceTableState | null = stateRef.current
    stateRef.current = state
    if (!state.loading && !state.error) setTotal(state.total)
    if (previous && previous.advancedFilters !== state.advancedFilters) {
      storeFilters(entityName, state.advancedFilters)
    }
    if (onRecordsLoaded && !state.loading && emittedRecords.current !== state.records) {
      emittedRecords.current = state.records
      onRecordsLoaded(state.records as any[])
    }
  }

  // ---------------------------------------------------------------- form
  const [detailsVisible, setDetailsVisible] = useState(false)
  const [isCreation, setIsCreation] = useState(false)
  const [formEntity, setFormEntity] = useState<any>(null)
  const [formDataSources, setFormDataSources] = useState<IDataSource[] | null>(null)
  const createEntity = (): any =>
    dataSourcesForm && dataSourcesForm.length > 0
      ? dataSourcesForm[0].entityFactoryMethod()
      : dataSource.entityFactoryMethod()
  const addRecord = (type?: IDataSource) => {
    if (onCreateRecord) {
      onCreateRecord(type)
      return
    }
    setFormDataSources(type ? [type] : null)
    setFormEntity(type ? type.entityFactoryMethod() : createEntity())
    setIsCreation(true)
    setDetailsVisible(true)
  }
  // GuiFAD: when the type must be chosen first, the insert button opens the types
  const insertTypes: IDataSource[] = dataSourcesForm && dataSourcesForm.length > 1 ? dataSourcesForm : []
  const [total, setTotal] = useState<number | null>(null)
  const insertBlocked: boolean = maxRecords !== undefined && total !== null && total >= maxRecords
  const openDetails = (record: any) => {
    setFormEntity(record ?? createEntity())
    setIsCreation(false)
    setDetailsVisible(true)
  }

  // ---------------------------------------------------------------- per entity: reset
  const [stateEntityName, setStateEntityName] = useState(entityName)
  if (stateEntityName !== entityName) {
    setStateEntityName(entityName)
    setSelectedRecords(selectedRecord ? [selectedRecord] : [])
    setCustomFilters({})
    setDetailsVisible(false)
  }

  // ---------------------------------------------------------------- commands
  const deleteRecords = () => {
    const toDelete: any[] = selectedRecords
    if (toDelete.length == 0) return
    confirmDialog({
      title: 'Delete records',
      message:
        toDelete.length == 1
          ? 'Are you sure you want to delete the selected record?'
          : `Are you sure you want to delete the ${toDelete.length} selected records?`,
      confirmLabel: 'Delete',
      danger: true,
    }).then((confirmed: boolean) => {
      if (!confirmed) return
      Promise.resolve()
        .then(() => dataSource.entityDeleteMethod(toDelete))
        .then((r: any) => {
          changeSelection([])
          reload()
          onRecordsChanged?.()
          if (r === true) showToast({ message: 'Deletion successful', level: 'success' })
          else showToast({ message: 'Not all of the selected records could be deleted', level: 'warning' })
        })
        .catch((ex: any) => {
          reload()
          showToast({ title: 'Deletion failed', message: `${ex?.message ?? ex}`, level: 'danger' })
        })
    })
  }

  const cloneRecord = () => {
    if (selectedRecords.length != 1) return
    const cloned: any = EntitySchemaService.clone(selectedRecords[0], entitySchema)
    Promise.resolve()
      .then(() => dataSource.entityInsertMethod(cloned))
      .then(() => {
        onRecordsChanged?.()
        reload()
      })
      .catch((ex: any) =>
        showToast({ title: 'Copying the record failed', message: `${ex?.message ?? ex}`, level: 'danger' }),
      )
  }

  const exportData = (kind: 'raw' | 'table', format: 'csv' | 'tsv') => {
    const state: DataSourceTableState | null = stateRef.current
    if (!state) return
    const filter: LogicalExpression = state.expression ?? new LogicalExpression()
    const sorting: SortingField[] = (state.tableProps.sorting ?? []).map((s) => ({
      fieldName: state.columns.find((c) => c.key == s.key)?.fieldName ?? s.key,
      descending: s.descending,
    }))
    let result: Promise<Blob>
    if (kind == 'raw') {
      result = format == 'csv' ? exportToCsv(dataSource, filter, sorting) : exportToTsv(dataSource, filter, sorting)
    } else {
      const visible: SchemaColumn[] = state.columns
      const tableColumns: TableColumn[] = visible.map((c) => {
        const custom: TableColumn | undefined = customColumns.find((cc) => cc.key == c.key)
        return (
          custom ?? {
            key: c.key,
            label: c.headerText ?? (typeof c.header == 'string' ? c.header : c.key),
            fieldName: c.fieldName,
            fieldType: c.fieldSchema?.type ?? 'string',
            onRenderCell: (v: any) => cellText(c, v),
          }
        )
      })
      result =
        format == 'csv'
          ? exportTableToCsv(dataSource, filter, sorting, tableColumns)
          : exportTableToTsv(dataSource, filter, sorting, tableColumns)
    }
    result
      .then((b) => saveFile(b))
      .catch((ex: any) =>
        showToast({ title: 'Export failed', message: `${ex?.message ?? ex}`, level: 'danger' }),
      )
  }

  // ---------------------------------------------------------------- tree
  const [showTree, setShowTree] = useState(true)

  const toolbar = (
    <div className='flex items-center gap-1'>
      {enableCrud && (
        <>
          {insertTypes.length > 0 ? (
            <MenuButton
              size='small'
              variant='subtle'
              label={<PlusIcon />}
              aria-label='New record of type'
              title={insertBlocked ? ONLY_ONE : 'New record'}
              disabled={insertBlocked}
              items={insertTypes.map((t) => ({
                label: t.entitySchema?.name ?? t.dataSourceUid,
                onClick: () => addRecord(t),
              }))}
            />
          ) : (
            <IconButton
              size='small'
              variant='subtle'
              label={insertBlocked ? ONLY_ONE : 'New record'}
              icon={<PlusIcon />}
              disabled={insertBlocked}
              onClick={() => addRecord()}
            />
          )}
          <IconButton
            size='small'
            variant='subtle'
            label='Copy record'
            icon={<CopyIcon />}
            disabled={selectedRecords.length != 1}
            onClick={cloneRecord}
          />
          <IconButton
            size='small'
            variant='subtle'
            label='Delete selected records'
            icon={<DeleteIcon />}
            disabled={selectedRecords.length == 0}
            onClick={deleteRecords}
          />
          <MenuButton
            size='small'
            variant='subtle'
            label=''
            aria-label='Export'
            title='Export'
            icon={<ExportIcon />}
            items={[
              { label: 'Raw data as CSV', onClick: () => exportData('raw', 'csv') },
              { label: 'Raw data as TSV', onClick: () => exportData('raw', 'tsv') },
              { label: 'Table as CSV', onClick: () => exportData('table', 'csv'), separatorBefore: true },
              { label: 'Table as TSV', onClick: () => exportData('table', 'tsv') },
            ]}
          />
        </>
      )}
      {toolbarItems}
      {isParent && (
        <IconButton
          size='small'
          variant='subtle'
          label={showTree ? 'Show as list' : 'Show as tree'}
          icon={<TreeIcon />}
          pressed={showTree}
          onClick={() => setShowTree((x) => !x)}
        />
      )}
      {enableParentFilter && parentSchema && parent && (
        <IconButton
          size='small'
          variant='subtle'
          label={useParentFilter ? 'Disable parent filter' : 'Activate parent filter'}
          icon={<ParentIcon />}
          pressed={useParentFilter}
          onClick={() => setUseParentFilter((x) => !x)}
        />
      )}
    </div>
  )

  return (
    <>
      <div className={`UShell_EntityTable flex h-full w-full flex-col overflow-hidden ${className ?? ''}`}>
        <DataSourceTable
          key={entityName}
          aria-label={entitySchema.namePlural || entitySchema.name}
          className='min-h-0 flex-1'
          dataSource={dataSource}
          dataSourceManager={dataSourceManagerForNavigations}
          layout={layoutDescription}
          columns={columns}
          filter={fixedFilter}
          reloadKey={reloadCounter}
          defaultAdvancedFilters={defaultAdvancedFilters}
          advancedFilter={enableQueryEditor}
          savedFilters={enableQueryEditor}
          showSearch={enableSearch}
          searchMode='filter'
          defaultPageSize={pageSizes.includes(50) ? 50 : pageSizes[0]}
          pageSizeOptions={pageSizes}
          storageKey={'entityTable_' + entityName}
          selectionMode='multiple'
          selectionStyle={selectionStyle}
          activeId={selectionStyle == 'row' && selectedIds.length == 1 ? selectedIds[0] : null}
          activeStyle={selectionStyle == 'row' ? 'strong' : 'subtle'}
          empty={
            <span className='text-fg-muted'>
              {maxRecords == 1 ? ONLY_ONE : 'No items exist.'}
            </span>
          }
          selectedIds={selectedIds}
          onSelectionChange={(_, selected) => changeSelection(selected)}
          onRowOpen={onRecordEnter ?? ((r) => openDetails(r))}
          density={densityOfRowHeight(rowHeight)}
          isParent={isParent}
          showTree={showTree}
          toolbar={toolbar}
          onStateChange={onStateChange}
          stickyHeader
        />
      </div>
      {detailsVisible && (
        <EntityFormModal
          dataSources={formDataSources ?? (dataSourcesForm ? dataSourcesForm : [dataSource])}
          dataSourceManager={dataSourceManagerForNavigations}
          dirty={true}
          entity={formEntity}
          onChange={() => {
            setDetailsVisible(false)
            setIsCreation(false)
            reload()
            onRecordsChanged?.()
          }}
          onCancel={() => setDetailsVisible(false)}
          entityLayouts={layoutDescription?.entityLayouts}
          readOnly={!enableCrud}
          styleType={formStyleType}
          labelPosition={formLabelPosition}
          isCreation={isCreation}
          classNameDropdownBg=''
          classNameDropdownHoverBg=''
          minWidthInput={minWidthInput}
        ></EntityFormModal>
      )}
    </>
  )
}

export default EntityTable
