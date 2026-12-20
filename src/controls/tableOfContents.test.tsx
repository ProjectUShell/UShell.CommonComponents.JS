import React, { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import TableOfContents, { collectTocItems } from './TableOfContents'

const Page: React.FC<{ collapseInactive?: boolean; maxLevel?: number }> = (props) => {
  const content = useRef<HTMLDivElement>(null)
  return (
    <div>
      <div ref={content}>
        <h2 id='a'>Alpha</h2>
        <h3 id='a1'>Alpha one</h3>
        <h2 id='b'>Beta</h2>
        <h3 id='b1'>Beta one</h3>
        <h2>No id</h2>
        <div data-toc-ignore>
          <h2 id='hidden'>Inside an example</h2>
        </div>
      </div>
      <TableOfContents container={content} {...props} />
    </div>
  )
}

describe('TableOfContents', () => {
  // jsdom has no layout: headings are 500px apart, the page is scrolled to the top
  const tops: { [id: string]: number } = { a: 0, a1: 500, b: 1000, b1: 1500, s1: 0 }
  const original = Element.prototype.getBoundingClientRect
  beforeEach(() => {
    Element.prototype.getBoundingClientRect = function (this: Element) {
      const top: number = tops[(this as HTMLElement).id] ?? 0
      return {
        top,
        bottom: top + 20,
        left: 0,
        right: 0,
        width: 0,
        height: 20,
        x: 0,
        y: top,
        toJSON: () => ({}),
      } as DOMRect
    }
  })
  afterEach(() => {
    Element.prototype.getBoundingClientRect = original
  })

  it('collects headings with id, levels from the selector, ignores marked areas', () => {
    document.body.innerHTML =
      "<main><h2 id='x'>X</h2><h3 id='y' data-toc-label='Why'>Y</h3><h2>none</h2></main>"
    expect(collectTocItems(document.querySelector('main')!)).toEqual([
      { id: 'x', label: 'X', level: 1 },
      { id: 'y', label: 'Why', level: 2 },
    ])
    document.body.innerHTML = ''
  })

  it('renders a navigation landmark with links to the sections', async () => {
    render(<Page />)
    const nav = await screen.findByRole('navigation', { name: 'On this page' })
    expect(Array.from(nav.querySelectorAll('a')).map((a) => a.getAttribute('href'))).toEqual([
      '#a',
      '#a1',
      '#b',
      '#b1',
    ])
    // the first section counts as reached at the top
    expect(screen.getByRole('link', { name: 'Alpha' })).toHaveAttribute('aria-current', 'location')
  })

  it('a click scrolls to the target, marks it and moves the focus there', async () => {
    const scroll = vi.fn()
    window.scrollTo = scroll as any
    render(<Page />)
    fireEvent.click(await screen.findByRole('link', { name: 'Beta' }))
    // no scroll area: the window scrolls to the heading (1000px down)
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 1000 }))
    expect(document.activeElement?.id).toBe('b')
    expect(screen.getByRole('link', { name: 'Beta' })).toHaveAttribute('aria-current', 'location')
  })

  it('collapseInactive shows sub entries of the active section only; maxLevel cuts levels', async () => {
    const { unmount } = render(<Page collapseInactive />)
    await screen.findByRole('link', { name: 'Alpha one' })
    expect(screen.queryByRole('link', { name: 'Beta one' })).toBeNull()
    unmount()
    render(<Page maxLevel={1} />)
    await screen.findByRole('link', { name: 'Beta' })
    expect(screen.queryByRole('link', { name: 'Alpha one' })).toBeNull()
  })

  it('fixed items and no title', async () => {
    render(
      <>
        <h2 id='s1'>One</h2>
        <TableOfContents
          items={[{ id: 's1', label: 'First' }]}
          title={null}
          aria-label='Sections'
        />
      </>,
    )
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'First' })).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'First' })).toHaveAttribute(
        'aria-current',
        'location',
      ),
    )
  })
})

describe('collectTocItems in nested areas', () => {
  it('an ignored area outside the container does not hide its headings', () => {
    document.body.innerHTML =
      "<div data-toc-ignore><main><h2 id='x'>X</h2><div data-toc-ignore><h2 id='y'>Y</h2></div></main></div>"
    expect(collectTocItems(document.querySelector('main')!).map((i) => i.id)).toEqual(['x'])
    document.body.innerHTML = ''
  })
})
