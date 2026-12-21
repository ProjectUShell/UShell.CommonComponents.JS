/*
 * Logic of the import assistant without user interface: which column belongs to which field, how
 * texts become values, which rows are new, known, repeated or wrong.
 */
import { formatCellValue } from '../controls/dataTableModel'
import { normalizeCode, parseMinutes, parseMonth, parseTime } from '../controls/businessValues'
import { escapeSvValue } from '../utils/IoUtils'
import { SchemaFormField, validateFieldValue } from '../binding/schemaFields'
import { formatValue } from '../binding/valueFormats'
import type { TableCell } from './tableFile'

/** a field that can be filled by an import; only name and label are needed */
export interface ImportField extends Partial<SchemaFormField> {
  name: string
  label: string
  /** further headings that mean this field, e.g. `['Last name', 'Surname']` */
  aliases?: string[]
  /** finds the values (keys) for the texts of a file, e.g. the bank for its name */
  resolve?: (texts: string[], signal?: AbortSignal) => Promise<Map<string, ImportMatch[]>>
}
export interface ImportMatch {
  value: unknown
  label: string
}
/** internal: with all properties of a form field */
export type CompleteImportField = SchemaFormField & Pick<ImportField, 'aliases' | 'resolve'>

export type DateOrder = 'dmy' | 'mdy'
export type DecimalSign = ',' | '.'

export interface ImportSettings {
  /** field name -> index of the column */
  columns: { [field: string]: number }
  /** field name -> the same value for all new records */
  constants: { [field: string]: unknown }
  /** how numbers are written; null: not clear */
  decimalSign: DecimalSign | null
  /** how 01/02/2026 is meant; null: not clear */
  dateOrder: DateOrder | null
  /** fields that identify a record */
  keyFields: string[]
  /** what happens to records that exist already */
  existing: 'skip' | 'update'
}

export type ImportRowStatus = 'new' | 'update' | 'skip' | 'error' | 'done'

export interface ImportRow {
  /** number of the row in the file, starting with 1 */
  row: number
  cells: TableCell[]
  /** field name -> value; for updates without empty cells and fixed values */
  values: { [field: string]: unknown }
  /** what the file (or the correction) says, field name -> text */
  texts: { [field: string]: string }
  errors: { [field: string]: string }
  /** why the row is skipped or wrong, when it belongs to no single field */
  message?: string
  status: ImportRowStatus
  /** the record that has the same key */
  existing?: any
  /** fields with a corrected value */
  corrected: string[]
}

export function completeField(field: ImportField): CompleteImportField {
  return {
    kind: 'text',
    fieldType: 'String',
    required: false,
    settableOnCreate: true,
    settableOnUpdate: true,
    isKey: false,
    dbGenerated: false,
    ...field,
  }
}

/** without a referenced entity a correction is a text that is looked up like the ones of the file */
export const isResolvedText = (f: CompleteImportField): boolean =>
  !!f.resolve && !f.lookupEntityName

const isEmpty = (v: unknown): boolean =>
  v === null || v === undefined || (typeof v == 'string' && v.trim() == '')

/** for comparing: 'Straße / Nr.' and 'strasse nr' are the same */
export const plainText = (text: string): string =>
  text
    .toLocaleLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '')

// ------------------------------------------------------------------ columns

/** the first row that looks like headings (texts only, as wide as the data); -1: there is none */
export function guessHeaderRow(rows: TableCell[][]): number {
  const first: TableCell[][] = rows.slice(0, 20)
  const filled = (r: TableCell[]): number => r.filter((c) => !isEmpty(c)).length
  const width: number = Math.max(0, ...first.map(filled))
  const index: number = first.findIndex((r) => filled(r) > width / 2)
  if (index < 0) return -1
  const texts: TableCell[] = rows[index].filter((c) => !isEmpty(c))
  const isHeading = (c: TableCell) => typeof c == 'string' && /\p{L}/u.test(c)
  return texts.every(isHeading) && new Set(texts).size == texts.length ? index : -1
}

export interface ImportColumn {
  index: number
  /** the heading, or 'Column C' */
  title: string
}

export function columnsOf(rows: TableCell[][], headerRow: number): ImportColumn[] {
  const width: number = rows.reduce((n, r) => Math.max(n, r.length), 0)
  const letters = (i: number): string =>
    (i >= 26 ? letters(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26))
  return Array.from({ length: width }, (_, index) => {
    const heading: TableCell | undefined = headerRow >= 0 ? rows[headerRow]?.[index] : null
    return { index, title: isEmpty(heading) ? `Column ${letters(index)}` : String(heading).trim() }
  })
}

/** columns with the same name first, then unique similar ones ('E-Mail address' -> 'E-Mail') */
export function guessColumns(
  columns: ImportColumn[],
  fields: ImportField[],
): { [field: string]: number } {
  const result: { [field: string]: number } = {}
  const free = () => columns.filter((c) => !Object.values(result).includes(c.index))
  const open = () => fields.filter((f) => !(f.name in result))
  const namesOf = (f: ImportField) =>
    [f.name, f.label, ...(f.aliases ?? [])].map(plainText).filter(Boolean)
  open().forEach((f) => {
    const names: string[] = namesOf(f)
    const hit = free().find((c) => names.includes(plainText(c.title)))
    if (hit) result[f.name] = hit.index
  })
  const similar = (f: ImportField, c: ImportColumn): boolean => {
    const title: string = plainText(c.title)
    return namesOf(f).some(
      (n) => Math.min(n.length, title.length) >= 4 && (title.includes(n) || n.includes(title)),
    )
  }
  const pairs = open().map((f) => ({ f, hits: free().filter((c) => similar(f, c)) }))
  pairs.forEach(({ f, hits }) => {
    // only when neither the field nor the column fits to another one
    if (hits.length == 1 && pairs.filter((p) => p.hits.includes(hits[0])).length == 1)
      result[f.name] = hits[0].index
  })
  return result
}

// ------------------------------------------------------------------ numbers and dates

/** the amount without currency, percent sign, blanks and a minus at the end */
function numberText(text: string): string {
  const t: string = text
    .replace(/[\s\u00a0\u202f'’]/g, '')
    .replace(/\u2212/g, '-')
    .replace(/^([-+]?)(?:[A-Z]{3}|[€$£¥])/, '$1')
    .replace(/(?:[A-Z]{3}|[€$£¥%])$/, '')
  return /^[^-].*-$/.test(t) ? '-' + t.slice(0, -1) : t
}

/** strict: 1.23 is no number when '.' separates thousands. NaN when it is no number */
export function parseNumberText(text: string, decimal: DecimalSign): number {
  const group: string = decimal == ',' ? '\\.' : ','
  const t: string = numberText(text)
  const point: string = decimal == ',' ? ',' : '\\.'
  if (!new RegExp(`^[-+]?(\\d{1,3}(${group}\\d{3})+|\\d+)?(${point}\\d+)?$`).test(t)) return NaN
  if (!/\d/.test(t)) return NaN
  return Number(t.replace(new RegExp(group, 'g'), '').replace(decimal, '.'))
}

/**
 * Which decimal sign the texts use: the one that reads all of them. 'unclear' when both do and the
 * numbers would differ (1.234), null when it does not matter
 */
export function detectDecimalSign(texts: string[]): DecimalSign | 'unclear' | null {
  return decide(
    texts,
    (t) => parseNumberText(t, ','),
    (t) => parseNumberText(t, '.'),
    ',' as DecimalSign,
    '.' as DecimalSign,
    (n) => Number.isNaN(n),
  )
}

const two = (n: number | string) => String(n).padStart(2, '0')

/** 'YYYY-MM-DD' (or with 'THH:mm:ss'), null when the text is no date. Years: 00-29 is 20xx */
export function parseDateText(text: string, order: DateOrder): string | null {
  const m = text
    .trim()
    .match(
      /^(\d{1,4})([-/.])\s?(\d{1,2})\2\s?(\d{1,4})\.?(?:(?:T|,?\s+)(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?\s*(?:(a|p)\.?m\.?)?(Z|[-+]\d{2}:?\d{2})?)?$/i,
    )
  if (!m) return null
  const [, a, sign, b, c, h, minute, s, half, zone] = m
  let [y, month, d]: string[] = [a, b, c]
  if (a.length < 3) {
    if (c.length != 2 && c.length != 4) return null
    // 31.12.2026 is always day first
    ;[y, month, d] = order == 'dmy' || sign == '.' ? [c, b, a] : [c, a, b]
    if (y.length == 2) y = String(Number(y) + (Number(y) < 30 ? 2000 : 1900))
  } else if (a.length != 4 || c.length > 2) return null
  const check = new Date(Date.UTC(Number(y), Number(month) - 1, Number(d)))
  if (check.getUTCMonth() != Number(month) - 1 || check.getUTCDate() != Number(d)) return null
  const date = `${y}-${two(month)}-${two(d)}`
  if (h === undefined) return date
  let hours = Number(h)
  if (half) {
    if (hours < 1 || hours > 12) return null
    hours = (hours % 12) + (half.toLowerCase() == 'p' ? 12 : 0)
  }
  if (hours > 23 || Number(minute) > 59 || Number(s ?? 0) > 59) return null
  if (zone) {
    // another time zone: as local time, like all other times
    const local = new Date(`${date}T${two(hours)}:${minute}:${s ?? '00'}${zone}`)
    if (Number.isNaN(local.getTime())) return null
    return (
      `${local.getFullYear()}-${two(local.getMonth() + 1)}-${two(local.getDate())}` +
      `T${two(local.getHours())}:${two(local.getMinutes())}:${two(local.getSeconds())}`
    )
  }
  return `${date}T${two(hours)}:${minute}:${s ?? '00'}`
}

/** like `detectDecimalSign`: is 01/02/2026 in January or in February? */
export function detectDateOrder(texts: string[]): DateOrder | 'unclear' | null {
  return decide(
    texts,
    (t) => parseDateText(t, 'dmy'),
    (t) => parseDateText(t, 'mdy'),
    'dmy' as DateOrder,
    'mdy' as DateOrder,
    (d) => d === null,
  )
}

function decide<R, V>(
  texts: string[],
  readA: (t: string) => V,
  readB: (t: string) => V,
  a: R,
  b: R,
  failed: (v: V) => boolean,
): R | 'unclear' | null {
  let onlyA = 0
  let onlyB = 0
  let differs = false
  texts.forEach((t) => {
    const x: V = readA(t)
    const y: V = readB(t)
    if (failed(x) && failed(y)) return
    if (failed(y)) onlyA++
    else if (failed(x)) onlyB++
    else if (x !== y) differs = true
  })
  if (onlyA > 0 && onlyB > 0) return 'unclear'
  if (onlyA > 0) return a
  if (onlyB > 0) return b
  return differs ? 'unclear' : null
}

const isDateField = (f: SchemaFormField) =>
  (f.kind == 'date' || f.kind == 'datetime') && f.valueFormat != 'month'
const isNumberField = (f: SchemaFormField) =>
  (f.kind == 'number' || f.kind == 'integer') && f.valueFormat != 'duration'

/** the texts of all columns that belong to number or date fields */
function textsOf(
  rows: TableCell[][],
  fields: SchemaFormField[],
  columns: ImportSettings['columns'],
  belongs: (f: SchemaFormField) => boolean,
): string[] {
  const indices: number[] = fields
    .filter((f) => belongs(f) && columns[f.name] !== undefined)
    .map((f) => columns[f.name])
  return rows.flatMap((r) =>
    indices.map((i) => r[i]).filter((c): c is string => typeof c == 'string' && !isEmpty(c)),
  )
}

export interface ImportFormats {
  decimalSign: DecimalSign | 'unclear' | null
  dateOrder: DateOrder | 'unclear' | null
}
/** null: the file contains nothing where it would matter */
export function detectFormats(
  rows: TableCell[][],
  fields: SchemaFormField[],
  columns: ImportSettings['columns'],
): ImportFormats {
  return {
    decimalSign: detectDecimalSign(textsOf(rows, fields, columns, isNumberField)),
    dateOrder: detectDateOrder(textsOf(rows, fields, columns, isDateField)),
  }
}

// ------------------------------------------------------------------ values

const yes = ['true', 'yes', 'y', 'ja', 'j', 'wahr', '1', 'x', 'on', 'oui', 'si']
const no = ['false', 'no', 'n', 'nein', 'falsch', '0', '-', 'off', 'non']
const excelError = /^#(N\/A|NV|REF!|BEZUG!|VALUE!|WERT!|DIV\/0!|NAME\?|NULL!|NUM!|ZAHL!)$/i

/** the value of a cell for a field, or what is wrong with it. Lookups are resolved later */
export function convertCell(
  cell: TableCell | undefined,
  field: SchemaFormField,
  formats: Pick<ImportSettings, 'decimalSign' | 'dateOrder'>,
): { value: unknown; error?: string } {
  if (cell === undefined || isEmpty(cell)) return { value: null }
  const text: string = String(cell).trim()
  const wrong = (error: string) => ({ value: undefined, error })
  if (excelError.test(text)) return wrong('The cell contains an error of Excel')

  switch (field.valueFormat) {
    case 'iban':
    case 'taxId':
    case 'vatId':
      return { value: normalizeCode(text) }
    case 'month': {
      const month: string | null = parseMonth(text)
      if (!month) return wrong('Enter a month, e.g. 12/2026')
      return { value: field.kind == 'text' ? month : `${month}-01` }
    }
    case 'duration': {
      const minutes: number | null = parseMinutes(text)
      return Number.isNaN(minutes) ? wrong('Enter a duration, e.g. 7:30') : { value: minutes }
    }
  }
  if (field.kind == 'time' || field.valueFormat == 'time') {
    const time: string | null = parseTime(text.replace(/^\d{4}-\d{2}-\d{2}T/, ''))
    return time ? { value: time } : wrong('Enter a time, e.g. 8:30')
  }

  switch (field.kind) {
    case 'integer':
    case 'number': {
      if (typeof cell == 'boolean') return wrong('Enter a number')
      if (typeof cell == 'number' && field.valueFormat != 'percentFraction') return { value: cell }
      const n: number =
        typeof cell == 'number' ? cell : parseNumberText(text, formats.decimalSign ?? '.')
      if (Number.isNaN(n)) return wrong('Enter a number')
      // '19 %' is 19 for a percent field and 0.19 for everything else
      const divide: boolean = text.endsWith('%') && field.valueFormat != 'percent'
      return { value: divide ? Number((n / 100).toPrecision(12)) : n }
    }
    case 'date':
    case 'datetime': {
      const date = typeof cell == 'string' ? parseDateText(cell, formats.dateOrder ?? 'dmy') : null
      if (!date) return wrong('Enter a valid date')
      if (field.kind == 'datetime') return { value: date.length > 10 ? date : `${date}T00:00:00` }
      if (date.length > 10 && !date.endsWith('T00:00:00'))
        return wrong('Enter a date without a time')
      return { value: date.substring(0, 10) }
    }
    case 'boolean': {
      if (typeof cell == 'boolean') return { value: cell }
      const t: string = text.toLocaleLowerCase()
      if (yes.includes(t)) return { value: true }
      return no.includes(t) ? { value: false } : wrong('Enter yes or no')
    }
    case 'choice': {
      const choices = field.choices ?? []
      const hit =
        choices.find((c) => String(c.value) == text) ??
        choices.find((c) => plainText(c.label) == plainText(text)) ??
        choices.find((c) => plainText(String(c.value)) == plainText(text))
      if (hit) return { value: hit.value }
      const some: string = choices
        .slice(0, 5)
        .map((c) => c.label)
        .join(', ')
      return wrong(`Possible: ${some}${choices.length > 5 ? ', …' : ''}`)
    }
    case 'guid':
      return { value: text.replace(/^\{(.*)\}$/, '$1').toLowerCase() }
    case 'multiline':
      return { value: String(cell).replace(/\r\n?/g, '\n').trim() }
    default:
      return { value: text }
  }
}

/** the text of a value in a table */
export function displayValue(field: SchemaFormField, value: unknown, locale?: string): string {
  if (isEmpty(value)) return ''
  if (field.kind == 'choice')
    return field.choices?.find((c) => c.value === value)?.label ?? String(value)
  if (field.kind == 'boolean') return value ? 'Yes' : 'No'
  const formatted: string | null = formatValue(field.valueFormat, value, {
    currency: field.currency,
    decimals: field.decimals,
  })
  if (formatted !== null) return formatted
  if (field.kind == 'date' || field.kind == 'datetime')
    return formatCellValue(value, field.kind, { locale })
  if (typeof value == 'number' && field.kind == 'number')
    return formatCellValue(value, 'number', { locale })
  return String(value)
}

// ------------------------------------------------------------------ rows

/** two keys are the same without regard to case, as in most databases */
export function keyText(values: unknown[], fields: SchemaFormField[]): string | null {
  const parts = values.map((v, i) => {
    if (isEmpty(v)) return null
    if (fields[i]?.kind == 'date') return String(v).substring(0, 10)
    // milliseconds and seconds are written differently
    if (fields[i]?.kind == 'datetime') return String(v).substring(0, 16)
    return String(v).trim().toLocaleLowerCase()
  })
  return parts.some((p) => p === null) ? null : JSON.stringify(parts)
}

/** a record that already has the value is not written again */
function sameValue(a: unknown, b: unknown, field: SchemaFormField): boolean {
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b)
  if (field.kind == 'date') return String(a).substring(0, 10) == String(b).substring(0, 10)
  // written with or without milliseconds and time zone
  if (field.kind == 'datetime')
    return new Date(a as string).getTime() == new Date(b as string).getTime()
  return String(a) == String(b)
}

/** results of requests: a correction only asks for what is new */
export interface ImportCache {
  matches: { [field: string]: Map<string, ImportMatch[]> }
  existing: Map<string, any[]>
  /** the fields `existing` belongs to */
  keyFields: string
}
export const newImportCache = (): ImportCache => ({
  matches: {},
  existing: new Map(),
  keyFields: '',
})

export interface AnalyzeOptions {
  rows: TableCell[][]
  /** index, -1: there is none */
  headerRow: number
  fields: CompleteImportField[]
  settings: ImportSettings
  /** row -> field -> corrected value */
  corrections?: { [row: number]: { [field: string]: unknown } }
  /** skipped by the user */
  skipped?: number[]
  /** rows that are stored already */
  done?: number[]
  /** answers of the server for rows that could not be stored */
  failures?: { [row: number]: { errors: { [field: string]: string }; message?: string } }
  /** the records with these keys: one list per entry of `keys` */
  findExisting?: (
    keys: { [field: string]: unknown }[],
    signal?: AbortSignal,
  ) => Promise<(any[] | undefined)[]>
  /** value of a field of an existing record (default: `record[field]`) */
  readValue?: (record: any, field: string) => unknown
  /** own checks; `record` has all fields: for an existing record its values with the changes */
  validate?: (record: any, isNew: boolean) => { [field: string]: string | null | undefined } | null
  cache?: ImportCache
  signal?: AbortSignal
}

/** Reads and checks all rows. Throws when a request fails. */
export async function analyzeRows(options: AnalyzeOptions): Promise<ImportRow[]> {
  const { settings, signal, corrections = {}, cache = newImportCache() } = options
  const { columns, constants } = settings
  const existingValue =
    options.readValue ?? ((record: any, name: string): unknown => record?.[name])
  const fields: CompleteImportField[] = options.fields.filter(
    (f) => columns[f.name] !== undefined || f.name in constants,
  )

  // ---------------------------------------------------------------- texts to values
  const rows: ImportRow[] = []
  options.rows.forEach((cells, i) => {
    if (i <= options.headerRow || cells.every(isEmpty)) return
    const row: ImportRow = {
      row: i + 1,
      cells,
      values: {},
      texts: {},
      errors: {},
      status: 'new',
      corrected: [],
    }
    const own = corrections[row.row] ?? {}
    fields.forEach((f) => {
      const cell: TableCell | undefined = cells[columns[f.name]]
      row.texts[f.name] = isEmpty(cell) ? '' : String(cell).trim()
      if (f.name in own && isResolvedText(f)) {
        const text: string = String(own[f.name] ?? '').trim()
        row.texts[f.name] = text
        row.values[f.name] = text || null
        row.corrected.push(f.name)
      } else if (f.name in own) {
        row.values[f.name] = own[f.name]
        row.corrected.push(f.name)
      } else if (columns[f.name] === undefined) row.values[f.name] = constants[f.name]
      else {
        const { value, error } = convertCell(cell, f, settings)
        row.values[f.name] = value
        if (error) row.errors[f.name] = error
      }
    })
    rows.push(row)
  })

  // ---------------------------------------------------------------- references
  for (const f of fields) {
    if (!f.resolve || columns[f.name] === undefined) continue
    const known = (cache.matches[f.name] ??= new Map())
    const open = rows.filter(
      (r) =>
        r.texts[f.name] &&
        (!r.corrected.includes(f.name) || isResolvedText(f)) &&
        !r.errors[f.name],
    )
    const missing: string[] = Array.from(new Set(open.map((r) => r.texts[f.name]))).filter(
      (t) => !known.has(t),
    )
    if (missing.length > 0) {
      const found = await f.resolve(missing, signal)
      signal?.throwIfAborted()
      missing.forEach((t) => known.set(t, found.get(t) ?? []))
    }
    open.forEach((r) => {
      const text: string = r.texts[f.name]
      const hits: ImportMatch[] = known.get(text)!
      r.values[f.name] = hits.length == 1 ? hits[0].value : undefined
      if (hits.length != 1)
        r.errors[f.name] =
          hits.length == 0 ? `"${text}" was not found` : `"${text}" fits to ${hits.length} records`
    })
  }

  // ---------------------------------------------------------------- existing records
  const keyFields: CompleteImportField[] = settings.keyFields
    .map((k) => fields.find((f) => f.name == k))
    .filter((f): f is CompleteImportField => !!f)
  const keyOf = (r: ImportRow): string | null =>
    keyFields.length == 0 || keyFields.some((f) => r.errors[f.name])
      ? null
      : keyText(
          keyFields.map((f) => r.values[f.name]),
          keyFields,
        )
  const cacheKey: string = keyFields.map((f) => f.name).join('|')
  if (cache.keyFields != cacheKey) {
    cache.existing = new Map()
    cache.keyFields = cacheKey
  }
  if (options.findExisting && keyFields.length > 0) {
    const missing = new Map<string, { [field: string]: unknown }>()
    rows.forEach((r) => {
      const key: string | null = keyOf(r)
      if (key === null || cache.existing.has(key) || missing.has(key)) return
      missing.set(key, Object.fromEntries(keyFields.map((f) => [f.name, r.values[f.name]])))
    })
    if (missing.size > 0) {
      const found = await options.findExisting(Array.from(missing.values()), signal)
      signal?.throwIfAborted()
      Array.from(missing.keys()).forEach((k, i) => cache.existing.set(k, found[i] ?? []))
    }
  }

  // ---------------------------------------------------------------- checks
  const firstWithKey = new Map<string, ImportRow>()
  const sameCells = (a: ImportRow, b: ImportRow) =>
    fields.every((f) => JSON.stringify(a.values[f.name]) == JSON.stringify(b.values[f.name]))
  rows.forEach((r) => {
    if (options.done?.includes(r.row)) {
      r.status = 'done'
      r.errors = {}
      const key = keyOf(r)
      if (key !== null && !firstWithKey.has(key)) firstWithKey.set(key, r)
      return
    }
    if (options.skipped?.includes(r.row)) {
      r.status = 'skip'
      r.message = 'Skipped by you'
      return
    }
    const key: string | null = keyOf(r)
    const existing: any[] = (key !== null && cache.existing.get(key)) || []
    const first: ImportRow | undefined = key !== null ? firstWithKey.get(key) : undefined
    if (first) {
      const same: boolean = sameCells(first, r)
      r.status = same ? 'skip' : 'error'
      r.message = same
        ? `Same as row ${first.row}`
        : `Row ${first.row} has the same ${keyFields.map((f) => f.label).join(', ')}`
      return
    }
    if (key !== null) firstWithKey.set(key, r)
    if (existing.length > 0) {
      r.existing = existing[0]
      if (settings.existing == 'skip') {
        r.status = 'skip'
        r.message = 'Exists already'
        return
      }
      if (existing.length > 1) {
        r.status = 'error'
        r.message = `${existing.length} records have this ${keyFields.map((f) => f.label).join(', ')}`
        return
      }
    }
    const isNew: boolean = !r.existing
    if (!isNew) {
      // only what the file contains: empty cells and fixed values change nothing
      fields.forEach((f) => {
        const keep: boolean =
          r.corrected.includes(f.name) ||
          (columns[f.name] !== undefined && (!isEmpty(r.values[f.name]) || !!r.errors[f.name]))
        if (!keep || !f.settableOnUpdate) {
          delete r.values[f.name]
          delete r.errors[f.name]
        }
      })
    }
    const valueOf = (name: string): unknown =>
      name in r.values ? r.values[name] : r.existing && existingValue(r.existing, name)
    options.fields.forEach((f) => {
      if (r.errors[f.name] || (!isNew && !(f.name in r.values))) return
      const text: string | null = validateFieldValue(f, r.values[f.name], valueOf)
      if (text) r.errors[f.name] = text
    })
    const own =
      options.validate?.(
        {
          ...r.existing,
          ...Object.fromEntries(options.fields.map((f) => [f.name, valueOf(f.name)])),
        },
        isNew,
      ) ?? {}
    Object.keys(own).forEach((k) => {
      if (own[k] && !r.errors[k]) r.errors[k] = own[k]!
    })
    const failure = options.failures?.[r.row]
    if (failure) {
      r.errors = { ...failure.errors, ...r.errors }
      r.message = failure.message
    }
    const wrong: boolean = !!failure || Object.keys(r.errors).length > 0
    r.status = wrong ? 'error' : isNew ? 'new' : 'update'
    const changes: boolean =
      isNew ||
      fields.some(
        (f) =>
          f.name in r.values && !sameValue(r.values[f.name], existingValue(r.existing, f.name), f),
      )
    if (!wrong && !changes) {
      r.status = 'skip'
      r.message = 'No changes'
    }
  })
  return rows
}

/** all errors of a row in one text */
export function errorTextOf(row: ImportRow, fields: SchemaFormField[]): string {
  return [
    ...Object.keys(row.errors).map(
      (name) => `${fields.find((f) => f.name == name)?.label ?? name}: ${row.errors[name]}`,
    ),
    row.message,
  ]
    .filter(Boolean)
    .join('; ')
}

const csvOf = (rows: unknown[][]): string => {
  const cell = (v: unknown): string =>
    // -5,00 is a number, no formula
    typeof v == 'string' && /^[-+][\d.,\s]+$/.test(v)
      ? escapeSvValue(' ' + v, ';').replace(/^("?) /, '$1')
      : escapeSvValue(v, ';')
  // the mark tells Excel that the file is UTF-8
  return '\ufeff' + rows.map((r) => r.map(cell).join(';') + '\r\n').join('')
}

/** the rows as CSV with the columns of the file and the reason, to correct and import them again */
export function errorFileOf(
  columns: ImportColumn[],
  rows: { row: ImportRow; reason: string }[],
  decimalSign: DecimalSign | null,
): string {
  const text = (c: TableCell | undefined): unknown =>
    typeof c == 'number' && decimalSign == ','
      ? String(c).replace('.', ',')
      : typeof c == 'boolean'
        ? c
          ? 'yes'
          : 'no'
        : (c ?? '')
  return csvOf([
    [...columns.map((c) => c.title), 'Import error'],
    ...rows.map(({ row, reason }) => [...columns.map((c) => text(row.cells[c.index])), reason]),
  ])
}

/** an empty file with the headings of all fields */
export function templateOf(fields: ImportField[]): string {
  return csvOf([fields.map((f) => f.label)])
}
