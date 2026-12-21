import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Markdown from './Markdown'
import { parseInline, parseMarkdown, plainText, safeUrl } from './markdownModel'

afterEach(cleanup)

const html = (text: string): string => {
  const { container } = render(<Markdown text={text} />)
  const root = container.firstElementChild!
  root.querySelectorAll('*').forEach((e) => {
    Array.from(e.attributes)
      .filter((a) => !['href', 'src', 'start', 'checked'].includes(a.name))
      .forEach((a) => e.removeAttribute(a.name))
  })
  const result: string = root.innerHTML
  cleanup()
  return result
}

describe('inline marks', () => {
  it('knows bold, italic, strikethrough and code', () => {
    expect(html('a **b** *c* __d__ _e_ ~~f~~ `g*h*`')).toBe(
      '<p>a <strong>b</strong> <em>c</em> <strong>d</strong> <em>e</em> <del>f</del> <code>g*h*</code></p>',
    )
    expect(html('***both***')).toBe('<p><strong><em>both</em></strong></p>')
    expect(html('*a **b** c*')).toBe('<p><em>a <strong>b</strong> c</em></p>')
    expect(html('**a *b* c**')).toBe('<p><strong>a <em>b</em> c</strong></p>')
  })

  it('leaves signs that are no marks', () => {
    for (const text of ['2 * 3 * 4', 'snake_case_name', '** a', 'a*', 'a ` b', '~5 ~ 6', '[a] (b)'])
      expect(html(text)).toBe(`<p>${text}</p>`)
    expect(html('\\*a\\* C:\\Temp')).toBe('<p>*a* C:\\Temp</p>')
  })

  it('reads links, images and addresses', () => {
    expect(html('[a (b)](https://x.example/c_(d) "Title").')).toBe(
      '<p><a href="https://x.example/c_(d)">a (b)</a>.</p>',
    )
    expect(html('See https://x.example/a_b, (https://y.example).')).toBe(
      '<p>See <a href="https://x.example/a_b">https://x.example/a_b</a>, (<a href="https://y.example/">https://y.example</a>).</p>',
    )
    expect(html('<mailto:a@x.example>')).toBe('<p><a href="mailto:a@x.example">a@x.example</a></p>')
    expect(html('![Logo](https://x.example/l.png)')).toBe(
      '<p><img src="https://x.example/l.png"></p>',
    )
  })

  it('breaks lines only where it is wanted', () => {
    expect(html('a\nb')).toBe('<p>a b</p>')
    expect(html('a  \nb\\\nc')).toBe('<p>a<br>b<br>c</p>')
  })

  it('survives strange texts', () => {
    for (const text of ['['.repeat(3000), '*a '.repeat(3000), '>'.repeat(3000), '`'.repeat(3001)])
      expect(plainText(parseInline(text)).length).toBeGreaterThan(0)
    expect(parseMarkdown('> '.repeat(500) + 'a').length).toBe(1)
    expect(parseMarkdown(undefined as any)).toEqual([])
  })
})

describe('blocks', () => {
  it('reads headings with unique ids', () => {
    const blocks: any[] = parseMarkdown('# A b\n## Über *uns* ##\nText\n# A b\nTitle\n---\n#no')
    expect(blocks.map((b) => [b.type, b.level, b.id])).toEqual([
      ['heading', 1, 'a-b'],
      ['heading', 2, 'über-uns'],
      ['paragraph', undefined, undefined],
      ['heading', 1, 'a-b-1'],
      ['heading', 2, 'title'],
      ['paragraph', undefined, undefined],
    ])
  })

  it('reads nested lists', () => {
    expect(html('- a\n  - b\n  - c\n- d')).toBe(
      '<ul><li>a<ul><li>b</li><li>c</li></ul></li><li>d</li></ul>',
    )
    expect(html('3. a\n4. b\n   more')).toBe('<ol start="3"><li>a</li><li>b more</li></ol>')
    expect(html('- a\n\n- b')).toBe(
      '<ul><li><div><p>a</p></div></li><li><div><p>b</p></div></li></ul>',
    )
    expect(html('Text\n- a\n\nEnd')).toBe('<p>Text</p><ul><li>a</li></ul><p>End</p>')
    expect(html('In\n2026. was')).toBe('<p>In 2026. was</p>')
  })

  it('reads check boxes', () => {
    render(<Markdown text={'- [x] a\n- [ ] b'} />)
    expect(screen.getAllByRole<HTMLInputElement>('checkbox').map((c) => c.checked)).toEqual([
      true,
      false,
    ])
  })

  it('reads code, quotes, rules and tables', () => {
    expect(html('```json\n{ "a": "<b>" }\n\n- x\n```\nEnd')).toBe(
      '<pre><code>{ "a": "&lt;b&gt;" }\n\n- x</code></pre><p>End</p>',
    )
    expect(html('> a\nb\n>\n> - c\n\n---')).toBe(
      '<blockquote><p>a b</p><ul><li>c</li></ul></blockquote><hr>',
    )
    expect(html('a | b\n--|:-:\n1 \\| 2 | **3**\n4')).toBe(
      '<div><table><thead><tr><th>a</th><th>b</th></tr></thead><tbody><tr><td>1 | 2</td><td><strong>3</strong></td></tr></tbody></table></div><p>4</p>',
    )
  })
})

describe('safety', () => {
  it('shows html as text', () => {
    expect(html('<img src=x onerror=alert(1)> <b>a</b>')).toBe(
      '<p>&lt;img src=x onerror=alert(1)&gt; &lt;b&gt;a&lt;/b&gt;</p>',
    )
  })

  it('has no links that run scripts', () => {
    for (const url of [
      'javascript:alert(1)',
      ' JaVaScRiPt:alert(1)',
      'java\tscript:alert(1)',
      'data:text/html,x',
      'vbscript:x',
      'blob:x',
    ]) {
      expect(safeUrl(url)).toBeNull()
      expect(html(`[a](<${url}>) ![b](<${url}>)`)).toBe('<p>a b</p>')
    }
  })

  it('resolves relative addresses', () => {
    expect(safeUrl('a.md', 'https://x.example/docs/')).toBe('https://x.example/docs/a.md')
    expect(safeUrl('../i.png', 'https://x.example/docs/b.md')).toBe('https://x.example/i.png')
  })
})

describe('links', () => {
  it('start commands with values', () => {
    const onCommand = vi.fn()
    render(<Markdown text='[New](command:crm.new?country=3&name=A%20B)' onCommand={onCommand} />)
    fireEvent.click(screen.getByRole('button', { name: 'New' }))
    expect(onCommand).toHaveBeenCalledWith('crm.new', { country: '3', name: 'A B' })
    cleanup()
    render(<Markdown text='[New](command:crm.new)' />)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('jump to a heading of the text', () => {
    render(<Markdown text={'[Go](#part-two)\n\n## Part two'} />)
    fireEvent.click(screen.getByRole('link', { name: 'Go' }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Part two' }))
  })
})
