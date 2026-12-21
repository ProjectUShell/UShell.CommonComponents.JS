// @ts-ignore node types are not installed, tests run in node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { docAreas } from './docsAreas'
import { firstSentence, readPage, SearchPage, searchDocs } from './docsIndex'

const read = (file: string) => readFileSync('src/demo/docs/' + file, 'utf8')
const entriesSource: string = read('docsEntries.tsx').replace(/\r/g, '')

/** the entries without rendering them: id, title, section, page component */
const files: { [alias: string]: string } = {}
for (const m of Array.from(entriesSource.matchAll(/import \* as (\w+) from '\.\/pages\/(\w+)'/g)))
  files[m[1]] = read(`pages/${m[2]}.tsx`)
const entries = Array.from(entriesSource.matchAll(/^  \{\n[\s\S]*?^  \},\n/gm)).map(([block]) => {
  const page = block.match(/<(\w+)\.(\w+)/)
  return {
    id: block.match(/id: '([^']+)'/)![1],
    title: block.match(/title: '([^']+)'/)![1],
    section: block.match(/section: '([^']+)'/)![1],
    summary: block.match(/summary:\s*'([^']+)'/)?.[1],
    info: page && files[page[1]] ? readPage(files[page[1]], page[2]) : undefined,
  }
})
const pages: SearchPage[] = entries.map((e) => ({
  id: e.id,
  title: e.title,
  area: '',
  legacy: e.section.startsWith('Old'),
  info: e.info,
}))

describe('documentation navigation', () => {
  it('every page belongs to an area and has a summary for the overview', () => {
    expect(entries.length).toBeGreaterThan(75)
    const sections: string[] = docAreas.flatMap((a) => a.sections)
    expect(entries.filter((e) => !sections.includes(e.section))).toEqual([])
    expect(entries.filter((e) => !e.summary && !e.info?.lead).map((e) => e.id)).toEqual([])
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length)
  })

  it('finds pages, examples and props', () => {
    expect(searchDocs(pages, 'button')[0]).toMatchObject({ href: '#/button', kind: 'page' })
    expect(searchDocs(pages, 'maxRecords').map((r) => r.href)).toContain(
      '#/data-source-chart/prop-maxrecords',
    )
    expect(searchDocs(pages, 'button loading').some((r) => r.href == '#/button/prop-loading')).toBe(
      true,
    )
    // props shared by several pages
    expect(searchDocs(pages, 'emptyText').map((r) => r.kind)).toContain('prop')
    expect(searchDocs(pages, 'xyzzy')).toEqual([])
    expect(searchDocs(pages, ' ')).toEqual([])
  })

  it('old components come after the current ones', () => {
    const ids: string[] = searchDocs(pages, 'dialog', 100).map((r) => r.href)
    expect(ids.indexOf('#/dialog-new')).toBeLessThan(ids.indexOf('#/dialog'))
    expect(ids[0]).toBe('#/dialog-new')
  })

  it('first sentence', () => {
    expect(firstSentence('A 2.0 chart: with more. End.')).toBe('A 2.0 chart.')
    expect(firstSentence('Buttons, e.g. Save. More.')).toBe('Buttons, e.g. Save.')
  })
})
