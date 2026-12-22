import React from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  PortfolioChooser,
  PortfolioIndexEntry,
  defaultPortfolioIndexUrl,
  portfolioAddress,
  portfolioName,
} from './PortfolioChooserModule'
import { findStandardModule } from './standardModules'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.head.querySelectorAll('meta[name="portfolioLocation"]').forEach((m) => m.remove())
})

const entries: PortfolioIndexEntry[] = [
  {
    label: 'Sales Europe',
    portfolioUrl: 'sales-eu.portfolio.json',
    tags: { Region: 'Europe', Stage: 'Live' },
  },
  {
    label: 'Sales Asia',
    portfolioUrl: 'sales-asia.portfolio.json',
    tags: { Region: 'Asia', Stage: 'Live' },
  },
  {
    label: 'Sales test',
    portfolioUrl: 'sales-test.portfolio.json',
    tags: { Region: 'Europe', Stage: 'Test' },
  },
  { label: 'Default', portfolioUrl: 'default.portfolio.json' },
]

const labels = () =>
  within(screen.getByRole('list', { name: 'Portfolios' }))
    .getAllByRole('link')
    .map((a) => a.textContent)

const answer = (body: unknown, init: ResponseInit = {}) =>
  vi.fn(
    async () =>
      new Response(JSON.stringify(body), {
        headers: { 'content-type': 'application/json' },
        ...init,
      }),
  )

describe('portfolio chooser', () => {
  it('names portfolios the way the shell loads them', () => {
    expect(portfolioName('sales.portfolio.json')).toBe('sales.portfolio')
    expect(portfolioName('sales.portfolio')).toBe('sales.portfolio')
    expect(portfolioName(' a/b.portfolio.JSON?x=1 ')).toBe('a/b.portfolio')
    expect(portfolioAddress(entries[0])).toBe(
      new URL('?portfolio=sales-eu.portfolio', document.baseURI).href,
    )
  })

  it('finds the index next to the portfolios of the shell', () => {
    expect(defaultPortfolioIndexUrl()).toBe(new URL('PortfolioIndex.json', document.baseURI).href)
    const meta = document.createElement('meta')
    meta.name = 'portfolioLocation'
    meta.content = 'https://host.example/portfolio'
    document.head.appendChild(meta)
    expect(defaultPortfolioIndexUrl()).toBe('https://host.example/portfolio/PortfolioIndex.json')
  })

  it('lists the portfolios sorted, marks the current one and links to them', () => {
    render(<PortfolioChooser entries={entries} current='sales-asia.portfolio' />)
    expect(labels().map((l) => l?.replace('Current', ''))).toEqual(
      ['Default', 'Sales Asia', 'Sales Europe', 'Sales test'].map((l) =>
        expect.stringMatching('^' + l),
      ),
    )
    const current = screen.getByRole('link', { current: 'page' })
    expect(current).toHaveTextContent('Sales Asia')
    expect(current).toHaveTextContent('Current')
    expect(screen.getByRole('link', { name: /Sales Europe/ })).toHaveAttribute(
      'href',
      expect.stringContaining('?portfolio=sales-eu.portfolio'),
    )
  })

  it('filters by tags and offers only values that still lead somewhere', () => {
    render(<PortfolioChooser entries={entries} current='default.portfolio' />)
    const stage = screen.getByRole('group', { name: 'Stage' })
    fireEvent.click(within(stage).getByRole('button', { name: 'Test' }))
    expect(labels()).toEqual([expect.stringContaining('Sales test')])
    const region = screen.getByRole('group', { name: 'Region' })
    expect(within(region).queryByRole('button', { name: 'Asia' })).toBeNull()
    fireEvent.click(within(stage).getByRole('button', { name: 'All' }))
    expect(within(region).getByRole('button', { name: 'Asia' })).toBeInTheDocument()
  })

  it('searches from the given number of portfolios on', () => {
    const { rerender } = render(<PortfolioChooser entries={entries} />)
    expect(screen.queryByRole('searchbox')).toBeNull()
    rerender(<PortfolioChooser entries={entries} searchFrom={2} />)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a portfolio' }), {
      target: { value: 'asia' },
    })
    expect(labels()).toEqual([expect.stringContaining('Sales Asia')])
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a portfolio' }), {
      target: { value: 'nothing' },
    })
    expect(screen.getByText('No portfolio matches.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(labels()).toHaveLength(4)
  })

  it('hands the choice over instead of following the link', () => {
    const onChoose = vi.fn()
    render(<PortfolioChooser entries={entries} onChoose={onChoose} />)
    fireEvent.click(screen.getByRole('link', { name: /Sales Asia/ }))
    expect(onChoose).toHaveBeenCalledWith(entries[1])
  })

  it('loads the index, skips broken entries and says when it fails', async () => {
    vi.stubGlobal(
      'fetch',
      answer([
        { label: 'A', portfolioUrl: 'a.portfolio.json', tags: { x: 5 } },
        { label: 'no url' },
      ]),
    )
    render(<PortfolioChooser indexUrl='https://host.example/PortfolioIndex.json' />)
    expect(screen.getByText('Loading the portfolios…')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /^A/ })).toBeInTheDocument()
    expect(labels()).toHaveLength(1)
    cleanup()

    vi.stubGlobal('fetch', answer('<html>', { headers: { 'content-type': 'text/html' } }))
    render(<PortfolioChooser indexUrl='https://host.example/x.json' />)
    expect(await screen.findByText(/no portfolio index/)).toBeInTheDocument()
    vi.stubGlobal('fetch', answer([]))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('There are no portfolios.')).toBeInTheDocument()
  })

  it('is a standard module, also under the name of the shell', () => {
    expect(findStandardModule('portfolioChooser')?.widgetClass).toBe('portfolio-chooser')
    vi.stubGlobal('fetch', answer(entries))
    const Module = findStandardModule('portfolio-chooser')!.component
    render(
      <Module
        widget={
          { widgetHost: {}, state: { usecaseKey: 'uc', unitOfWork: { title: 'Choose' } } } as any
        }
      />,
    )
    expect(screen.getByRole('heading', { name: 'Choose' })).toBeInTheDocument()
  })
})
