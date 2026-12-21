/*
 * Reads the values of an Excel workbook (.xlsx) without a library: ZIP archive, workbook, shared
 * strings, date formats, sheets. No formulas (their stored results are read), no styles, no charts.
 */
import { formatMinutes } from '../controls/businessValues'
import type { TableCell } from './tableFile'

/** unpacked size of one part: protects against files that unpack to gigabytes */
const maxPartSize = 300 * 1024 * 1024

interface ZipEntry {
  method: number
  start: number
  size: number
}

const invalid = () => new Error('The file is damaged or no Excel workbook (.xlsx).')

/** name -> position of the packed data, from the directory at the end of the archive */
function readDirectory(bytes: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = bytes.length - 22
  while (end >= 0 && view.getUint32(end, true) != 0x06054b50) end--
  if (end < 0) throw invalid()
  const count: number = view.getUint16(end + 10, true)
  let p: number = view.getUint32(end + 16, true)
  const result = new Map<string, ZipEntry>()
  const decoder = new TextDecoder()
  for (let i = 0; i < count; i++) {
    if (view.getUint32(p, true) != 0x02014b50) throw invalid()
    const nameLength: number = view.getUint16(p + 28, true)
    const local: number = view.getUint32(p + 42, true)
    const name: string = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength))
    result.set(name.replace(/^\//, '').toLowerCase(), {
      method: view.getUint16(p + 10, true),
      size: view.getUint32(p + 20, true),
      // the lengths in the local header can differ from the directory
      start: local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true),
    })
    p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true)
  }
  return result
}

async function unpack(bytes: Uint8Array, entry: ZipEntry): Promise<string> {
  const packed: Uint8Array = bytes.subarray(entry.start, entry.start + entry.size)
  if (entry.method == 0) return new TextDecoder().decode(packed)
  if (entry.method != 8) throw invalid()
  const stream = new DecompressionStream('deflate-raw')
  const writer = stream.writable.getWriter()
  // errors arrive at the reader as well
  writer.write(packed as Uint8Array<ArrayBuffer>).catch(() => undefined)
  writer.close().catch(() => undefined)
  const reader = stream.readable.getReader()
  const decoder = new TextDecoder()
  const parts: string[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > maxPartSize) {
      reader.cancel().catch(() => undefined)
      throw new Error('The workbook is too large.')
    }
    parts.push(decoder.decode(value, { stream: true }))
  }
  return parts.join('') + decoder.decode()
}

function parseXml(text: string): Element {
  // workbooks never contain a document type; it could define nested entities
  if (/<!DOCTYPE/i.test(text)) throw invalid()
  const document: Document = new DOMParser().parseFromString(text, 'application/xml')
  if (!document.documentElement || document.getElementsByTagName('parsererror').length > 0)
    throw invalid()
  return document.documentElement
}

/** by local name: some programs write a prefix (`x:row`) */
const childrenOf = (e: Element | undefined, name: string): Element[] =>
  e ? Array.from(e.children).filter((c) => c.localName == name) : []
const childOf = (e: Element | undefined, name: string): Element | undefined =>
  childrenOf(e, name)[0]

/** the text of a shared or inline string, without the phonetic readings of Japanese texts */
const stringOf = (e: Element | undefined): string =>
  !e
    ? ''
    : [...childrenOf(e, 't'), ...childrenOf(e, 'r').flatMap((r) => childrenOf(r, 't'))]
        .map((t) => t.textContent ?? '')
        .join('')
        // characters XML cannot store
        .replace(/_x([0-9A-F]{4})_/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

/** 'BC12' -> 54 */
function columnOf(reference: string): number {
  let result = 0
  for (const c of reference) {
    const code: number = c.charCodeAt(0) - 64
    if (code < 1 || code > 26) break
    result = result * 26 + code
  }
  return result - 1
}

type NumberStyle = 'date' | 'duration' | 'percent' | { digits: number } | null

/** what a number format says about the value: a date, a percentage, leading zeros */
export function numberStyleOf(id: number, code: string | undefined): NumberStyle {
  if (code === undefined) {
    if (id == 46) return 'duration'
    if ((id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47)) return 'date'
    if (id >= 50 && id <= 58) return 'date'
    return id == 9 || id == 10 ? 'percent' : null
  }
  const plain: string = code
    .split(';')[0]
    // texts, escaped characters, colors and currencies ([h] is a duration)
    .replace(/"[^"]*"|\\.|_.|\*.|\[(?!h+\]|m+\]|s+\])[^\]]*\]/gi, '')
  if (/\[h+\]/i.test(plain)) return 'duration'
  if (/[ymdhs]/i.test(plain)) return 'date'
  if (plain.includes('%')) return 'percent'
  return /^0{2,}$/.test(plain) ? { digits: plain.length } : null
}

const two = (n: number) => String(n).padStart(2, '0')

/** the serial number of Excel as 'YYYY-MM-DD', 'YYYY-MM-DDTHH:mm:ss' or 'HH:mm' (only a time) */
export function excelDate(serial: number, date1904 = false): string {
  // Excel believes in a February 29, 1900
  const days: number = date1904 ? serial + 1462 : serial < 60 ? serial + 1 : serial
  const d = new Date(Math.round((days - 25569) * 86400) * 1000)
  const time = `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`
  if (serial >= 0 && serial < 1) return time
  const date = d.toISOString().substring(0, 10)
  const seconds: string = two(d.getUTCSeconds())
  return time == '00:00' && seconds == '00' ? date : `${date}T${time}:${seconds}`
}

export interface Workbook {
  /** names of the visible sheets */
  sheets: string[]
  read: (sheet: string) => Promise<TableCell[][]>
}

export async function openWorkbook(bytes: Uint8Array): Promise<Workbook> {
  let directory: Map<string, ZipEntry>
  try {
    directory = readDirectory(bytes)
  } catch {
    throw invalid()
  }
  const part = async (name: string): Promise<Element | undefined> => {
    const entry: ZipEntry | undefined = directory.get(name.toLowerCase())
    return entry && parseXml(await unpack(bytes, entry))
  }
  const relationsOf = async (folder: string, file: string) => {
    const result = new Map<string, { type: string; target: string }>()
    childrenOf(await part(`${folder}_rels/${file}.rels`), 'Relationship').forEach((r) => {
      const target: string = r.getAttribute('Target') ?? ''
      result.set(r.getAttribute('Id') ?? '', {
        type: (r.getAttribute('Type') ?? '').split('/').pop()!,
        target: target.startsWith('/') ? target.substring(1) : folder + target,
      })
    })
    return result
  }

  const root = Array.from((await relationsOf('', '')).values()).find(
    (r) => r.type == 'officeDocument',
  )
  const main: string = root?.target ?? 'xl/workbook.xml'
  const workbook: Element | undefined = await part(main)
  if (!workbook || workbook.localName != 'workbook') throw invalid()
  const slash: number = main.lastIndexOf('/') + 1
  const relations = await relationsOf(main.substring(0, slash), main.substring(slash))
  const targetOf = (type: string): string | undefined =>
    Array.from(relations.values()).find((r) => r.type == type)?.target

  const sheets = childrenOf(childOf(workbook, 'sheets'), 'sheet')
    .filter((s) => !/hidden/i.test(s.getAttribute('state') ?? ''))
    .map((s) => {
      const id = Array.from(s.attributes).find((a) => a.localName == 'id')?.value ?? ''
      return { name: s.getAttribute('name') ?? '', relation: relations.get(id) }
    })
    // sheets that only contain a chart
    .filter((s) => s.relation?.type == 'worksheet')
  if (sheets.length == 0) throw new Error('The workbook contains no table.')

  const date1904: boolean = ['1', 'true'].includes(
    childOf(workbook, 'workbookPr')?.getAttribute('date1904') ?? '',
  )
  const strings: string[] = childrenOf(
    await part(targetOf('sharedStrings') ?? 'xl/sharedStrings.xml'),
    'si',
  ).map(stringOf)
  const styles: Element | undefined = await part(targetOf('styles') ?? 'xl/styles.xml')
  const codes = new Map<number, string>()
  childrenOf(childOf(styles, 'numFmts'), 'numFmt').forEach((f) =>
    codes.set(Number(f.getAttribute('numFmtId')), f.getAttribute('formatCode') ?? ''),
  )
  const numberStyles: NumberStyle[] = childrenOf(childOf(styles, 'cellXfs'), 'xf').map((x) => {
    const id = Number(x.getAttribute('numFmtId') ?? 0)
    return numberStyleOf(id, codes.get(id))
  })

  const cellOf = (c: Element): TableCell => {
    const type: string = c.getAttribute('t') ?? 'n'
    if (type == 'inlineStr') return stringOf(childOf(c, 'is')) || null
    const text: string = childOf(c, 'v')?.textContent ?? ''
    if (text == '') return null
    if (type == 's') return strings[Number(text)] || null
    if (type == 'b') return text == '1'
    if (type == 'd') return text.replace(/T00:00:00(\.0+)?Z?$/, '')
    if (type != 'n') return text
    const n = Number(text)
    if (Number.isNaN(n)) return text
    const style: NumberStyle = numberStyles[Number(c.getAttribute('s') ?? 0)] ?? null
    if (style == 'duration') return `${n < 0 ? '-' : ''}${formatMinutes(Math.abs(n) * 1440)}`
    if (style == 'date') return excelDate(n, date1904)
    // 0.19 shown as 19 %: without the rounding errors of the multiplication
    if (style == 'percent') return `${Number((n * 100).toPrecision(12))}%`
    if (style && Number.isInteger(n) && n >= 0) return String(n).padStart(style.digits, '0')
    return n
  }

  return {
    sheets: sheets.map((s) => s.name),
    read: async (name) => {
      const sheet = sheets.find((s) => s.name == name) ?? sheets[0]
      const data = childOf(await part(sheet.relation!.target), 'sheetData')
      const rows: TableCell[][] = []
      childrenOf(data, 'row').forEach((row) => {
        // empty rows and cells are not stored
        const index = Number(row.getAttribute('r') ?? rows.length + 1) - 1
        // a single cell far below must not create a million rows
        if (index > 1048576 || index < rows.length) throw invalid()
        const cells: TableCell[] = []
        childrenOf(row, 'c').forEach((c) => {
          const reference: string | null = c.getAttribute('r')
          const column: number = reference ? columnOf(reference) : cells.length
          const value: TableCell = cellOf(c)
          if (value === null || column < 0 || column > 16383) return
          while (cells.length < column) cells.push(null)
          cells[column] = value
        })
        if (cells.length == 0) return
        while (rows.length < index) rows.push([])
        rows.push(cells)
      })
      return rows
    },
  }
}
