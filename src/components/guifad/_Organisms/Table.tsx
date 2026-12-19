import React, { useEffect, useMemo, useRef, useState } from 'react'
import { lowerFirstLetter } from '../../../utils/StringUtils'
import Paging from '../_Molecules/Paging'
import BarsArrowUpIcon from '../../../_Icons/BarsArrowUpIcon'
import BarsArrowDownIcon from '../../../_Icons/BarsArrowDownIcon'
import SwitchIcon from '../../../_Icons/SwitchIcon'
import { LogicalExpression, PagingParams, SortingField } from 'fusefx-repositorycontract'
import FunnelIcon from '../../../_Icons/FunnelIcon'
import Dropdown from '../../../_Atoms/Dropdown'
import PlusCircleIcon from '../../../_Icons/PlusCircleIcon'
import MinusCircleIcon from '../../../_Icons/MinusCircleIcon'
import PaddingDummy from '../../../_Atoms/PaddingDummy'
import { applyFilter, applySorting } from '../../../utils/LogicUtils'
import ArrowUpIcon from '../../../_Icons/ArrowUpIcon'
import ChevrodnDownIcon from '../../../_Icons/ChevrodnDownIcon'
import ChevronRightIcon from '../../../_Icons/ChevronRightIcon'
import { EntitySchema, FieldSchema } from 'fusefx-modeldescription'
import { useCallback } from 'react'
import { newGuid } from '../../../utils/Guid'

function getEntitySchemaFromColumns(columns: TableColumn[]): EntitySchema {
  const fields: FieldSchema[] = columns.map((c) => {
    const fieldSchema: FieldSchema = new FieldSchema(c.fieldName, c.fieldType)
    return fieldSchema
  })
  const result: EntitySchema = new EntitySchema()
  result.fields = fields
  result.name = 'TableEntity'
  return result
}

function parseDateValue(v: any): Date | null {
  if (v === undefined || v === null || v === '') return null
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v
  if (typeof v == 'string') {
    // a pure date ('YYYY-MM-DD') is a calendar day: parse it as local date, not as UTC midnight
    const m: RegExpMatchArray | null = v.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  }
  const d: Date = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * Type aware display value of a cell (used when a column has no onRenderCell):
 * booleans as Yes/No, dates as localized date, null/undefined as empty text.
 */
export function formatCellValue(v: any, fieldType: string | undefined): any {
  if (v === undefined || v === null) return ''
  const t: string = (fieldType || '').toLocaleLowerCase()
  if (t == 'bool' || t == 'boolean') {
    return v === true || v === 'true' || v === 1 ? 'Yes' : 'No'
  }
  if (t == 'date' || t == 'datetime') {
    const d: Date | null = parseDateValue(v)
    // unparsable values are shown as they are instead of 'Invalid Date'
    return d ? d.toLocaleDateString('de') : String(v)
  }
  if (typeof v == 'object' && !React.isValidElement(v)) {
    return v instanceof Date ? v.toLocaleDateString('de') : JSON.stringify(v)
  }
  return v
}

interface DisplayRow {
  record: any
  depth: number
  hasChildren: boolean
  /** position of the parent row in the display order, -1 for root rows */
  parentPos: number
}

export interface TableColumn {
  label: string
  fieldName: string
  fieldType: string
  key: string
  onRenderCell?: (cellValue: any, record: any) => React.JSX.Element | string
  minCellLength?: number
  maxCellLength?: number
  renderFilter?: (
    filter: LogicalExpression,
    onFilterChanged: (filter: LogicalExpression | null) => void,
    column: TableColumn,
    availableRecords: any[],
  ) => React.JSX.Element
  sortable?: boolean
}

export interface TableColors {
  header?: string
  headerHover?: string
  cell?: string
  cellHover?: string
}

export interface ExpandableProps {
  renderExpandedRow: (record: any) => React.JSX.Element
  rowExpandable: (record: any) => boolean
}

const Table: React.FC<{
  columns: TableColumn[]
  records: any[]
  entityName?: string
  getId?: (e: any) => any
  className?: string
  classNameHeader?: string
  onRecordEnter?: (r: any) => void
  onSelectedRecordsChange?: (selectedRecords: any[]) => void
  selectedRecords?: any
  pagingParams?: PagingParams
  totalCount?: number
  onPagingParamsChange?: (p: PagingParams) => void
  initialSortingParams?: SortingField[]
  onSortingParamsChange?: (sortingParams: SortingField[], changedField: SortingField) => void
  initialFilters?: { [c: string]: LogicalExpression }
  onFilterChanged?: (filterByColumn: { [c: string]: LogicalExpression }) => void
  expandableRowProps?: ExpandableProps
  rowHeight?: number
  tableColors?: TableColors
  useClientFilter?: boolean
  isParent?: (c: any, p: any) => boolean
  showTree?: boolean
  pageSizes?: number[]
}> = ({
  columns,
  records,
  entityName,
  getId,
  className,
  classNameHeader,
  onRecordEnter,
  onSelectedRecordsChange,
  selectedRecords,
  pagingParams,
  totalCount,
  onPagingParamsChange,
  initialSortingParams,
  onSortingParamsChange,
  initialFilters,
  onFilterChanged,
  expandableRowProps,
  rowHeight,
  tableColors,
  useClientFilter = false,
  isParent,
  showTree = true,
  pageSizes = [10, 20, 50],
}) => {
  // the selection is kept by row key (id), not by row index: indices change on delete, paging and tree sorting
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [filterVisible, setFilterVisible] = useState<{ [c: string]: boolean }>({})
  const [filterByColumn, setFilterByColumn] = useState<{ [c: string]: LogicalExpression }>(
    initialFilters ? initialFilters : {},
  )
  const [sortingParams, setSortingParams] = useState<SortingField[]>([])
  const [rowExpanded, setRowExpanded] = useState<{ [rowKey: string]: boolean }>({})
  const [reRender, setReRender] = useState(0)
  const [lastWidth, setLastWidth] = useState(window.innerWidth)
  const [widthDelta, setWidthDelta] = useState(0)

  // column resize
  const [columnWidths, setColumnWidths] = useState<{ [key: string]: number }>({})
  const [dragStartWidth, setDragStartWidth] = useState(0)
  const [dragStartWidthNext, setDragStartWidthNext] = useState(0)
  const [dragStartX, setDragStartX] = useState(0)

  // nesting
  const [rowOpenState, setRowOpenState] = useState<{ [rowKey: string]: boolean }>({})

  // column order
  const [draggedColKey, setDraggedColKey] = useState<string | null>(null)
  const [dragOverColKey, setDragOverColKey] = useState<string | null>(null)
  const [columnOrder, setColumnOrder] = useState<string[]>([])

  const storageKeyColumnOrder = `table_column_order_${entityName || 'default'}`

  const currentWidth = window.innerWidth

  useEffect(() => {
    if (!initialFilters) {
      setFilterByColumn({})
      return
    }
    setFilterByColumn(initialFilters)
  }, [initialFilters])

  useEffect(() => {
    if (!initialSortingParams) {
      setSortingParams([])
      return
    }
    setSortingParams(initialSortingParams)
  }, [initialSortingParams])

  // records without id get a synthetic key bound to the object identity
  const syntheticKeys = useRef(new WeakMap<object, string>())
  const syntheticKeyCounter = useRef(0)
  const getRowKey = useCallback(
    (r: any): string => {
      let id: any = undefined
      if (r !== null && r !== undefined) {
        if (getId) {
          id = getId(r)
        } else if (typeof r == 'object') {
          id = 'id' in r ? r.id : r.Id
        }
      }
      if (id !== undefined && id !== null) {
        return typeof id == 'object' ? 'k' + JSON.stringify(id) : 'k' + String(id)
      }
      if (r !== null && typeof r == 'object') {
        let key: string | undefined = syntheticKeys.current.get(r)
        if (!key) {
          syntheticKeyCounter.current++
          key = '__row_' + syntheticKeyCounter.current
          syntheticKeys.current.set(r, key)
        }
        return key
      }
      return '__value_' + String(r)
    },
    [getId],
  )

  // take over the selection given by the parent whenever it really changes
  const lastSelectedRecordsSignature = useRef<string | null>(null)
  useEffect(() => {
    const keys: string[] = Array.isArray(selectedRecords)
      ? selectedRecords.map((sr: any) => getRowKey(sr))
      : []
    const signature: string = JSON.stringify(keys)
    if (signature === lastSelectedRecordsSignature.current) return
    lastSelectedRecordsSignature.current = signature
    setSelectedKeys(keys)
  }, [selectedRecords, getRowKey])

  useEffect(() => {
    approxColumnWidth()

    let timeOutFunctionId: any = null
    function onResizeEnd() {
      setReRender((r) => r + 1)
    }
    function handleResize() {
      clearTimeout(timeOutFunctionId)
      timeOutFunctionId = setTimeout(onResizeEnd, 200)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem(storageKeyColumnOrder)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          // Only keep keys that exist in columns, and add any new columns at the end
          const validKeys = columns.map((c) => c.key)
          const filtered = parsed.filter((k: string) => validKeys.includes(k))
          const missing = validKeys.filter((k) => !filtered.includes(k))
          setColumnOrder([...filtered, ...missing])
          return
        }
      } catch {}
    }
    setColumnOrder(columns.map((c) => c.key))
    // eslint-disable-next-line
  }, [columns.map((c) => c.key).join('_')])

  useEffect(() => {
    if (columnOrder.length === columns.length) {
      localStorage.setItem(storageKeyColumnOrder, JSON.stringify(columnOrder))
    }
  }, [columnOrder, storageKeyColumnOrder, columns.length])

  const orderedColumns = useMemo(
    () =>
      columnOrder.length === columns.length
        ? columnOrder.map((key) => columns.find((c) => c.key === key)!).filter(Boolean)
        : columns,
    [columnOrder, columns],
  )

  const handleDragStart = useCallback((e: React.DragEvent, key: string) => {
    setDraggedColKey(key)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', key)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent, key: string) => {
    e.preventDefault()
    setDragOverColKey(key)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent, key: string) => {
      e.preventDefault()
      if (draggedColKey && draggedColKey !== key) {
        const fromIdx = columnOrder.indexOf(draggedColKey)
        const toIdx = columnOrder.indexOf(key)
        if (fromIdx !== -1 && toIdx !== -1) {
          const newOrder = [...columnOrder]
          newOrder.splice(fromIdx, 1)
          newOrder.splice(toIdx, 0, draggedColKey)
          setColumnOrder(newOrder)
        }
      }
      setDraggedColKey(null)
      setDragOverColKey(null)
    },
    [draggedColKey, columnOrder],
  )

  const handleDragEnd = useCallback(() => {
    setDraggedColKey(null)
    setDragOverColKey(null)
  }, [])

  const dragStartXRef = useRef(0)
  const dragStartWidthRef = useRef(0)
  const dragStartWidthNextRef = useRef(0)

  const handleResizeMouseDown = (e: React.MouseEvent, c: TableColumn) => {
    e.preventDefault()
    initColumnWidth()
    dragStartWidthRef.current = getColumnWidth(c.key)
    dragStartWidthNextRef.current = getColumnWidthNext(c.key)
    dragStartXRef.current = e.clientX
    document.body.style.cursor = 'ew-resize'

    const onMouseMove = (moveEvent: MouseEvent) => {
      const widthDelta = moveEvent.clientX - dragStartXRef.current
      handleResize(c.key, widthDelta)
    }

    const onMouseUp = () => {
      document.body.style.cursor = ''
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  function onRowClick(rowKey: string, e: any) {
    e.preventDefault()
    e.stopPropagation()
    if (e.target.tagName == 'path' || e.target.tagName == 'svg') {
      return
    }
    const newSelectedValue = !selectedKeySet.has(rowKey)
    if (!e.ctrlKey && !newSelectedValue) return
    let newKeys: string[] = e.ctrlKey ? selectedKeys.filter((k) => k !== rowKey) : []
    if (newSelectedValue) newKeys.push(rowKey)
    // only rows that are displayed can be selected
    newKeys = newKeys.filter((k) => rows.some((row) => row.key === k))
    setSelectedKeys(newKeys)
    const selectedRecords1: any[] = rows
      .filter((row) => newKeys.includes(row.key))
      .map((row) => row.record)

    if (onSelectedRecordsChange) {
      onSelectedRecordsChange(selectedRecords1)
    }
  }

  function onRowDoubleClick(record: any) {
    if (!onRecordEnter) {
      return
    }
    // the displayed (filtered / sorted / tree ordered) record, not records[i]
    onRecordEnter(record)
  }

  function toggleSorting(colKey: string) {
    // new objects: the sorting fields may belong to the parent's state (initialSortingParams)
    const currentSortingField: SortingField | undefined = sortingParams?.find(
      (sf) => sf.fieldName == colKey,
    )
    let changedField: SortingField
    let newSortingParams: SortingField[]
    if (!currentSortingField) {
      changedField = { fieldName: colKey, descending: false }
      newSortingParams = [...sortingParams, changedField]
    } else if (currentSortingField.descending) {
      changedField = { ...currentSortingField, descending: false }
      newSortingParams = sortingParams.filter((sf) => sf !== currentSortingField)
    } else {
      changedField = { ...currentSortingField, descending: true }
      newSortingParams = sortingParams.map((sf) => (sf === currentSortingField ? changedField : sf))
    }
    setSortingParams(newSortingParams)

    if (!onSortingParamsChange) {
      return
    }
    onSortingParamsChange(newSortingParams, changedField)
  }

  function onSetFilterVisible(c: string, v: boolean) {
    setFilterVisible((f) => {
      const newFilterVisible = { ...f }
      newFilterVisible[c] = v
      return newFilterVisible
    })
  }

  let canvas: any
  function getTextWidth(text: string, font: any) {
    // re-use canvas object for better performance
    const canvas1: any = canvas || (canvas = document.createElement('canvas'))
    const context = canvas1.getContext('2d')
    context.font = font
    const metrics = context.measureText(text)
    return metrics.width
  }

  function getCssStyle(element: any, prop: any) {
    if (!element) return null
    return window.getComputedStyle(element, null).getPropertyValue(prop)
  }

  function getCanvasFont(el = document.body) {
    const fontWeight = getCssStyle(el, 'font-weight') || 'normal'
    const fontSize = getCssStyle(el, 'font-size') || '16px'
    const fontFamily = getCssStyle(el, 'font-family') || 'Times New Roman'

    return `${fontWeight} ${fontSize} ${fontFamily}`
  }

  if (currentWidth !== lastWidth) {
    setWidthDelta(currentWidth - lastWidth)
    setLastWidth(currentWidth)
  }

  function getDisplay(v: any, c: TableColumn, record: any) {
    if (c.onRenderCell) {
      return c.onRenderCell(v, record)
    }
    return formatCellValue(v, c.fieldType)
  }

  function onColumnFilterChange(columnFilter: LogicalExpression | null, column: TableColumn) {
    if (!onFilterChanged && !useClientFilter) {
      return
    }
    const newFilterByColumn: { [c: string]: LogicalExpression } = { ...filterByColumn }
    if (columnFilter) {
      newFilterByColumn[column.fieldName] = columnFilter
    } else {
      delete newFilterByColumn[column.fieldName]
    }
    setFilterByColumn(newFilterByColumn)
    setFilterVisible((fv) => ({ ...fv, [column.fieldName]: false }))
    if (onFilterChanged) {
      onFilterChanged(newFilterByColumn)
    }
  }

  function onToggleRowExpand(rowKey: string) {
    setRowExpanded((re) => ({ ...re, [rowKey]: !re[rowKey] }))
  }

  const handleResize1 = (key: string, widthDelta: number) => {
    const newWidths = { ...columnWidths }
    const newWidth: number = dragStartWidth + widthDelta
    if (newWidth < 150) return
    newWidths[key] = Math.max(dragStartWidth + widthDelta, 150)
    // setColumnWidths({ ...columnWidths, [key]: dragStartWidth + newWidth })
    const idx: number = orderedColumns.findIndex((c) => c.key == key)
    if (idx >= 0 && idx < orderedColumns.length - 1) {
      const nextKey: string = orderedColumns[idx + 1].key
      const newNextWidth: number = Math.max(dragStartWidthNext - widthDelta, 150)
      // console.log('newNextWidth', newNextWidth)
      // console.log('newWidth', newWidth)
      newWidths[nextKey] = newNextWidth
      // setColumnWidths({ ...columnWidths, [nextKey]: oldNextWidth - newWidth })
    }
    setColumnWidths(newWidths)
  }

  const handleResize = (key: string, widthDelta: number) => {
    const newWidths = { ...columnWidths }
    const newWidth: number = dragStartWidthRef.current + widthDelta
    if (newWidth < 150) return
    newWidths[key] = Math.max(dragStartWidthRef.current + widthDelta, 150)
    const idx: number = orderedColumns.findIndex((c) => c.key == key)
    if (idx >= 0 && idx < orderedColumns.length - 1) {
      const nextKey: string = orderedColumns[idx + 1].key
      const newNextWidth: number = Math.max(dragStartWidthNextRef.current - widthDelta, 150)
      newWidths[nextKey] = newNextWidth
    }
    setColumnWidths(newWidths)
  }

  const getColumnWidth = (key: string) => {
    return columnWidths[key] || 150 // Default width if not defined
  }

  const getColumnWidthNext = (key: string) => {
    const idx: number = orderedColumns.findIndex((c) => c.key == key)
    if (idx >= 0 && idx < orderedColumns.length - 1) {
      const nextKey: string = orderedColumns[idx + 1].key
      return columnWidths[nextKey] || 150 // Default width if not defined
    }
    return 0
  }

  function getTableWidth() {
    let result = 0
    columns.forEach((c) => (result += getColumnWidth(c.key)))
    if ('column_expand' in columnWidths) {
      result += getColumnWidth('column_expand')
    }
    return result
  }

  function initColumnWidth() {
    // columnWidths[key] = document.getElementById(`column_${key}`)!.clientWidth
    if (expandableRowProps && !('column_expand' in columnWidths)) {
      const el: any = document.getElementById('column_expand')
      if (el) {
        columnWidths['column_expand'] = document.getElementById('column_expand')!.clientWidth
      }
    }
    columns.forEach((c) => {
      if (!(c.key in columnWidths)) {
        // console.log(`columnwidth ${c.key}`, document.getElementById(`column_${c.key}`)?.clientWidth)
        const el: HTMLElement | null = document.getElementById(`column_${c.key}`)
        if (el) columnWidths[c.key] = el.clientWidth
      }
    })
  }

  function approxColumnWidth() {
    const initialColumnWidths: { [key: string]: number } = {}
    let tableWidth = 0
    // columnWidths[key] = document.getElementById(`column_${key}`)!.clientWidth
    if (expandableRowProps && !('column_expand' in initialColumnWidths)) {
      const el: any = document.getElementById('column_expand')
      if (el) {
        initialColumnWidths['column_expand'] = document.getElementById('column_expand')!.clientWidth
        // columnWidths['column_expand'] = document.getElementById('column_expand')!.clientWidth
        tableWidth += initialColumnWidths['column_expand']
      }
    }
    columns.forEach((c) => {
      if (!(c.key in initialColumnWidths)) {
        // console.log(`columnwidth ${c.key}`, document.getElementById(`column_${c.key}`)?.clientWidth)
        initialColumnWidths[c.key] = document.getElementById(`column_${c.key}`)?.clientWidth ?? 0
        tableWidth += initialColumnWidths[c.key]
      }
    })

    columns.forEach((c) => {
      if (!(c.key in initialColumnWidths)) {
        // console.log(`columnwidth ${c.key}`, document.getElementById(`column_${c.key}`)?.clientWidth)
        // columnWidths[c.key] = 100
      }
    })
  }

  const refId: string = useMemo(() => {
    return 'UShell_Table_' + newGuid()
  }, [])

  const clientSorting: boolean = !onSortingParamsChange
  // records can be null/undefined while loading or after a failed request
  const filteredRecords: any[] = useMemo(() => {
    let result: any[] = records || []
    if (useClientFilter) {
      for (let f in filterByColumn) {
        // apply the column filters one after another (combined with AND)
        result = applyFilter(result, filterByColumn[f], getEntitySchemaFromColumns(columns))
      }
    }
    if (clientSorting && sortingParams && sortingParams.length > 0) {
      result = applySorting(
        result,
        sortingParams,
        sortingParams.map((sp) => columns.find((c) => c.fieldName == sp.fieldName)!),
      )
    }
    return result
  }, [records, useClientFilter, filterByColumn, clientSorting, sortingParams, columns])

  // tree mode: order the records parent-before-children and calculate the depth of each row.
  // Calculated only when the records change (O(n²) isParent calls) and without mutating the records.
  const treeRows: DisplayRow[] = useMemo(() => {
    const n: number = filteredRecords.length
    if (!isParent) {
      return filteredRecords.map((record) => ({
        record,
        depth: 0,
        hasChildren: false,
        parentPos: -1,
      }))
    }
    const parentOf: number[] = new Array(n).fill(-1)
    const children: number[][] = Array.from({ length: n }, () => [])
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i !== j && isParent(filteredRecords[i], filteredRecords[j])) {
          parentOf[i] = j
          children[j].push(i)
          break
        }
      }
    }
    const result: DisplayRow[] = []
    const visited: boolean[] = new Array(n).fill(false)
    const visit = (i: number, depth: number, parentPos: number) => {
      if (visited[i]) return
      visited[i] = true
      const pos: number = result.length
      result.push({
        record: filteredRecords[i],
        depth,
        hasChildren: children[i].length > 0,
        parentPos,
      })
      children[i].forEach((c) => visit(c, depth + 1, pos))
    }
    for (let i = 0; i < n; i++) {
      if (parentOf[i] == -1) visit(i, 0, -1)
    }
    // records in a parent cycle are not reachable from a root: show them as roots
    for (let i = 0; i < n; i++) {
      if (!visited[i]) visit(i, 0, -1)
    }
    return result
  }, [filteredRecords, isParent])

  const rows: (DisplayRow & { key: string })[] = useMemo(
    () => treeRows.map((tr) => ({ ...tr, key: getRowKey(tr.record) })),
    [treeRows, getRowKey],
  )

  const selectedKeySet: Set<string> = useMemo(() => new Set(selectedKeys), [selectedKeys])

  function isRowOpen(rowKey: string): boolean {
    if (!isParent) return true
    return rowOpenState[rowKey] !== false
  }

  function isParentRowOpen(pos: number): boolean {
    if (!isParent || !showTree) return true
    let parentPos: number = rows[pos].parentPos
    while (parentPos != -1) {
      if (!isRowOpen(rows[parentPos].key)) return false
      parentPos = rows[parentPos].parentPos
    }
    return true
  }

  function toggleRowOpen(rowKey: string): void {
    if (!isParent) return
    setRowOpenState((s) => ({ ...s, [rowKey]: s[rowKey] === false }))
  }

  return (
    <div
      className={`cc_table_0  overflow-hidden shadow-lg1 drop-shadow-md1 
        flex flex-col h-full w-full justify-between ${
          className ? className : 'bg-bg1 dark:bg-bg1dark rounded-md '
        } `}
    >
      <div className='cc_table_1 flex flex-col h-full w-full overflow-auto '>
        <table
          className={` USHell_Table_table w-full max-h-full text-sm text-left ${
            Object.keys(columnWidths).length > 0 ? 'table-fixed' : 'table-fixed1'
          } `}
          style={Object.keys(columnWidths).length > 0 ? { width: getTableWidth() } : {}}
        >
          <thead className='USHell_Table_thead text-xs sticky top-0'>
            <tr className='UShell_Table_tr relative z-50'>
              {expandableRowProps && (
                <th
                  id={'column_expand'}
                  className={`
                    USHell_Table_tg
                    ${
                      tableColors?.header || 'bg-tableHead dark:bg-tableHeadDark'
                    }  border-y-0  border-backgroundfour dark:border-backgroundfourdark`}
                  style={
                    'column_expand' in columnWidths
                      ? { width: getColumnWidth('column_expand') }
                      : { width: 50 }
                  }
                ></th>
              )}
              {orderedColumns.map((c: TableColumn) => (
                <th
                  id={`column_${c.key}`}
                  // onMouseEnter={() => initColumnWidth(c.key)}
                  key={c.label}
                  className={`
                    USHell_Table_th
                    ${
                      tableColors?.header ||
                      'bg-tableHead dark:bg-tableHeadDark hover:bg-tableHover dark:hover:bg-tableHoverDark border-b-2 border-tableBorder dark:border-tableBorderDark'
                    }
                  cursor-pointer select-none`}
                  draggable
                  onDragStart={(e) => handleDragStart(e, c.key)}
                  onDragOver={(e) => handleDragOver(e, c.key)}
                  onDrop={(e) => handleDrop(e, c.key)}
                  onDragEnd={handleDragEnd}
                  onClick={(e) => {
                    if (c.sortable) {
                      e.stopPropagation()
                      e.preventDefault()
                      toggleSorting(c.key)
                    }
                  }}
                  style={
                    c.key in columnWidths
                      ? { width: getColumnWidth(c.key) }
                      : { minWidth: c.minCellLength }
                  }
                >
                  <div className='flex items-center justify-between '>
                    <div className='flex items-center gap-1 px-4 py-2'>
                      {c.label}
                      {c.sortable && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            toggleSorting(c.key)
                          }}
                          className='pl-2'
                        >
                          {!sortingParams.find((sf) => sf.fieldName == c.key) && (
                            <SwitchIcon></SwitchIcon>
                          )}
                          {sortingParams.find((sf) => sf.fieldName == c.key)?.descending && (
                            <BarsArrowDownIcon className='text-blue-600 dark:text-blue-400'></BarsArrowDownIcon>
                          )}
                          {sortingParams.find((sf) => sf.fieldName == c.key) &&
                            !sortingParams?.find((sf) => sf.fieldName == c.key)!.descending && (
                              <BarsArrowUpIcon className='text-blue-600 dark:text-blue-400'></BarsArrowUpIcon>
                            )}
                        </button>
                      )}
                      <div className='z-50'>
                        {c.renderFilter && (onFilterChanged || useClientFilter) && (
                          <button
                            id={`${refId}_Filter_Button_${c.fieldName}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              e.preventDefault()
                              onSetFilterVisible(c.fieldName, true)
                            }}
                            className={`${
                              filterByColumn[c.fieldName] ? 'bg-green-300 dark:bg-green-800' : ''
                            }  rounded-lg p-1`}
                          >
                            <FunnelIcon size={4}></FunnelIcon>
                          </button>
                        )}
                      </div>
                    </div>
                    <div
                      draggable
                      style={{ cursor: 'ew-resize' }}
                      className='resize-handle p-4 bg-transparent'
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => {}}
                      onMouseDown={(e) => handleResizeMouseDown(e, c)}
                      // onDragStart={(e: any) => {
                      //   e.dataTransfer.dropEffect = 'move'
                      //   e.dataTransfer.effectAllowed = 'all'
                      //   const img = new Image()
                      //   // img.src = "example.gif";
                      //   e.dataTransfer.setDragImage(img, 10, 10)
                      //   e.defaultPrevented = false
                      //   e.dataTransfer.defaultPrevented = false
                      //   initColumnWidth()
                      //   setDragStartWidth(getColumnWidth(c.key))
                      //   setDragStartWidthNext(getColumnWidthNext(c.key))
                      //   setDragStartX(e.clientX)
                      // }}
                      // onDragEnd={(e) => {
                      //   setDragStartWidth(0)
                      //   setDragStartX(0)
                      // }}
                      // onDragOver={(e) => e.preventDefault()}
                      // onDragLeave={(e) => e.preventDefault()}
                      // onDrag={(e: any) => {
                      //   e.preventDefault()
                      //   if (e.clientX == 0) {
                      //     return
                      //   }
                      //   const widhtDelta = e.clientX - dragStartX
                      //   handleResize(c.key, widhtDelta)
                      // }}
                    ></div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          {Object.keys(filterVisible)
            .filter((fvk) => filterVisible[fvk])
            .map((fvk) => {
              // This cannot be inside thead because thead is sticky and children of sticky elements can never overlap the sticky parents
              const c: TableColumn | undefined = columns.find((cn) => cn.fieldName == fvk)
              if (!c) return null
              return (
                <Dropdown
                  key={fvk}
                  refId={`${refId}_Filter_Button_${fvk}`}
                  setIsOpen={(o) => onSetFilterVisible(fvk, o)}
                >
                  <div
                    className='bg-bg1 dark:bg-bg1dark z-50 relative flex flex-col overflow-hidden
                                   border-2 border-bg4 dark:border-bg4dark shadow-lg shadow-black'
                    onClick={(e) => {
                      e.stopPropagation()
                    }}
                  >
                    {c.renderFilter &&
                      c.renderFilter(
                        filterByColumn[fvk],
                        (f: any) => onColumnFilterChange(f, c),
                        c,
                        records,
                      )}
                  </div>
                </Dropdown>
              )
            })}
          <tbody className='overflow-auto h-full'>
            {rows.map((row, i) => {
              const r: any = row.record
              const renderRow = (
                <tr
                  key={row.key}
                  className={`border-t border-b border-tableBorder dark:border-tableBorderDark  ${
                    selectedKeySet.has(row.key)
                      ? 'bg-prim1 dark:bg-prim2Dark text-textonedark'
                      : `${tableColors?.cell ? tableColors.cell : 'bg-table dark:bg-tableDark'} ${
                          tableColors?.cellHover
                            ? tableColors.cellHover
                            : 'hover:bg-tableHover dark:hover:bg-tableHoverDark'
                        }  `
                  } text-sm`}
                  onClick={(e) => onRowClick(row.key, e)}
                  onDoubleClick={() => onRowDoubleClick(r)}
                >
                  {expandableRowProps && expandableRowProps.rowExpandable(r) && (
                    <td
                      className={`px-4 py-${
                        rowHeight !== undefined ? rowHeight : 4
                      } font-medium text-gray-900 whitespace-nowrap dark:text-white`}
                      style={
                        'column_expand' in columnWidths
                          ? { width: getColumnWidth('column_expand') }
                          : { width: 30 }
                      }
                    >
                      <button
                        id={`expand_${i}`}
                        className='rounded-md hover:text-blue-600'
                        onClick={(e) => onToggleRowExpand(row.key)}
                      >
                        {rowExpanded[row.key] ? (
                          <MinusCircleIcon></MinusCircleIcon>
                        ) : (
                          <PlusCircleIcon></PlusCircleIcon>
                        )}
                      </button>
                    </td>
                  )}
                  {orderedColumns.map((c, j) => (
                    <td
                      id={`table_cell_${j}_${i}`}
                      key={j}
                      className={` border-y-0 border-backgroundfour dark:border-backgroundfourdark px-4 py-${
                        rowHeight !== undefined ? rowHeight : 4
                      } font-normal text-gray-900 whitespace-nowrap dark:text-white overflow-hidden`}
                      style={
                        c.key in columnWidths ? { width: getColumnWidth(c.key) } : { maxWidth: 300 }
                      }
                    >
                      <div className='flex items-center'>
                        {isParent && j == 0 && showTree && (
                          <div
                            style={{ marginLeft: `${row.depth * 20}px` }}
                            className='w-6 h-6 items-center align-middle content-center '
                          >
                            {row.hasChildren && (
                              <div
                                className='cursor-pointer'
                                onClick={(e) => {
                                  e.preventDefault()
                                  e.stopPropagation()
                                  toggleRowOpen(row.key)
                                }}
                                onDoubleClick={(e) => {
                                  e.stopPropagation()
                                  e.preventDefault()
                                }}
                              >
                                <ChevronRightIcon
                                  size={1.0}
                                  strokeWidth={3.5}
                                  rotate={isRowOpen(row.key) ? 90 : 0}
                                ></ChevronRightIcon>
                              </div>
                            )}
                          </div>
                        )}
                        {getDisplay(
                          c.fieldName in r ? r[c.fieldName] : r[lowerFirstLetter(c.fieldName)],
                          c,
                          r,
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              )
              if (!isParentRowOpen(i)) return null
              return rowExpanded[row.key] ? (
                <React.Fragment key={row.key}>
                  {renderRow}
                  <tr className=''>
                    <td className='' colSpan={orderedColumns.length + 1}>
                      {expandableRowProps?.renderExpandedRow(r)}
                    </td>
                  </tr>
                </React.Fragment>
              ) : (
                renderRow
              )
            })}
          </tbody>
        </table>
      </div>

      {pagingParams &&
        onPagingParamsChange &&
        (!totalCount || totalCount > (records ? records.length : 0)) && (
          <Paging
            pagingParams={pagingParams}
            total={totalCount ? totalCount : 0}
            onPagingParamsChange={onPagingParamsChange}
            pageSizes={pageSizes}
          ></Paging>
        )}
    </div>
  )
}

export default Table
