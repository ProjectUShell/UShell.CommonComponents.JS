import React from 'react'
import { LogicalExpression, PagingParams, SortingField } from 'fusefx-repositorycontract'
import Table, { ExpandableProps, TableColumn } from '../components/guifad/_Organisms/Table'

/**
 * @deprecated use `DataTable`. Shell with the props of the former guifad Table2 (one selected
 * record); rendered by the Table shell, i.e. by `DataTable`.
 */
const Table2: React.FC<{
  columns: TableColumn[]
  records: any[]
  className?: string
  onRecordEnter?: (r: any) => void
  onSelectedRecordsChange?: (selectedRecords: any[]) => void
  selectedRecord?: any
  pagingParams?: PagingParams
  totalCount?: number
  onPagingParamsChange?: (p: PagingParams) => void
  initialSortingParams?: SortingField[]
  onSortingParamsChange?: (sortingParams: SortingField[]) => void
  initialFilters?: { [c: string]: LogicalExpression }
  onFilterChanged?: (filterByColumn: { [c: string]: LogicalExpression }) => void
  expandableRowProps?: ExpandableProps
  rowHeight?: number
}> = ({ selectedRecord, onSortingParamsChange, ...props }) => (
  <Table
    {...props}
    selectedRecords={selectedRecord ? [selectedRecord] : undefined}
    onSortingParamsChange={onSortingParamsChange ? (sp) => onSortingParamsChange(sp) : undefined}
  />
)

export type { ExpandableProps }
export default Table2
