import { slug } from './docsKit'

/*
 * Search index and summaries, read from the source of the pages: lead, titles of sections and
 * examples, rows of the props tables. New pages are found without any registration.
 */

export interface DocHit {
  kind: 'section' | 'example' | 'prop'
  title: string
  text?: string
  /** id of the element on the page */
  anchor: string
}
export interface PageInfo {
  lead: string
  hits: DocHit[]
}

type PageModule = { [exportName: string]: unknown }

// quoted text of the source: 'a' or "a"
const quoted = `(?:'((?:[^'\\\\\\n]|\\\\.)*)'|"([^"\\n]*)")`
const unquote = (single?: string, double?: string): string =>
  (single ?? double ?? '').replace(/\\(.)/g, '$1')

export const propAnchor = (name: string): string => 'prop-' + slug(name)

/** 'const X = ...' blocks at the top level */
function topLevelBlocks(raw: string): Map<string, string> {
  const blocks = new Map<string, string>()
  const parts: string[] = raw.replace(/\r/g, '').split(/^(?=(?:export )?const \w+)/m)
  for (const p of parts) {
    const name = p.match(/^(?:export )?const (\w+)/)?.[1]
    if (name) blocks.set(name, p)
  }
  return blocks
}

function propsOf(block: string): DocHit[] {
  const hits: DocHit[] = []
  const names = new RegExp(`\\bname:\\s*${quoted}`, 'g')
  const starts = Array.from(block.matchAll(names))
  starts.forEach((m, i) => {
    const row: string = block.slice(m.index, starts[i + 1]?.index)
    const text = row.match(new RegExp(`\\bdescription:\\s*${quoted}`))
    const title: string = unquote(m[1], m[2])
    hits.push({
      kind: 'prop',
      title,
      text: text ? unquote(text[1], text[2]) : undefined,
      anchor: propAnchor(title),
    })
  })
  return hits
}

export function readPage(raw: string, exportName: string): PageInfo {
  const blocks = topLevelBlocks(raw)
  const block: string = blocks.get(exportName) ?? ''
  const lead = block.match(new RegExp(`\\blead=${quoted}`))
  const hits: DocHit[] = []
  let section = ''
  const tags = new RegExp(`^ +<(Section|Example|E)\\b[^>]*?\\btitle=${quoted}`, 'gm')
  for (const m of Array.from(block.matchAll(tags))) {
    const title: string = unquote(m[2], m[3])
    if (m[1] == 'Section') {
      section = m[0].match(/\bid='([^']+)'/)?.[1] ?? slug(title)
      hits.push({ kind: 'section', title, anchor: section })
    } else {
      const anchor: string = (section ? section + '--' : '') + slug(title)
      hits.push({ kind: 'example', title, anchor })
    }
  }
  hits.push(...propsOf(block))
  // rows that several pages share: rows={frameRows}, ...lineRows
  const shared = new Set(Array.from(block.matchAll(/(?:rows=\{|\.\.\.)(\w+)/g)).map((m) => m[1]))
  shared.forEach((name) => {
    if (name != exportName && blocks.has(name)) hits.push(...propsOf(blocks.get(name)!))
  })
  const seen = new Set<string>()
  return {
    lead: lead ? unquote(lead[1], lead[2]) : '',
    hits: hits.filter((h) => !seen.has(h.anchor) && !!seen.add(h.anchor)),
  }
}

/** finds the source of a page component by its identity */
export function createPageReader(sources: [PageModule, string][]) {
  const cache = new Map<unknown, PageInfo>()
  return (component: unknown): PageInfo | undefined => {
    if (cache.has(component)) return cache.get(component)
    for (const [module, raw] of sources) {
      const name = Object.keys(module).find((k) => module[k] === component)
      if (!name) continue
      const info: PageInfo = readPage(raw, name)
      cache.set(component, info)
      return info
    }
    return undefined
  }
}

/** first sentence, for overviews */
export function firstSentence(text: string): string {
  // not after 'e.g.'
  const end = text.search(/:\s|(?<!\b[a-z]\.[a-z])\.(\s|$)/)
  return end < 0 ? text : text.slice(0, end) + '.'
}

export interface SearchPage {
  id: string
  title: string
  area: string
  legacy: boolean
  info?: PageInfo
}
export interface SearchResult {
  key: string
  href: string
  title: string
  text: string
  kind: 'page' | DocHit['kind']
}

function score(text: string, words: string[]): number {
  const t: string = text.toLowerCase()
  if (!words.every((w) => t.includes(w))) return 0
  const q: string = words.join(' ')
  if (t == q) return 4
  if (t.startsWith(q)) return 3
  return t.split(/[^a-z0-9]+/).some((part) => part.startsWith(words[0])) ? 2 : 1
}

/** best matches first; pages before examples and props of the same quality, legacy last */
export function searchDocs(pages: SearchPage[], query: string, limit = 30): SearchResult[] {
  const words: string[] = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length == 0) return []
  const found: (SearchResult & { score: number })[] = []
  for (const p of pages) {
    const malus: number = p.legacy ? 5 : 0
    const lead: string = p.info?.lead ?? ''
    const title: number = score(p.title, words)
    const s: number = title > 0 ? title + 1 : score(p.title + ' ' + lead, words) > 0 ? 1 : 0
    if (s > 0)
      found.push({
        key: p.id,
        href: '#/' + p.id,
        title: p.title,
        text: lead || p.area,
        kind: 'page',
        score: s - malus,
      })
    for (const h of p.info?.hits ?? []) {
      // 'Button loading' finds the prop loading of Button
      const own: number = score(h.title, words)
      const withPage: number = own || (score(p.title + ' ' + h.title, words) > 0 ? 1.5 : 0)
      if (withPage > 0 && (own > 0 || title == 0))
        found.push({
          key: p.id + '/' + h.anchor,
          href: `#/${p.id}/${h.anchor}`,
          title: h.title,
          text: p.title + (h.text ? ' - ' + h.text : ''),
          kind: h.kind,
          score: withPage - malus,
        })
    }
  }
  return found.sort((a, b) => b.score - a.score).slice(0, limit)
}
