/*
 * Reads Markdown into a tree. The usual subset: headings, paragraphs, bold, italic, strikethrough, code,
 * links, images, lists (nested, numbered, with check boxes), quotes, tables, rules. HTML stays text.
 */

export type MarkdownInline =
  | { type: 'text'; text: string }
  | { type: 'code'; text: string }
  | { type: 'break' }
  | { type: 'strong' | 'em' | 'del'; children: MarkdownInline[] }
  | { type: 'link'; url: string; title?: string; children: MarkdownInline[] }
  | { type: 'image'; url: string; title?: string; alt: string }

export interface MarkdownListItem {
  /** `- [ ]` and `- [x]` */
  checked?: boolean
  children: MarkdownBlock[]
}

export type MarkdownAlign = 'left' | 'center' | 'right' | undefined

export type MarkdownBlock =
  | { type: 'heading'; level: number; id: string; children: MarkdownInline[] }
  | { type: 'paragraph'; children: MarkdownInline[] }
  | { type: 'code'; language: string; text: string }
  | { type: 'quote'; children: MarkdownBlock[] }
  | { type: 'rule' }
  /** `tight`: without blank lines between the entries */
  | {
      type: 'list'
      ordered: boolean
      start: number
      tight: boolean
      items: MarkdownListItem[]
    }
  | {
      type: 'table'
      align: MarkdownAlign[]
      header: MarkdownInline[][]
      rows: MarkdownInline[][][]
    }

/** deeper nesting is shown as text (a wrong text must not end in an endless recursion) */
const maxDepth = 16

// ---------------------------------------------------------------- inline

const punctuation = /[!-/:-@[-`{-~]/
const word = /[\p{L}\p{N}_]/u

/** index after the code span that starts at `i`, or -1 */
function codeEnd(s: string, i: number): number {
  const ticks: string = /^`+/.exec(s.slice(i))![0]
  let k = i + ticks.length
  for (;;) {
    k = s.indexOf(ticks, k)
    if (k < 0) return -1
    let end = k + ticks.length
    if (s[end] != '`') return end
    while (s[end] == '`') end++
    k = end
  }
}

/** index of the closing bracket for the opening one at `i`, or -1 */
function bracketEnd(s: string, i: number, open: string, close: string): number {
  let depth = 0
  for (let k = i; k < s.length; k++) {
    if (s[k] == '\\') k++
    else if (s[k] == '`' && open == '[') {
      const end: number = codeEnd(s, k)
      if (end > 0) k = end - 1
    } else if (s[k] == open) depth++
    else if (s[k] == close && --depth == 0) return k
  }
  return -1
}

/** where the emphasis with this sign ends, or -1 */
function emphasisEnd(s: string, from: number, sign: string): number {
  for (let k = from; k < s.length; k++) {
    if (s[k] == '\\') {
      k++
      continue
    }
    if (s[k] == '`') {
      const end: number = codeEnd(s, k)
      if (end > 0) k = end - 1
      continue
    }
    if (s[k] != sign[0]) continue
    let run = 1
    while (s[k + run] == sign[0]) run++
    const closes: boolean =
      k > from &&
      !/\s/.test(s[k - 1]) &&
      (sign[0] != '_' || !s[k + run] || !word.test(s[k + run])) &&
      // a single sign does not end at the double one inside of it
      (sign.length == 1 ? run % 2 == 1 : run >= sign.length)
    // ***: the inner emphasis ends first
    if (closes) return k + run - sign.length
    k += run - 1
  }
  return -1
}

const unescape = (s: string): string => s.replace(/\\([!-/:-@[-`{-~])/g, '$1')

/** (address "title") behind a link text; `i` is the opening bracket */
function target(s: string, i: number): { url: string; title?: string; end: number } | null {
  if (s[i] != '(') return null
  const end: number = bracketEnd(s, i, '(', ')')
  if (end < 0) return null
  const m = /^\s*(?:<([^<>\n]*)>|(\S*))(?:\s+(?:"([^]*)"|'([^]*)'))?\s*$/.exec(s.slice(i + 1, end))
  if (!m) return null
  const title: string | undefined = m[3] ?? m[4]
  return {
    url: unescape(m[1] ?? m[2] ?? ''),
    title: title === undefined ? undefined : unescape(title),
    end,
  }
}

export function parseInline(s: string, depth = 0): MarkdownInline[] {
  const result: MarkdownInline[] = []
  let text = ''
  const flush = () => {
    if (text) result.push({ type: 'text', text })
    text = ''
  }
  const push = (node: MarkdownInline) => {
    flush()
    result.push(node)
  }
  if (depth > maxDepth) return s ? [{ type: 'text', text: s }] : []

  for (let i = 0; i < s.length;) {
    const c: string = s[i]
    if (c == '\\') {
      if (s[i + 1] == '\n') push({ type: 'break' })
      else if (s[i + 1] && punctuation.test(s[i + 1])) text += s[i + 1]
      else {
        text += c
        i++
        continue
      }
      i += 2
      continue
    }
    if (c == '\n') {
      if (/ {2,}$/.test(text)) {
        text = text.trimEnd()
        push({ type: 'break' })
      } else text = text.trimEnd() + ' '
      i++
      while (s[i] == ' ') i++
      continue
    }
    if (c == '`') {
      const end: number = codeEnd(s, i)
      const ticks: number = /^`+/.exec(s.slice(i))![0].length
      if (end > 0) {
        const inner: string = s.slice(i + ticks, end - ticks).replace(/\n/g, ' ')
        push({ type: 'code', text: /^ .*[^ ].* $/.test(inner) ? inner.slice(1, -1) : inner })
        i = end
      } else {
        text += s.slice(i, i + ticks)
        i += ticks
      }
      continue
    }
    if (c == '[' || (c == '!' && s[i + 1] == '[')) {
      const start: number = c == '!' ? i + 1 : i
      const close: number = bracketEnd(s, start, '[', ']')
      const to = close > 0 ? target(s, close + 1) : null
      if (to) {
        const inner: string = s.slice(start + 1, close)
        push(
          c == '!'
            ? { type: 'image', url: to.url, title: to.title, alt: unescape(inner) }
            : {
                type: 'link',
                url: to.url,
                title: to.title,
                children: parseInline(inner, depth + 1),
              },
        )
        i = to.end + 1
        continue
      }
    }
    if (c == '<') {
      const m = /^<((?:https?:\/\/|mailto:)[^\s<>]+)>/i.exec(s.slice(i))
      if (m) {
        push({
          type: 'link',
          url: m[1],
          children: [{ type: 'text', text: m[1].replace(/^mailto:/i, '') }],
        })
        i += m[0].length
        continue
      }
    }
    if ((c == 'h' || c == 'H') && (i == 0 || !word.test(s[i - 1]))) {
      const m = /^https?:\/\/[^\s<>]+/i.exec(s.slice(i, i + 2000))
      if (m) {
        // the punctuation of the sentence is no part of the address
        let url: string = m[0].replace(/[*_~]+$|[.,;:!?'"]+$/, '')
        while (url.endsWith(')') && url.split(')').length > url.split('(').length)
          url = url.slice(0, -1).replace(/[.,;:!?'"]+$/, '')
        push({ type: 'link', url, children: [{ type: 'text', text: url }] })
        i += url.length
        continue
      }
    }
    if (c == '*' || c == '_' || (c == '~' && s[i + 1] == '~')) {
      let run = 1
      while (s[i + run] == c) run++
      const opens: boolean =
        !!s[i + run] &&
        !/\s/.test(s[i + run]) &&
        (c != '_' || i == 0 || !word.test(s[i - 1])) &&
        (c != '~' || run == 2) &&
        run <= 3
      const sizes: number[] = c == '~' ? [2] : run == 3 ? [2] : [run]
      const size: number | undefined = opens
        ? sizes.find((n) => emphasisEnd(s, i + n, c.repeat(n)) > 0)
        : undefined
      if (size) {
        const end: number = emphasisEnd(s, i + size, c.repeat(size))
        push({
          type: c == '~' ? 'del' : size == 2 ? 'strong' : 'em',
          children: parseInline(s.slice(i + size, end), depth + 1),
        })
        i = end + size
      } else {
        text += c.repeat(run)
        i += run
      }
      continue
    }
    text += c
    i++
  }
  flush()
  return result
}

/** the text without marks, for ids and labels */
export function plainText(nodes: MarkdownInline[]): string {
  return nodes
    .map((n) =>
      n.type == 'text' || n.type == 'code'
        ? n.text
        : n.type == 'break'
          ? ' '
          : n.type == 'image'
            ? n.alt
            : plainText(n.children),
    )
    .join('')
}

// ---------------------------------------------------------------- blocks

const fence = /^ {0,3}(`{3,}|~{3,})\s*([^`]*)$/
const heading = /^ {0,3}(#{1,6})(?:\s+(.*?))?(?:\s+#+)?\s*$/
const rule = /^ {0,3}([-*_])(?: *\1){2,}\s*$/
const quote = /^ {0,3}> ?/
const listItem = /^( {0,3})([-*+]|(\d{1,9})[.)])(?:( {1,4})(?=\S)|( *)$|( ))/
const delimiterRow = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/

const isBlank = (line: string | undefined): boolean => line === undefined || line.trim() == ''
const isTable = (lines: string[], i: number): boolean =>
  lines[i].includes('|') && !!lines[i + 1]?.includes('-') && delimiterRow.test(lines[i + 1])

/** the line starts something new, a paragraph above ends without blank line */
function interrupts(lines: string[], i: number): boolean {
  const line: string = lines[i]
  const item = listItem.exec(line)
  return (
    isBlank(line) ||
    fence.test(line) ||
    heading.test(line) ||
    rule.test(line) ||
    quote.test(line) ||
    isTable(lines, i) ||
    // "2026. was a good year" at the start of a line is no list
    (!!item && (!item[3] || item[3] == '1') && item[5] === undefined)
  )
}

function cellsOf(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  const s: string = line.trim().replace(/^\|/, '')
  for (let i = 0; i < s.length; i++) {
    if (s[i] == '\\' && s[i + 1] == '|') {
      cell += '|'
      i++
    } else if (s[i] == '|') {
      cells.push(cell.trim())
      cell = ''
    } else cell += s[i]
  }
  if (cell.trim()) cells.push(cell.trim())
  return cells
}

export function parseMarkdown(text: string): MarkdownBlock[] {
  const used = new Map<string, number>()
  const idOf = (label: string): string => {
    const base: string =
      label
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, '')
        .trim()
        .replace(/\s+/g, '-') || 'section'
    const count: number = used.get(base) ?? 0
    used.set(base, count + 1)
    return count ? `${base}-${count}` : base
  }

  const blocksOf = (lines: string[], depth: number): MarkdownBlock[] => {
    const result: MarkdownBlock[] = []
    const addHeading = (level: number, content: string) => {
      const children: MarkdownInline[] = parseInline(content)
      result.push({ type: 'heading', level, id: idOf(plainText(children)), children })
    }
    if (depth > maxDepth)
      return [{ type: 'paragraph', children: [{ type: 'text', text: lines.join(' ') }] }]

    for (let i = 0; i < lines.length;) {
      const line: string = lines[i]
      if (isBlank(line)) {
        i++
        continue
      }

      const f = fence.exec(line)
      if (f) {
        const indent: number = line.search(/\S/)
        const content: string[] = []
        i++
        const isEnd = (l: string): boolean => {
          const e = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(l)
          return !!e && e[1][0] == f[1][0] && e[1].length >= f[1].length
        }
        while (i < lines.length && !isEnd(lines[i])) {
          content.push(lines[i].replace(new RegExp(`^ {0,${indent}}`), ''))
          i++
        }
        i++
        result.push({
          type: 'code',
          language: f[2].trim().split(/\s/)[0] ?? '',
          text: content.join('\n'),
        })
        continue
      }

      const h = heading.exec(line)
      if (h) {
        addHeading(h[1].length, h[2] ?? '')
        i++
        continue
      }
      if (rule.test(line)) {
        result.push({ type: 'rule' })
        i++
        continue
      }

      if (quote.test(line)) {
        const content: string[] = []
        while (
          i < lines.length &&
          (quote.test(lines[i]) || (!interrupts(lines, i) && !isBlank(content[content.length - 1])))
        ) {
          content.push(lines[i].replace(quote, ''))
          i++
        }
        result.push({ type: 'quote', children: blocksOf(content, depth + 1) })
        continue
      }

      if (isTable(lines, i)) {
        const header: string[] = cellsOf(line)
        const align: MarkdownAlign[] = cellsOf(lines[i + 1]).map((c) =>
          c.endsWith(':') ? (c.startsWith(':') ? 'center' : 'right') : undefined,
        )
        i += 2
        const rows: MarkdownInline[][][] = []
        while (i < lines.length && lines[i].includes('|') && !isBlank(lines[i])) {
          const cells: string[] = cellsOf(lines[i])
          rows.push(header.map((_, k) => parseInline(cells[k] ?? '')))
          i++
        }
        result.push({ type: 'table', align, header: header.map((c) => parseInline(c)), rows })
        continue
      }

      const first = listItem.exec(line)
      if (first) {
        const sign: string = first[2].slice(-1)
        const items: string[][] = []
        let loose = false
        let width = 0
        let blankBefore = false
        while (i < lines.length) {
          const l: string = lines[i]
          const current: string[] | undefined = items[items.length - 1]
          if (isBlank(l)) {
            blankBefore = true
            current?.push('')
            i++
            continue
          }
          if (current && l.search(/\S/) >= width) {
            // a paragraph below the entry; a blank line in an inner list does not count
            if (blankBefore && l.search(/\S/) == width && !listItem.test(l.slice(width)))
              loose = true
            current.push(l.slice(width))
          } else {
            const m = listItem.exec(l)
            if (m && m[2].slice(-1) == sign && !rule.test(l)) {
              if (blankBefore && current) loose = true
              width = m[1].length + m[2].length + (m[4]?.length ?? 1)
              items.push([l.slice(Math.min(width, l.length))])
            } else if (!m && !blankBefore && current && !interrupts(lines, i)) {
              current.push(l.trimStart())
            } else break
          }
          blankBefore = false
          i++
        }
        result.push({
          type: 'list',
          ordered: !!first[3],
          start: Number(first[3] ?? 1),
          tight: !loose,
          items: items.map((content) => {
            const task = /^\[([ xX])\]\s+/.exec(content[0])
            if (task) content[0] = content[0].slice(task[0].length)
            return {
              checked: task ? task[1] != ' ' : undefined,
              children: blocksOf(content, depth + 1),
            }
          }),
        })
        continue
      }

      const content: string[] = []
      let level = 0
      do {
        content.push(lines[i].trimStart())
        i++
        const underline = i < lines.length && /^ {0,3}(=+|-{2,})\s*$/.exec(lines[i])
        if (underline) {
          level = underline[1][0] == '=' ? 1 : 2
          i++
          break
        }
      } while (i < lines.length && !interrupts(lines, i))
      const joined: string = content.join('\n').trimEnd()
      if (level) addHeading(level, joined)
      else result.push({ type: 'paragraph', children: parseInline(joined) })
    }
    return result
  }

  const lines: string[] = String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/^[ \t]+/, (space) => space.replace(/\t/g, '    ')))
  return blocksOf(lines, 0)
}

// ---------------------------------------------------------------- addresses

const linkProtocols = ['http:', 'https:', 'mailto:', 'tel:']

/** the absolute address; null for everything that could run a script (`javascript:`, `data:` ...) */
export function safeUrl(
  url: string,
  baseUrl?: string,
  protocols: string[] = linkProtocols,
): string | null {
  try {
    const base = new URL(baseUrl || '.', document.baseURI)
    const result = new URL(url, base)
    return protocols.includes(result.protocol) ? result.href : null
  } catch {
    return null
  }
}
