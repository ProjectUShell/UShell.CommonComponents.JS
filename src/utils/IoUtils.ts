import { LogicalExpression, SortingField } from 'fusefx-repositorycontract'
import { FieldSchema } from 'fusefx-modeldescription'
import { IDataSource } from 'ushell-modulebase'
import { TableColumn } from '../components/guifad/_Organisms/Table'
import { capitalizeFirstLetter, lowerFirstLetter } from './StringUtils'

const chunkSize: number = 1000
const maxPageNumber: number = 1000

type SvFormat = { separator: string; extension: string; mimeType: string }
const csvFormat: SvFormat = { separator: ';', extension: 'csv', mimeType: 'text/csv' }
const tsvFormat: SvFormat = {
  separator: '\t',
  extension: 'tsv',
  mimeType: 'text/tab-separated-values',
}

export function exportToCsv(
  dataSource: IDataSource,
  filter: LogicalExpression,
  sortingParams: SortingField[],
): Promise<Blob> {
  return exportRaw(dataSource, filter, sortingParams, csvFormat)
}

export function exportToTsv(
  dataSource: IDataSource,
  filter: LogicalExpression,
  sortingParams: SortingField[],
): Promise<Blob> {
  return exportRaw(dataSource, filter, sortingParams, tsvFormat)
}

export function exportTableToCsv(
  dataSource: IDataSource,
  filter: LogicalExpression,
  sortingParams: SortingField[],
  columns: TableColumn[],
): Promise<Blob> {
  return exportTable(dataSource, filter, sortingParams, columns, csvFormat)
}

export function exportTableToTsv(
  dataSource: IDataSource,
  filter: LogicalExpression,
  sortingParams: SortingField[],
  columns: TableColumn[],
): Promise<Blob> {
  return exportTable(dataSource, filter, sortingParams, columns, tsvFormat)
}

function exportRaw(
  dataSource: IDataSource,
  filter: LogicalExpression,
  sortingParams: SortingField[],
  format: SvFormat,
): Promise<Blob> {
  const fields: FieldSchema[] = dataSource.entitySchema?.fields ?? []
  const header: string = serializeLine(
    fields.map((f) => f.name),
    format.separator,
  )
  return readAllRecords(dataSource, filter, sortingParams).then((records) => {
    const lines: string[] = records.map((r) =>
      serializeLine(
        fields.map((f) => getFieldValue(r, f.name)),
        format.separator,
      ),
    )
    return createFile([header, ...lines], dataSource, format)
  })
}

function exportTable(
  dataSource: IDataSource,
  filter: LogicalExpression,
  sortingParams: SortingField[],
  columns: TableColumn[],
  format: SvFormat,
): Promise<Blob> {
  const header: string = serializeLine(
    columns.map((c) => c.label),
    format.separator,
  )
  return readAllRecords(dataSource, filter, sortingParams).then((records) => {
    const lines: string[] = records.map((r) =>
      serializeLine(
        columns.map((c) => {
          const cellValue: any = getFieldValue(r, c.fieldName)
          return c.onRenderCell ? c.onRenderCell(cellValue, r) : cellValue
        }),
        format.separator,
      ),
    )
    return createFile([header, ...lines], dataSource, format)
  })
}

/**
 * Reads all records page by page. Stops when a page is shorter than the chunk size
 * or when all records (`total` = number of matching records) have been read.
 */
export function readAllRecords(
  dataSource: IDataSource,
  filter: LogicalExpression,
  sortingParams: SortingField[],
  pageSize: number = chunkSize,
): Promise<any[]> {
  const result: any[] = []
  const readPage = (pageNumber: number): Promise<any[]> =>
    dataSource
      .getRecords(filter, { pageNumber: pageNumber, pageSize: pageSize }, sortingParams)
      .then((pl) => {
        const page: any[] = pl?.page ?? []
        result.push(...page)
        const total: number | undefined = typeof pl?.total === 'number' ? pl.total : undefined
        const isLastPage: boolean =
          page.length == 0 ||
          page.length < pageSize ||
          (total !== undefined && result.length >= total) ||
          pageNumber >= maxPageNumber
        return isLastPage ? result : readPage(pageNumber + 1)
      })
  return readPage(1)
}

function createFile(lines: string[], dataSource: IDataSource, format: SvFormat): Blob {
  const content: string = lines.map((l) => l + '\r\n').join('')
  const fileName: string = `${dataSource.entitySchema?.name || 'export'}.${format.extension}`
  const type: string = `${format.mimeType};charset=utf-8`
  // a File is a Blob with a name, which is used by saveFile
  if (typeof File !== 'undefined') {
    return new File([content], fileName, { type })
  }
  return new Blob([content], { type })
}

function getFieldValue(record: any, fieldName: string): any {
  if (!record || !fieldName) return undefined
  if (fieldName in record) return record[fieldName]
  if (lowerFirstLetter(fieldName) in record) return record[lowerFirstLetter(fieldName)]
  if (capitalizeFirstLetter(fieldName) in record) return record[capitalizeFirstLetter(fieldName)]
  return undefined
}

function serializeLine(values: any[], separator: string): string {
  return values.map((v) => escapeSvValue(v, separator)).join(separator)
}

function valueToText(value: any): string {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return isNaN(value.getTime()) ? '' : value.toISOString()
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch (e) {
      return String(value)
    }
  }
  return String(value)
}

/**
 * Converts a value to a cell of a CSV/TSV file:
 * - objects are written as JSON
 * - values starting with = + - @ (or tab / carriage return) are prefixed with an apostrophe,
 *   so spreadsheet programs do not execute them as formula (CSV injection); numbers are not affected
 * - values containing the separator, quotes or line breaks are quoted ("" escapes a quote)
 */
export function escapeSvValue(value: any, separator: string): string {
  let text: string = valueToText(value)
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) {
    text = "'" + text
  }
  if (
    text.includes(separator) ||
    text.includes('"') ||
    text.includes('\n') ||
    text.includes('\r')
  ) {
    text = '"' + text.replace(/"/g, '""') + '"'
  }
  return text
}

export const saveFile = async (blob: any, fileName?: string) => {
  const a = document.createElement('a')
  a.download = fileName || (typeof blob?.name === 'string' && blob.name) || 'export.txt'
  a.href = URL.createObjectURL(blob)
  a.addEventListener('click', (e) => {
    setTimeout(() => URL.revokeObjectURL(a.href), 30 * 1000)
  })
  a.click()
}
