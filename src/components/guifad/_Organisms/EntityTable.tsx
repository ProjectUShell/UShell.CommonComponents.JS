import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import Table, { TableColors, TableColumn, formatCellValue } from './Table'
import PlusCircleIcon from '../../../_Icons/PlusCircleIcon'
import TrashIcon from '../../../_Icons/TrashIcon'
import {
  QueryClient,
  QueryClientContext,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import { EntitySchema, RelationSchema } from 'fusefx-modeldescription'
import { LogicalExpression, PagingParams, SortingField } from 'fusefx-repositorycontract'
import { getParentFilter } from '../../../data/DataSourceService'
import FunnelIcon from '../../../_Icons/FunnelIcon'
import DropdownButton from '../../../_Atoms/DropdownButton'
import LogicalExpressionEditor from '../_Molecules/LogicalExpressionEditor'
import FilterTagBar from '../_Molecules/FilterTagBar'
import { EntitySchemaService } from '../../../data/EntitySchemaService'
import ArrowUturnUpd from '../../../_Icons/ArrowUturnUpd'
import Tooltip from '../../../_Atoms/Tooltip'
import ErrorPage from '../../../_Molecules/ErrorScreen'
import LoadingScreen from '../../../_Molecules/LoadingScreen'
import SearchBar from '../../../_Molecules/SearchBar'
import AdjustmentsHorizontalIcon from '../../../_Icons/AdjustmentsHorizontalIcon'
import QueryLibrary from './QueryLibrary'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'
import EntityFormModal from './EntityFormModal'
import { LayoutDescriptionRoot } from '../../../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { FieldLayout } from '../../../[Move2LayoutDescription]/FieldLayout'
import { renderCustomAvailableValuesFilter } from '../../../_Molecules/AvailableValuesFilter'
import ListBulletIcon from '../../../_Icons/ListBulletIcon'
import ListTreeIcon from '../../../_Icons/ListTreeIcon'
import ArchiveBoxArrowDown from '../../../_Icons/ArchiveBoxArrowDown'
import {
  exportTableToCsv,
  exportTableToTsv,
  exportToCsv,
  exportToTsv,
  saveFile,
} from '../../../utils/IoUtils'
import Menu, { Menu1 } from '../../../_Molecules/Menu'
import { showDialog2 } from '../../../_Molecules/Dialog'
import { showNotification } from '../../../_Molecules/Notification'
import DocumentDuplicate from '../../../_Icons/DocumentDuplicateIcon'
import DocumentDuplicateIcon from '../../../_Icons/DocumentDuplicateIcon'
import { beautifyPascalCase, getValue } from '../../../utils/StringUtils'
import { buildIsInFilter } from '../../../utils/LogicUtils'
import ColumnSelector from '../_Molecules/ColumnSelector'

function loadFilter(): {
  [entityName: string]: LogicalExpression[]
} {
  try {
    const filterJson: string | null = localStorage.getItem('filterByEntityName')
    if (!filterJson) return {}
    const result: any = JSON.parse(filterJson)
    return result && typeof result == 'object' && !Array.isArray(result) ? result : {}
  } catch (error) {
    console.warn('Invalid filterByEntityName in localStorage', error)
    return {}
  }
}

/** true, if the expression was created by the universal search (see getUniversalSearchExpression) */
function isUniversalSearchExpression(e: LogicalExpression, entitySchema: EntitySchema): boolean {
  if (!e || e.matchAll !== false || (e.subTree && e.subTree.length > 0)) return false
  if (!e.predicates || e.predicates.length == 0) return false
  const reference: LogicalExpression | null = EntitySchemaService.getUniversalSearchExpression(
    entitySchema,
    e.predicates[0].valueSerialized,
  )
  return !!reference && JSON.stringify(reference.predicates) == JSON.stringify(e.predicates)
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

const EntityTable: React.FC<{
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
  onCreateRecord?: () => void
  classNameBgToolbar?: string
  enableCrud?: boolean
  enableParentFilter?: boolean
  enableQueryEditor?: boolean
  enableSearch?: boolean
  formStyleType?: number
  formLabelPosition?: 'left' | 'top'
  rowHeight?: number
  customColumns?: TableColumn[]
  reloadTriggerObject?: any
  isParent?: (c: any, p: any) => boolean
  onRecordsChanged?: () => void
  tableColors?: TableColors
  minWidthInput?: number
  pageSizes?: number[]
  toolbarItems?: any
}> = ({
  dataSourceManagerForNavigations,
  dataSource,
  entitySchema,
  parentSchema,
  parent,
  className,
  onRecordEnter,
  onSelectedRecordsChange,
  selectedRecord,
  onCreateRecord,
  layoutDescription,
  classNameBgToolbar,
  enableCrud = true,
  enableParentFilter = true,
  enableQueryEditor = true,
  formStyleType = 0,
  formLabelPosition = 'top',
  enableSearch = true,
  rowHeight = 1,
  customColumns = [],
  reloadTriggerObject,
  isParent,
  onRecordsChanged,
  tableColors,
  minWidthInput,
  pageSizes = [10, 20, 50],
  toolbarItems,
}) => {
  return (
    <EntityTable1
      dataSourceManagerForNavigations={dataSourceManagerForNavigations}
      dataSource={dataSource}
      dataSourcesForm={null}
      entitySchema={entitySchema}
      parentSchema={parentSchema}
      parent={parent}
      className={className}
      onRecordEnter={onRecordEnter}
      onSelectedRecordsChange={onSelectedRecordsChange}
      selectedRecord={selectedRecord}
      onCreateRecord={onCreateRecord}
      layoutDescription={layoutDescription}
      classNameBgToolbar={classNameBgToolbar}
      enableCrud={enableCrud}
      enableParentFilter={enableParentFilter}
      enableQueryEditor={enableQueryEditor}
      formStyleType={formStyleType}
      formLabelPosition={formLabelPosition}
      enableSearch={enableSearch}
      customColumns={customColumns}
      reloadTriggerObject={reloadTriggerObject}
      rowHeight={rowHeight}
      isParent={isParent}
      onRecordsChanged={onRecordsChanged}
      tableColors={tableColors}
      minWidthInput={minWidthInput}
      pageSizes={pageSizes}
      toolbarItems={toolbarItems}
    ></EntityTable1>
  )
}
export const EntityTable1: React.FC<{
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
  dataSource: IDataSource
  dataSourcesForm: IDataSource[] | null
  parentSchema?: EntitySchema | undefined
  parent?: any
  layoutDescription?: LayoutDescriptionRoot
  entitySchema?: EntitySchema
  className?: string
  onRecordEnter?: (r: any) => void
  onSelectedRecordsChange?: (selectedRecords: any[]) => void
  selectedRecord?: any | null
  onCreateRecord?: () => void
  classNameBgToolbar?: string
  enableCrud?: boolean
  enableParentFilter?: boolean
  enableQueryEditor?: boolean
  enableSearch?: boolean
  formStyleType?: number
  formLabelPosition?: 'left' | 'top'
  rowHeight?: number
  customColumns?: TableColumn[]
  reloadTriggerObject?: any
  isParent?: (c: any, p: any) => boolean
  onRecordsChanged?: () => void
  tableColors?: TableColors
  minWidthInput?: number
  pageSizes?: number[]
  toolbarItems?: any
}> = ({
  dataSourceManagerForNavigations,
  dataSource,
  dataSourcesForm,
  entitySchema,
  parentSchema,
  parent,
  className,
  onRecordEnter,
  onSelectedRecordsChange,
  selectedRecord,
  onCreateRecord,
  layoutDescription,
  classNameBgToolbar,
  enableCrud = true,
  enableParentFilter = true,
  enableQueryEditor = true,
  formStyleType = 0,
  formLabelPosition = 'top',
  enableSearch = true,
  rowHeight = 1,
  customColumns = [],
  reloadTriggerObject,
  isParent,
  onRecordsChanged,
  tableColors,
  minWidthInput,
  pageSizes = [10, 20, 50],
  toolbarItems,
}) => {
  // F-20: the second branch used to drop layoutDescription and classNameBgToolbar; one element for both
  const table = (
    <EntityTableInternal
      dataSourceManagerForNavigations={dataSourceManagerForNavigations}
      dataSource={dataSource}
      dataSourcesForm={dataSourcesForm}
      parentSchema={parentSchema}
      parent={parent}
      className={className}
      onRecordEnter={onRecordEnter}
      onSelectedRecordsChange={onSelectedRecordsChange}
      selectedRecord={selectedRecord}
      onCreateRecord={onCreateRecord}
      layoutDescription={layoutDescription}
      classNameBgToolbar={classNameBgToolbar}
      enableCrud={enableCrud}
      formStyleType={formStyleType}
      formLabelPosition={formLabelPosition}
      enableParentFilter={enableParentFilter}
      enableQueryEditor={enableQueryEditor}
      enableSearch={enableSearch}
      rowHeight={rowHeight}
      customColumns={customColumns}
      reloadTriggerObject={reloadTriggerObject}
      isParent={isParent}
      onRecordsChanged={onRecordsChanged}
      tableColors={tableColors}
      minWidthInput={minWidthInput}
      pageSizes={pageSizes}
      toolbarItems={toolbarItems}
    ></EntityTableInternal>
  )
  // one QueryClient per table instance (a new client on every render dropped the query cache)
  const [ownQueryClient] = useState(() => new QueryClient())
  const qcc: any = QueryClientContext
  if (!qcc._currentValue) {
    return <QueryClientProvider client={ownQueryClient}>{table}</QueryClientProvider>
  }
  return table
}
const EntityTableInternal: React.FC<{
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
  dataSource: IDataSource
  dataSourcesForm: IDataSource[] | null
  parentSchema?: EntitySchema | undefined
  parent?: any
  layoutDescription?: LayoutDescriptionRoot
  className?: string
  onRecordEnter?: (r: any) => void
  onSelectedRecordsChange?: (selectedRecords: any[]) => void
  selectedRecord?: any | null
  onCreateRecord?: () => void
  classNameBgToolbar?: string
  enableCrud: boolean
  enableParentFilter: boolean
  enableSearch: boolean
  enableQueryEditor: boolean
  formStyleType: number
  formLabelPosition: 'left' | 'top'
  rowHeight: number
  customColumns: TableColumn[]
  reloadTriggerObject: any
  isParent?: (c: any, p: any) => boolean
  onRecordsChanged?: () => void
  tableColors?: TableColors
  minWidthInput?: number
  pageSizes?: number[]
  toolbarItems?: any
}> = ({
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
  layoutDescription,
  classNameBgToolbar,
  enableCrud,
  enableParentFilter,
  enableQueryEditor,
  enableSearch,
  formStyleType = 0,
  formLabelPosition,
  rowHeight,
  customColumns,
  reloadTriggerObject,
  isParent,
  onRecordsChanged,
  tableColors,
  minWidthInput,
  pageSizes = [10, 20, 50],
  toolbarItems,
}) => {
  // const [records, setRecords] = useState<any[]>([])
  const [selectedRecords, setSelectedRecords] = useState<any[]>([])
  // const [columns, setColumns] = useState<TableColumn[]>([])
  const [pagingParams, setPagingParams] = useState<PagingParams>({ pageNumber: 1, pageSize: 50 })
  const [sortingParamsByEntityName, setSortingParamsByEntityName] = useState<{
    [entityName: string]: SortingField[]
  }>({})
  const [filterByEntityName, setFilterByEntityName] = useState<{
    [entityName: string]: LogicalExpression[]
  }>(loadFilter)
  const [columnFilters, setColumnFilters] = useState<{
    [columnName: string]: LogicalExpression
  }>({})
  const [useParentFilter, setUseParentFilter] = useState(true)
  const [reloadTrigger, setReloadTrigger] = useState(0)

  const [filterTagsVisible, setFilterTagsVisible] = useState(true)
  const [detailsVisible, setDetailsVisible] = useState(false)
  const [isCreation, setIsCreation] = useState(false)
  // the entity shown in the form modal: created once when the modal opens (not on every render)
  const [formEntity, setFormEntity] = useState<any>(null)

  const [showTree, setShowTree] = useState(true)

  const [hiddenColumnKeys, setHiddenColumnKeys] = useState<string[]>([])

  function forceReload() {
    setReloadTrigger((r) => r + 1)
  }

  const entityName: string = dataSource.entitySchema!.name

  // paging, column filters and hidden columns belong to the entity: reset them when the
  // instance is reused for another entity (e.g. Guifad1 navigating a relation)
  const [stateEntityName, setStateEntityName] = useState(entityName)
  // the parent is compared by its key: consumers may pass a new object with every render
  const parentSignature: string = getParentSignature(parentSchema, parent)
  const [stateParent, setStateParent] = useState<string>(parentSignature)
  if (stateEntityName !== entityName) {
    setStateEntityName(entityName)
    setStateParent(parentSignature)
    setPagingParams((pp) => ({ ...pp, pageNumber: 1 }))
    setColumnFilters({})
    setHiddenColumnKeys([])
    setSelectedRecords(selectedRecord ? [selectedRecord] : [])
    setDetailsVisible(false)
    setIsCreation(false)
  } else if (stateParent !== parentSignature) {
    // another parent: the current page may not exist for it
    setStateParent(parentSignature)
    setPagingParams((pp) => (pp.pageNumber == 1 ? pp : { ...pp, pageNumber: 1 }))
  }

  function resetPageNumber() {
    setPagingParams((pp) => (pp.pageNumber == 1 ? pp : { ...pp, pageNumber: 1 }))
  }

  //TODO do this correctly!
  useEffect(() => {
    setSelectedRecords(selectedRecord ? [selectedRecord] : [])
  }, [selectedRecord])

  // universal search: replaces the previous search expression of the entity instead of adding
  // another one (that combined all searches with AND)
  function applyUniversalSearch(searchText: string) {
    const entitySchema: EntitySchema = dataSource.entitySchema!
    const searchExpression: LogicalExpression | null =
      searchText && searchText.trim() != ''
        ? EntitySchemaService.getUniversalSearchExpression(entitySchema, searchText)
        : null // an empty text removes the search
    setFilterByEntityName((ofi: { [entityName: string]: LogicalExpression[] }) => {
      const current: LogicalExpression[] = ofi[entitySchema.name] || []
      const others: LogicalExpression[] = current.filter(
        (f) => !isUniversalSearchExpression(f, entitySchema),
      )
      if (!searchExpression && others.length == current.length) return ofi
      return {
        ...ofi,
        [entitySchema.name]: searchExpression ? [...others, searchExpression] : others,
      }
    })
    resetPageNumber()
  }

  useEffect(() => {
    localStorage.setItem('filterByEntityName', JSON.stringify(filterByEntityName))
  }, [filterByEntityName])

  // labels of referenced (lookup) entities by entity name and key: FUSE delivers only the
  // foreign key values, not the navigation objects, so the labels are loaded separately
  const [lookupLabels, setLookupLabels] = useState<{
    [entityName: string]: { [key: string]: string }
  }>({})

  const lookupColumns: { fieldName: string; primaryEntityName: string }[] = useMemo(() => {
    if (!dataSourceManagerForNavigations) return []
    const result: { fieldName: string; primaryEntityName: string }[] = []
    dataSource.entitySchema!.fields.forEach((f) => {
      const relations: RelationSchema[] = EntitySchemaService.getRelationsByFilter(
        dataSourceManagerForNavigations.getSchemaRoot(),
        (r) =>
          r.foreignEntityName == dataSource.entitySchema!.name && r.foreignKeyIndexName == f.name,
      )
      if (relations.length > 0 && relations[0].foreignNavigationName) {
        result.push({ fieldName: f.name, primaryEntityName: relations[0].primaryEntityName })
      }
    })
    return result
  }, [dataSource, dataSourceManagerForNavigations])

  const columns: TableColumn[] = useMemo(() => {
    const entityLayout: EntityLayout | undefined = layoutDescription?.entityLayouts.find(
      (el) => el.entityName == dataSource.entitySchema!.name,
    )

    const newColumns: TableColumn[] = dataSource
      .entitySchema!.fields.filter((f) => {
        if (!entityLayout) return true
        if (!entityLayout.tableFields) return true
        if (entityLayout.tableFields.length == 0) return true
        return entityLayout.tableFields.includes(f.name)
      })
      .map((f) => {
        const foreignKeyRelations: RelationSchema[] = dataSourceManagerForNavigations
          ? EntitySchemaService.getRelationsByFilter(
              dataSourceManagerForNavigations.getSchemaRoot(),
              (r) =>
                r.foreignEntityName == dataSource.entitySchema!.name &&
                r.foreignKeyIndexName == f.name,
            )
          : []

        if (dataSourceManagerForNavigations && foreignKeyRelations.length > 0) {
          const fkRelation: RelationSchema = foreignKeyRelations[0]
          if (fkRelation.foreignNavigationName && fkRelation.foreignNavigationName != '') {
            return {
              label: fkRelation.foreignNavigationName,
              fieldName: fkRelation.foreignNavigationName,
              fieldType: f.type,
              key: fkRelation.foreignNavigationName,
              onRenderCell: (cellValue, record) => {
                if (cellValue) {
                  return (
                    <div>
                      {EntitySchemaService.getLabel(
                        dataSourceManagerForNavigations.getSchemaRoot(),
                        fkRelation.primaryEntityName,
                        cellValue,
                      )}
                    </div>
                  )
                }
                const foreignKey: any = record ? getValue(record, f.name) : undefined
                if (foreignKey === undefined || foreignKey === null) return <div></div>
                const label: string | undefined =
                  lookupLabels[fkRelation.primaryEntityName]?.[String(foreignKey)]
                return <div>{label ?? String(foreignKey)}</div>
              },
            }
          }
        }

        const fieldLayout: FieldLayout | undefined = entityLayout?.fieldLayouts?.find(
          (fl) => fl.fieldName.toLocaleLowerCase() == f.name.toLocaleLowerCase(),
        )
        // value -> label of the known values, calculated once per column (not per cell)
        const knownValueLabels: Map<string, string> = new Map()
        const schemaRoot: any = dataSourceManagerForNavigations?.getSchemaRoot()
        if (schemaRoot) {
          try {
            EntitySchemaService.getKnownValues(f, schemaRoot)?.forEach((kv) => {
              if (!knownValueLabels.has(String(kv.value))) {
                knownValueLabels.set(String(kv.value), kv.label)
              }
            })
          } catch (error) {
            console.warn('Invalid known values for', f.name, error)
          }
        }
        return {
          label: fieldLayout ? fieldLayout.displayLabel : beautifyPascalCase(f.name),
          fieldName: f.name,
          fieldType: f.type,
          key: f.name,
          sortable: true,
          onRenderCell: (cellValue) => {
            if (fieldLayout && fieldLayout.dropdownStaticEntries && cellValue != null) {
              const entry: string | undefined = fieldLayout.dropdownStaticEntries[cellValue]
              if (entry) {
                return <div>{entry}</div>
              }
            }
            if (cellValue !== undefined && cellValue !== null) {
              const entry: string | undefined = knownValueLabels.get(String(cellValue))
              if (entry) {
                return <div>{entry}</div>
              }
            }
            // type aware display (booleans, dates, null) like the Table does without onRenderCell
            return <div>{formatCellValue(cellValue, f.type)}</div>
          },
          renderFilter:
            f.filterable > 0
              ? (filter, onFilterChanged, column, availableRecords) =>
                  renderCustomAvailableValuesFilter(
                    fieldLayout && fieldLayout.dropdownStaticEntries
                      ? Object.keys(fieldLayout.dropdownStaticEntries).map(
                          //TODO_RWE respect labels!
                          (av) => fieldLayout.dropdownStaticEntries![av],
                        )
                      : availableRecords.map((r) => r[f.name]),
                    filter,
                    onFilterChanged,
                    column,
                  )
              : undefined,
        }
      })
    customColumns.forEach((cc: TableColumn) => newColumns.push(cc))
    const sortedColumns: TableColumn[] = []
    if (entityLayout?.tableFields && entityLayout.tableFields.length > 0) {
      entityLayout.tableFields.forEach((tf) => {
        const column: TableColumn | undefined = newColumns.find(
          (c) => c.fieldName.toLocaleLowerCase() == tf.toLocaleLowerCase(),
        )
        if (column) {
          sortedColumns.push(column)
        }
      })
      return sortedColumns
    } else {
      return newColumns
    }
    // setColumns(newColumns)
    // dataSource.getRecords().then((r) => {
    //   setRecords(r)
    // })
  }, [dataSource, dataSourceManagerForNavigations, lookupLabels, layoutDescription, customColumns])

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenColumnKeys.includes(c.key)),
    [columns, hiddenColumnKeys],
  )
  const getId = useCallback(
    (e: any) => EntitySchemaService.getPrimaryKey(dataSource.entitySchema!, e),
    [dataSource],
  )

  function applyQuery(queries: LogicalExpression[]) {
    setFilterByEntityName((ofi) => ({ ...ofi, [dataSource.entitySchema!.name]: [...queries] }))
    resetPageNumber()
  }

  function buildFilterExpression(): LogicalExpression {
    const result: LogicalExpression = new LogicalExpression()
    const filters: LogicalExpression[] = filterByEntityName[dataSource.entitySchema!.name] || []
    filters.forEach((f) => result.subTree.push(f))
    if (useParentFilter && dataSourceManagerForNavigations) {
      const parentFilter: LogicalExpression | null =
        parentSchema && parent
          ? getParentFilter(
              dataSourceManagerForNavigations.getSchemaRoot(),
              parentSchema,
              dataSource.entitySchema!,
              parent,
            )
          : null
      if (parentFilter) {
        result.subTree.push(parentFilter)
      }
    }
    Object.keys(columnFilters).forEach((c) => {
      result.subTree.push(columnFilters[c])
    })
    return result
  }

  const { isLoading, error, data } = useQuery({
    queryKey: [
      dataSource.entitySchema!.name,
      pagingParams,
      sortingParamsByEntityName,
      reloadTrigger,
      filterByEntityName,
      parent,
      parentSchema,
      dataSourceManagerForNavigations,
      useParentFilter,
      columnFilters,
      reloadTriggerObject,
    ],
    queryFn: () => {
      try {
        return dataSource.getRecords(
          buildFilterExpression(),
          pagingParams,
          sortingParamsByEntityName[dataSource.entitySchema!.name],
        )
      } catch (error) {
        console.error('error in getRecords', error)
        return null
      }
    },
  })

  const data1: any = data

  useEffect(() => {
    const page: any[] | undefined = data1?.page
    if (
      !page ||
      page.length == 0 ||
      lookupColumns.length == 0 ||
      !dataSourceManagerForNavigations
    ) {
      return
    }
    let cancelled = false
    lookupColumns.forEach((lc) => {
      const known: { [key: string]: string } = lookupLabels[lc.primaryEntityName] || {}
      const missingKeys: any[] = []
      page.forEach((r) => {
        const k: any = getValue(r, lc.fieldName)
        if (k === undefined || k === null) return
        if (String(k) in known) return
        if (!missingKeys.some((m) => String(m) == String(k))) missingKeys.push(k)
      })
      if (missingKeys.length == 0) return
      const lookupDataSource: IDataSource | null = dataSourceManagerForNavigations.tryGetDataSource(
        lc.primaryEntityName,
      )
      if (!lookupDataSource?.entitySchema) return
      const keyFields: string[] = EntitySchemaService.getPrimaryKeyProps(
        lookupDataSource.entitySchema,
      )
      if (keyFields.length != 1) return // composite keys: the raw key is shown
      lookupDataSource
        .getEntityRefs(buildIsInFilter(keyFields[0], missingKeys), {
          pageNumber: 1,
          pageSize: missingKeys.length,
        })
        .then((refs) => {
          if (cancelled || !refs?.page) return
          setLookupLabels((prev) => {
            const labels: { [key: string]: string } = { ...(prev[lc.primaryEntityName] || {}) }
            refs.page.forEach((ref: any) => (labels[String(ref.key)] = ref.label))
            // remember unresolvable keys too, so they are not requested again
            missingKeys.forEach((k) => {
              if (!(String(k) in labels)) labels[String(k)] = String(k)
            })
            return { ...prev, [lc.primaryEntityName]: labels }
          })
        })
        .catch((err) => console.warn('Failed to load lookup labels for', lc.primaryEntityName, err))
    })
    return () => {
      cancelled = true
    }
  }, [data1, lookupColumns, dataSourceManagerForNavigations])

  // the current page can become empty (e.g. after deleting its last records): go to the last page
  useEffect(() => {
    if (!data1 || !Array.isArray(data1.page)) return
    if (data1.page.length > 0 || pagingParams.pageNumber <= 1 || !(data1.total > 0)) return
    const lastPage: number = Math.max(1, Math.ceil(data1.total / pagingParams.pageSize))
    if (lastPage < pagingParams.pageNumber) {
      setPagingParams((pp) => ({ ...pp, pageNumber: lastPage }))
    }
  }, [data1, pagingParams])

  if (error) return <ErrorPage messages={['An error has occurred', error.toString()]}></ErrorPage>
  function addRecord() {
    if (!onCreateRecord) {
      setFormEntity(createEntity())
      setIsCreation(true)
      setDetailsVisible(true)
      return
    }
    onCreateRecord()
  }

  function openDetails(record: any) {
    setFormEntity(record ?? createEntity())
    setIsCreation(false)
    setDetailsVisible(true)
  }

  function deleteRecords() {
    if (selectedRecords.length == 0) {
      return
    }
    showDialog2(
      'Confirm Deletion',
      ['Cancel', 'Ok'],
      <div className='p-2'>{`Are you sure you want to delete ${
        selectedRecords.length == 1
          ? 'the selected record'
          : `the ${selectedRecords.length} selected records`
      }?`}</div>,
      (r) => {
        if (r == 'Ok') {
          Promise.resolve()
            .then(() => dataSource.entityDeleteMethod(selectedRecords))
            .then((r: any) => {
              setSelectedRecords([])
              onSelectedRecordsChange && onSelectedRecordsChange([])
              forceReload()
              onRecordsChanged && onRecordsChanged()
              if (r === true) {
                showNotification('Deletion successful', 'Success')
              } else {
                // false: the data source could not delete all of the records
                showNotification('Not all of the selected records could be deleted', 'Warn')
              }
            })
            .catch((ex: any) => {
              forceReload()
              showNotification(`Deletion failed: ${ex?.message ?? ex}`, 'Error')
            })
        }
      },
    )
  }

  function cloneRecord() {
    if (!(selectedRecords.length == 1)) return
    const clonedRecord: any = EntitySchemaService.clone(
      selectedRecords[0],
      dataSource.entitySchema!,
    )
    dataSource
      .entityInsertMethod(clonedRecord)
      .then(() => {
        onRecordsChanged && onRecordsChanged()
        setReloadTrigger((r) => r + 1)
      })
      .catch((ex) => showNotification(`Copying the record failed: ${ex?.message ?? ex}`, 'Error'))
  }

  function createEntity(): any {
    if (dataSourcesForm && dataSourcesForm.length > 0) {
      return dataSourcesForm[0].entityFactoryMethod()
    } else {
      return dataSource.entityFactoryMethod()
    }
  }

  return (
    <>
      <div className='UShell_EntityTable flex flex-col h-full w-full overflow-hidden border-0 border-red-400'>
        {(enableCrud || enableParentFilter || enableQueryEditor || enableSearch) && (
          <div
            className={`UShell_EntityTable_Toolbar 
            ${classNameBgToolbar || 'bg-toolbar dark:bg-toolbarDark'}
            border-toolbarBorder dark:border-toolbarBorderDark 
            rounded-sm border-b flex justify-between items-center my-0 p-0`}
          >
            <div className='flex p-1'>
              {enableCrud && (
                <div className={`flex justify-end p-0 rounded-md`}>
                  <button
                    className='rounded-md p-2 text-green-600 dark:text-green-600 hover:bg-toolbarHover dark:hover:bg-toolbarHoverDark'
                    onClick={(e) => addRecord()}
                  >
                    <PlusCircleIcon></PlusCircleIcon>
                  </button>
                  <button
                    disabled={selectedRecords.length != 1}
                    className={`rounded-md p-1 ${
                      selectedRecords.length == 1
                        ? 'text-green-600 dark:text-green-600 hover:bg-toolbarHover dark:hover:bg-toolbarHoverDark'
                        : 'cursor-default text-gray-400 dark:text-gray-600'
                    } `}
                    onClick={(e) => cloneRecord()}
                  >
                    <DocumentDuplicateIcon></DocumentDuplicateIcon>
                  </button>
                  <button
                    disabled={selectedRecords.length == 0}
                    className={`rounded-md p-2 ${
                      selectedRecords.length != 0
                        ? 'text-red-600 dark:text-red-400 hover:bg-toolbarHover dark:hover:bg-toolbarHoverDark'
                        : 'cursor-default text-gray-400 dark:text-gray-600'
                    } `}
                    onClick={(e) => deleteRecords()}
                  >
                    <TrashIcon></TrashIcon>
                  </button>
                  <DropdownButton
                    buttonContent={
                      <div className='hover:bg-toolbarHover dark:hover:bg-toolbarHoverDark p-2 rounded-md'>
                        <ArchiveBoxArrowDown></ArchiveBoxArrowDown>
                      </div>
                    }
                  >
                    <div className='bg-menu dark:bg-menuDark p-0 border dark:border-menuBorderDark'>
                      <Menu1
                        styleType={1}
                        direction='Vertical'
                        menuItems={[
                          {
                            id: 'Table_Raw_Export',
                            label: 'Export Raw Data',
                            selectable: false,
                            type: 'SubMenu',
                            children: [
                              {
                                id: 'Table_Raw_Export_Csv',
                                label: 'Export To Csv',
                                selectable: false,
                                type: 'Command',
                                command: () => {
                                  exportToCsv(
                                    dataSource,
                                    buildFilterExpression(),
                                    sortingParamsByEntityName[dataSource.entitySchema!.name],
                                  )
                                    .then((b) => {
                                      saveFile(b)
                                    })
                                    .catch((ex: any) =>
                                      showNotification(
                                        `Export failed: ${ex?.message ?? ex}`,
                                        'Error',
                                      ),
                                    )
                                },
                                children: [],
                              },
                              {
                                id: 'Table_Raw_Export_Tsv',
                                label: 'Export To Tsv',
                                selectable: false,
                                type: 'Command',
                                command: () => {
                                  exportToTsv(
                                    dataSource,
                                    buildFilterExpression(),
                                    sortingParamsByEntityName[dataSource.entitySchema!.name],
                                  )
                                    .then((b) => {
                                      saveFile(b)
                                    })
                                    .catch((ex: any) =>
                                      showNotification(
                                        `Export failed: ${ex?.message ?? ex}`,
                                        'Error',
                                      ),
                                    )
                                },
                                children: [],
                              },
                            ],
                          },
                          {
                            id: 'Table_Table_Export',
                            label: 'Export Table Data',
                            selectable: false,
                            type: 'SubMenu',
                            children: [
                              {
                                id: 'Table_Table_Export_Csv',
                                label: 'Export To Csv',
                                selectable: false,
                                type: 'Command',
                                command: () => {
                                  exportTableToCsv(
                                    dataSource,
                                    buildFilterExpression(),
                                    sortingParamsByEntityName[dataSource.entitySchema!.name],
                                    columns,
                                  )
                                    .then((b) => {
                                      saveFile(b)
                                    })
                                    .catch((ex: any) =>
                                      showNotification(
                                        `Export failed: ${ex?.message ?? ex}`,
                                        'Error',
                                      ),
                                    )
                                },
                                children: [],
                              },
                              {
                                id: 'Table_Table_Export_Tsv',
                                label: 'Export To Tsv',
                                selectable: false,
                                type: 'Command',
                                command: () => {
                                  exportTableToTsv(
                                    dataSource,
                                    buildFilterExpression(),
                                    sortingParamsByEntityName[dataSource.entitySchema!.name],
                                    columns,
                                  )
                                    .then((b) => {
                                      saveFile(b)
                                    })
                                    .catch((ex: any) =>
                                      showNotification(
                                        `Export failed: ${ex?.message ?? ex}`,
                                        'Error',
                                      ),
                                    )
                                },
                                children: [],
                              },
                            ],
                          },
                        ]}
                      ></Menu1>
                    </div>
                  </DropdownButton>
                  <ColumnSelector
                    entityName={dataSource.entitySchema!.name}
                    columns={columns}
                    selectedColumnKeys={columns
                      .filter((c) => !hiddenColumnKeys?.includes(c.key))
                      .map((c) => c.key)}
                    onChange={(selected) => {
                      setHiddenColumnKeys(
                        columns.filter((c) => !selected.includes(c.key)).map((c) => c.key),
                      )
                    }}
                  />
                </div>
              )}
              {toolbarItems && toolbarItems}
            </div>

            {isParent && (
              <div className='flex'>
                <button
                  className={`p-1 hover:bg-toolbarHover dark:hover:bg-toolbarHoverDark ${
                    showTree ? 'text-green-600 dark:text-green-400' : 'text-gray-400'
                  }`}
                  onClick={() => setShowTree((x) => !x)}
                >
                  <ListTreeIcon></ListTreeIcon>
                </button>
              </div>
            )}
            <div className={`flex p-1 ${className} rounded-md `}>
              {enableSearch && (
                <div className='p-0'>
                  <SearchBar
                    key={dataSource.entitySchema!.name} // the search text belongs to the entity
                    onSearch={(searchText: string) => applyUniversalSearch(searchText)}
                  ></SearchBar>
                </div>
              )}

              {(enableQueryEditor || enableSearch) && (
                <button
                  className={`hover:bg-toolbarHover dark:hover:bg-toolbarHoverDark p-1 rounded-md ${
                    filterByEntityName[dataSource.entitySchema!.name]?.length > 0
                      ? 'text-green-600'
                      : ''
                  }`}
                  onClick={() => setFilterTagsVisible((x) => !x)}
                >
                  <div id='ShowFilterTagsButton'>
                    <AdjustmentsHorizontalIcon size={5}></AdjustmentsHorizontalIcon>
                  </div>
                  <Tooltip targetId='ShowFilterTagsButton'>
                    <div className='bg-bg1 dark:bg-bg1dark text-textone dark:text-textonedark w-20'>
                      {filterTagsVisible ? 'Hide Filters' : 'Show Filters'}
                    </div>
                  </Tooltip>
                </button>
              )}
              {enableParentFilter && (
                <button
                  className={`hover:bg-toolbarHover dark:hover:bg-toolbarHoverDark p-1 rounded-md ${
                    useParentFilter ? 'text-green-600' : ''
                  }`}
                  onClick={() => {
                    setUseParentFilter((x) => !x)
                    resetPageNumber()
                  }}
                >
                  <div id='ParentFilterButton'>
                    <ArrowUturnUpd size={5} className=''></ArrowUturnUpd>
                  </div>
                  <Tooltip targetId='ParentFilterButton'>
                    <div className=' bg-bg1 dark:bg-bg1dark text-textone dark:text-textonedark  w-40'>
                      {useParentFilter ? 'Disable Parent Filter' : 'Activate Parent Filter'}
                    </div>
                  </Tooltip>
                </button>
              )}
            </div>
          </div>
        )}
        <div>
          {(enableQueryEditor || enableSearch) && filterTagsVisible && (
            <div className='FilterBar flex justify-between p-1'>
              <FilterTagBar
                dataSourceManagerForNavigations={dataSourceManagerForNavigations}
                className='mb-1 rounded-md'
                filters={filterByEntityName[dataSource.entitySchema!.name] || []}
                fkRelations={
                  dataSourceManagerForNavigations
                    ? EntitySchemaService.getRelationsByFilter(
                        dataSourceManagerForNavigations.getSchemaRoot(),
                        (r) => r.foreignEntityName == dataSource.entitySchema!.name,
                      )
                    : []
                }
                fields={dataSource.entitySchema!.fields}
                onUpdateFilters={(uf) => {
                  setFilterByEntityName((ofi: { [entityName: string]: LogicalExpression[] }) => {
                    const newF: any = { ...ofi }
                    newF[dataSource.entitySchema!.name] = uf
                    return newF
                  })
                  resetPageNumber()
                  // setFilter(uf)
                }}
              ></FilterTagBar>
              {enableQueryEditor && (
                <div className='flex'>
                  <DropdownButton
                    className=''
                    rightOffset={1}
                    topOffset={1}
                    buttonContent={
                      <FunnelIcon
                        size={6}
                        className='hover:bg-tableHover dark:hover:bg-tableHoverDark rounded-sm p-0.5'
                      ></FunnelIcon>
                    }
                    initialOpen={{ o: false }}
                  >
                    <div className=''>
                      <LogicalExpressionEditor
                        classNameBg='bg-content dark:bg-contentDark'
                        // classNameBgDark='bg-red-200'
                        intialExpression={null}
                        fields={dataSource.entitySchema!.fields}
                        fkRelations={
                          dataSourceManagerForNavigations
                            ? EntitySchemaService.getRelationsByFilter(
                                dataSourceManagerForNavigations.getSchemaRoot(),
                                (r) => r.foreignEntityName == dataSource.entitySchema!.name,
                              )
                            : []
                        }
                        dataSourceManagerForNavigations={dataSourceManagerForNavigations}
                        onUpdateExpression={(e) => {
                          setFilterByEntityName(
                            (ofi: { [entityName: string]: LogicalExpression[] }) => {
                              const newF: any = { ...ofi }
                              if (newF[dataSource.entitySchema!.name]) {
                                newF[dataSource.entitySchema!.name] = [
                                  ...newF[dataSource.entitySchema!.name],
                                  e,
                                ]
                              } else {
                                newF[dataSource.entitySchema!.name] = [e]
                              }
                              return newF
                            },
                          )
                          resetPageNumber()
                        }}
                      ></LogicalExpressionEditor>
                    </div>
                  </DropdownButton>
                  <QueryLibrary
                    expressions={filterByEntityName[dataSource.entitySchema!.name] || []}
                    entityName={dataSource.entitySchema!.name}
                    applySavedQuery={(q: LogicalExpression[]) => applyQuery(q)}
                  ></QueryLibrary>
                </div>
              )}
            </div>
          )}
        </div>
        {!data ? (
          <LoadingScreen message={'loading ' + dataSource.entitySchema!.name}></LoadingScreen>
        ) : (
          <Table
            className={`overflow-auto h-full ${className}`}
            columns={visibleColumns}
            records={data1.page}
            entityName={dataSource.entitySchema!.name}
            getId={getId}
            onRecordEnter={onRecordEnter || ((r) => openDetails(r))}
            onSelectedRecordsChange={(sr) => {
              onSelectedRecordsChange && onSelectedRecordsChange(sr)
              setSelectedRecords(sr)
            }}
            selectedRecords={selectedRecords}
            // selectedRecord={selectedRecords.length > 1 ? null : selectedRecords[0]} //TODO do this correctly!!!
            pagingParams={pagingParams}
            totalCount={data1!.total}
            onPagingParamsChange={(pp) => setPagingParams(pp)}
            initialSortingParams={sortingParamsByEntityName[dataSource.entitySchema!.name]}
            onSortingParamsChange={(sp) => {
              setSortingParamsByEntityName((o) => {
                const newSp: any = { ...o }
                newSp[dataSource.entitySchema!.name] = sp
                return newSp
              })
              resetPageNumber()
            }}
            rowHeight={rowHeight}
            initialFilters={columnFilters}
            onFilterChanged={(filterByColumn: { [c: string]: LogicalExpression }) => {
              setColumnFilters({ ...filterByColumn })
              resetPageNumber()
            }}
            isParent={isParent}
            showTree={showTree}
            tableColors={tableColors}
            pageSizes={pageSizes}
          ></Table>
        )}
      </div>
      {detailsVisible && (
        <EntityFormModal
          dataSources={dataSourcesForm ? dataSourcesForm : [dataSource]}
          dataSourceManager={dataSourceManagerForNavigations}
          dirty={true}
          entity={formEntity}
          onChange={() => {
            setDetailsVisible(false)
            setIsCreation(false)
            forceReload()
            onRecordsChanged && onRecordsChanged()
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
