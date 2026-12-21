import { IconName } from '../icons/iconSet'

/** what kind of content a file has: decides the icon and the preview */
export type FileKind =
  'image' | 'pdf' | 'text' | 'video' | 'audio' | 'spreadsheet' | 'document' | 'archive' | 'other'

/** a file in a `DocumentList` / `FilePreview` */
export interface DocumentInfo<T = any> {
  /** unique within the list */
  id: string
  /** file name with extension */
  name: string
  /** bytes */
  size?: number | null
  /** MIME type; default: from the extension */
  contentType?: string | null
  modified?: Date | string | null
  category?: string | null
  /** key of the content in the `FileStore` */
  key?: string
  /** the record or object behind the file */
  record?: T
}

/** what may be selected or uploaded */
export interface FileRules {
  /** extensions and MIME types as in html: `.pdf,image/*` */
  accept?: string
  /** bytes */
  maxSize?: number
  /** all files together, including the ones that exist already */
  maxFiles?: number
  /** a file with a name that exists already: 'reject' (default), 'rename' ("offer (2).pdf") or 'allow' */
  duplicates?: 'reject' | 'rename' | 'allow'
  /** own check: returns the reason why a file is not accepted */
  check?: (file: File) => string | null | undefined
}

// [content type, kind] by extension
const types: { [extension: string]: [string, FileKind] } = {
  png: ['image/png', 'image'],
  jpg: ['image/jpeg', 'image'],
  jpeg: ['image/jpeg', 'image'],
  gif: ['image/gif', 'image'],
  webp: ['image/webp', 'image'],
  avif: ['image/avif', 'image'],
  bmp: ['image/bmp', 'image'],
  svg: ['image/svg+xml', 'image'],
  pdf: ['application/pdf', 'pdf'],
  txt: ['text/plain', 'text'],
  log: ['text/plain', 'text'],
  md: ['text/markdown', 'text'],
  csv: ['text/csv', 'text'],
  json: ['application/json', 'text'],
  xml: ['application/xml', 'text'],
  html: ['text/html', 'text'],
  htm: ['text/html', 'text'],
  yaml: ['application/yaml', 'text'],
  yml: ['application/yaml', 'text'],
  mp4: ['video/mp4', 'video'],
  webm: ['video/webm', 'video'],
  mp3: ['audio/mpeg', 'audio'],
  wav: ['audio/wav', 'audio'],
  xls: ['application/vnd.ms-excel', 'spreadsheet'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'spreadsheet'],
  ods: ['application/vnd.oasis.opendocument.spreadsheet', 'spreadsheet'],
  doc: ['application/msword', 'document'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'document'],
  odt: ['application/vnd.oasis.opendocument.text', 'document'],
  rtf: ['application/rtf', 'document'],
  ppt: ['application/vnd.ms-powerpoint', 'document'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'document'],
  eml: ['message/rfc822', 'other'],
  msg: ['application/vnd.ms-outlook', 'other'],
  zip: ['application/zip', 'archive'],
  '7z': ['application/x-7z-compressed', 'archive'],
}

const kindIcons: { [k in FileKind]: IconName } = {
  image: 'image',
  pdf: 'file-text',
  text: 'file-text',
  video: 'monitor',
  audio: 'file',
  spreadsheet: 'file-spreadsheet',
  document: 'file-text',
  archive: 'archive',
  other: 'file',
}

/** extension in lower case without dot, '' without extension */
export function fileExtension(name: string): string {
  const i: number = name.lastIndexOf('.')
  return i > 0 ? name.slice(i + 1).toLowerCase() : ''
}

/** the MIME type for a file name (default `application/octet-stream`) */
export function contentTypeOf(name: string): string {
  return types[fileExtension(name)]?.[0] ?? 'application/octet-stream'
}

/** the kind of a file: from the extension, for unknown extensions from the MIME type */
export function fileKindOf(name: string, contentType?: string | null): FileKind {
  const known = types[fileExtension(name)]
  if (known) return known[1]
  const type: string = (contentType ?? '').toLowerCase().split(';')[0].trim()
  const byType = Object.values(types).find((t) => t[0] == type)
  if (byType) return byType[1]
  const main: string = type.split('/')[0]
  return main == 'image' || main == 'text' || main == 'video' || main == 'audio' ? main : 'other'
}

/** icon name for a file */
export function fileIconOf(name: string, contentType?: string | null): IconName {
  return kindIcons[fileKindOf(name, contentType)]
}

/** `formatFileSize(1536)` -> "1.5 KB" (1 KB = 1024 bytes, as in the Windows Explorer) */
export function formatFileSize(bytes: number | null | undefined, locale?: string): string {
  if (bytes === null || bytes === undefined || Number.isNaN(Number(bytes))) return ''
  const units: string[] = ['B', 'KB', 'MB', 'GB', 'TB']
  let value: number = Number(bytes)
  let unit: number = 0
  // 1023.96 KB would be shown as "1,024 KB"
  while (value >= 1023.95 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  const digits: number = unit == 0 || value >= 100 ? 0 : 1
  return value.toLocaleString(locale, { maximumFractionDigits: digits }) + ' ' + units[unit]
}

/** does a file match `accept` (as in html: `.pdf,image/*`) */
export function matchesAccept(file: { name: string; type?: string }, accept?: string): boolean {
  const entries: string[] = (accept ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  if (entries.length == 0) return true
  const type: string = (file.type || contentTypeOf(file.name)).toLowerCase()
  return entries.some((e) => {
    if (e == '*/*') return true
    if (e.startsWith('.')) return file.name.toLowerCase().endsWith(e)
    return e.endsWith('/*') ? type.startsWith(e.slice(0, -1)) : type == e
  })
}

/** "PDF, images" for `accept` */
export function describeAccept(accept?: string): string {
  const groups: { [entry: string]: string } = { 'image/*': 'images', 'text/*': 'texts' }
  return (accept ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter((e) => e && e != '*/*')
    .map((e) => {
      if (e.startsWith('.')) return e.slice(1).toUpperCase()
      if (e.endsWith('/*')) return groups[e] ?? e.slice(0, -2)
      const extension = Object.keys(types).find((x) => types[x][0] == e.toLowerCase())
      return extension ? extension.toUpperCase() : e
    })
    .filter((e, i, all) => all.indexOf(e) == i)
    .join(', ')
}

/** "PDF, images, up to 10 MB, at most 5 files" */
export function describeRules(rules: FileRules, locale?: string): string {
  const parts: string[] = [describeAccept(rules.accept)]
  if (rules.maxSize) parts.push(`up to ${formatFileSize(rules.maxSize, locale)}`)
  if (rules.maxFiles && rules.maxFiles > 1) parts.push(`at most ${rules.maxFiles} files`)
  return parts.filter(Boolean).join(', ')
}

const sameName = (a: string, b: string): boolean => a.toLowerCase() == b.toLowerCase()

/** a name that is not in the list: "offer.pdf" -> "offer (2).pdf" */
export function uniqueFileName(name: string, existing: string[]): string {
  if (!existing.some((e) => sameName(e, name))) return name
  const extension: string = fileExtension(name)
  const suffix: string = extension ? name.slice(name.length - extension.length - 1) : ''
  const base: string = name.slice(0, name.length - suffix.length)
  for (let i = 2; ; i++) {
    const candidate: string = `${base} (${i})${suffix}`
    if (!existing.some((e) => sameName(e, candidate))) return candidate
  }
}

/** the reason why a file name is not possible (Windows and web rules), otherwise null */
export function fileNameError(name: string): string | null {
  const text: string = name.trim()
  if (!text) return 'Enter a name'
  // eslint-disable-next-line no-control-regex
  if (/[\\/:*?"<>|\u0000-\u001f]/.test(text))
    return 'These characters are not allowed: \\ / : * ? " < > |'
  if (text.endsWith('.')) return 'A name cannot end with a dot'
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(text)) return 'This name is reserved by Windows'
  if (text.length > 200) return 'At most 200 characters'
  return null
}

/** the reason why a file is not accepted, otherwise null */
export function checkFile(
  file: File,
  rules: FileRules = {},
  /** names of the files that exist or are selected already */
  existingNames: string[] = [],
  locale?: string,
): string | null {
  if (!matchesAccept(file, rules.accept))
    return `This type is not allowed. Allowed: ${describeAccept(rules.accept)}`
  if (file.size == 0) return 'The file is empty'
  if (rules.maxSize && file.size > rules.maxSize)
    return `Too large (${formatFileSize(file.size, locale)}), at most ${formatFileSize(rules.maxSize, locale)}`
  if (rules.maxFiles && existingNames.length >= rules.maxFiles)
    return rules.maxFiles == 1 ? 'Only one file is possible' : `At most ${rules.maxFiles} files`
  if (
    (rules.duplicates ?? 'reject') == 'reject' &&
    existingNames.some((e) => sameName(e, file.name))
  )
    return 'A file with this name exists already'
  return rules.check?.(file) ?? null
}

/** offers a content as download of the browser */
export function saveBlobAs(content: Blob, name: string): void {
  const url: string = URL.createObjectURL(content)
  const link: HTMLAnchorElement = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  // the browser reads the url after the click
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
