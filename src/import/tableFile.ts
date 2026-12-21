/*
 * Reads CSV, TSV, texts copied from Excel and .xlsx workbooks as rows of cells.
 */
import { openWorkbook } from './xlsx'

/**
 * CSV: always texts. Excel: also numbers and booleans; dates are 'YYYY-MM-DD' (with 'THH:mm:ss' when
 * there is a time), percentages '19%'
 */
export type TableCell = string | number | boolean | null

export type TableSeparator = ';' | ',' | '\t' | '|'
export type TableEncoding = 'utf-8' | 'windows-1252' | 'utf-16le' | 'utf-16be'

export interface TableFileOptions {
  /** CSV: default is recognized */
  separator?: TableSeparator
  /** CSV: default is recognized (UTF-8, UTF-16 with mark, otherwise Windows-1252) */
  encoding?: TableEncoding
  /** Excel: name of the sheet, default the first one */
  sheet?: string
}

export interface TableFile {
  kind: 'csv' | 'xlsx'
  /** the rows as in the file; empty cells are null, rows can have different lengths */
  rows: TableCell[][]
  separator?: TableSeparator
  /** not for texts */
  encoding?: TableEncoding
  sheet?: string
  sheets?: string[]
}

const separators: TableSeparator[] = [';', '\t', ',', '|']

/** the rows of a CSV text (RFC 4180): quoted cells can contain separators and line breaks */
export function parseCsv(text: string, separator: TableSeparator = ';'): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  let wasQuoted = false
  const endCell = () => {
    // written by `escapeSvValue` so that Excel does not execute the text
    row.push(/^'[=+\-@]/.test(cell) ? cell.substring(1) : cell)
    cell = ''
    wasQuoted = false
  }
  for (let i = 0; i < text.length; i++) {
    const c: string = text[i]
    if (quoted) {
      if (c != '"') cell += c
      else if (text[i + 1] == '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (c == '"' && cell.trim() == '' && !wasQuoted) {
      quoted = true
      wasQuoted = true
      cell = ''
    } else if (c == separator) endCell()
    else if (c == '\n' || c == '\r') {
      if (c == '\r' && text[i + 1] == '\n') i++
      endCell()
      rows.push(row)
      row = []
    } else cell += c
  }
  if (cell != '' || wasQuoted || row.length > 0) {
    endCell()
    rows.push(row)
  }
  return rows
}

/** the separator that splits most of the first rows into the same number of cells */
export function detectSeparator(text: string): TableSeparator {
  const sample: string = text.substring(0, 20000)
  let best: TableSeparator = ';'
  let bestScore = 0
  separators.forEach((s) => {
    const counts: number[] = parseCsv(sample, s)
      .slice(0, 30)
      .map((r) => r.length)
      .filter((n) => n > 1)
    if (counts.length == 0) return
    const usual: number = [...counts].sort((a, b) => a - b)[Math.floor(counts.length / 2)]
    const score: number = counts.filter((n) => n == usual).length * 100 + Math.min(usual, 99)
    if (score > bestScore) {
      best = s
      bestScore = score
    }
  })
  return best
}

function detectEncoding(bytes: Uint8Array): TableEncoding {
  if (bytes[0] == 0xff && bytes[1] == 0xfe) return 'utf-16le'
  if (bytes[0] == 0xfe && bytes[1] == 0xff) return 'utf-16be'
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    return 'utf-8'
  } catch {
    // "CSV" of Excel on Windows
    return 'windows-1252'
  }
}

function tableOfText(source: string, options: TableFileOptions): TableFile {
  let text: string = source.replace(/^\ufeff/, '')
  // a line for Excel, not part of the data
  const hint = text.match(/^"?sep=(.)"?\r?\n/i)
  if (hint) text = text.substring(hint[0].length)
  const hinted = separators.find((s) => s == hint?.[1])
  const separator: TableSeparator = options.separator ?? hinted ?? detectSeparator(text)
  const rows: TableCell[][] = parseCsv(text, separator).map((r) =>
    r.map((c) => (c.trim() == '' ? null : c)),
  )
  return { kind: 'csv', rows, separator }
}

/**
 * Reads a CSV or Excel file, or a text copied from Excel. Separator and encoding are recognized.
 *
 * @example
 * const { rows } = await readTable(file)
 */
export async function readTable(
  source: Blob | string,
  options: TableFileOptions = {},
): Promise<TableFile> {
  if (typeof source == 'string') return tableOfText(source, options)
  const bytes = new Uint8Array(await readBytes(source))
  const starts = (...b: number[]) => b.every((x, i) => bytes[i] == x)
  if (starts(0xd0, 0xcf, 0x11, 0xe0))
    throw new Error(
      'Excel files of the old format (.xls) and files with a password cannot be read. Save the file as .xlsx or .csv without a password.',
    )
  if (starts(0x50, 0x4b)) {
    const workbook = await openWorkbook(bytes)
    const sheet: string = workbook.sheets.find((s) => s == options.sheet) ?? workbook.sheets[0]
    return { kind: 'xlsx', rows: await workbook.read(sheet), sheet, sheets: workbook.sheets }
  }
  const encoding: TableEncoding = options.encoding ?? detectEncoding(bytes)
  const text: string = new TextDecoder(encoding).decode(bytes)
  if (text.substring(0, 1000).includes('\0'))
    throw new Error('This is no table. Choose a .csv or .xlsx file.')
  return { ...tableOfText(text, options), encoding }
}

function readBytes(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer == 'function') return blob.arrayBuffer()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(blob)
  })
}
