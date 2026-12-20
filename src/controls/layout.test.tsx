import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import SplitPane from './SplitPane'
import Card from './Card'
import PageHeader from './PageHeader'
import Toolbar from './Toolbar'
import { Divider, EmptyState, Skeleton } from './LayoutBits'
import MultiPanelLayout from '../_Organisms/MultiPanelLayout'

describe('SplitPane', () => {
  beforeEach(() => localStorage.clear())

  it('resizes with the keyboard within the limits and collapses with Enter', () => {
    const onSize = vi.fn()
    const onCollapsed = vi.fn()
    render(
      <SplitPane
        defaultSize={200}
        minSize={150}
        maxSize={260}
        collapsible
        onSizeChange={onSize}
        onCollapsedChange={onCollapsed}
        collapsedLabel='Filters'
      >
        <div>left pane</div>
        <div>right pane</div>
      </SplitPane>,
    )
    const sep = screen.getByRole('separator', { name: 'Resize' })
    expect(sep).toHaveAttribute('aria-valuenow', '200')
    fireEvent.keyDown(sep, { key: 'ArrowRight' })
    expect(onSize).toHaveBeenLastCalledWith(216)
    fireEvent.keyDown(sep, { key: 'End' })
    expect(onSize).toHaveBeenLastCalledWith(260)
    fireEvent.keyDown(sep, { key: 'Home' })
    expect(onSize).toHaveBeenLastCalledWith(150)
    fireEvent.keyDown(sep, { key: 'Enter' })
    expect(onCollapsed).toHaveBeenLastCalledWith(true)
    expect(screen.getByText('left pane').parentElement).toHaveAttribute('hidden')
    fireEvent.click(screen.getByRole('button', { name: 'Show Filters' }))
    expect(screen.getByText('left pane').parentElement).not.toHaveAttribute('hidden')
  })

  it("primary 'end': arrows towards the pane shrink it; size and state are stored", () => {
    render(
      <SplitPane
        primary='end'
        defaultSize={200}
        minSize={100}
        maxSize={400}
        storageKey='test.split'
      >
        <div>main</div>
        <div>details</div>
      </SplitPane>,
    )
    const sep = screen.getByRole('separator')
    fireEvent.keyDown(sep, { key: 'ArrowRight' })
    expect(sep).toHaveAttribute('aria-valuenow', '184')
    expect(JSON.parse(localStorage.getItem('test.split')!).size).toBe(184)
  })
})

describe('Card', () => {
  it('header, actions, footer; collapsible body', () => {
    render(
      <Card
        title='Contract'
        description='P-2026-0042'
        actions={<button>Edit</button>}
        footer={<button>Open</button>}
        collapsible
      >
        body text
      </Card>,
    )
    expect(screen.getByRole('heading', { name: /Contract/ })).toBeInTheDocument()
    const toggle = screen.getByRole('button', { name: /Contract/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(toggle)
    expect(screen.queryByText('body text')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Open' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  })

  it('clickable card works with the keyboard and shows the selection', () => {
    const onClick = vi.fn()
    render(
      <Card title='Basic plan' onClick={onClick} selected>
        5 users
      </Card>,
    )
    const card = screen.getByRole('button', { name: /Basic plan/ })
    expect(card).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(card, { key: 'Enter' })
    fireEvent.click(card)
    expect(onClick).toHaveBeenCalledTimes(2)
  })
})

describe('PageHeader, EmptyState, Divider, Skeleton', () => {
  it('PageHeader: heading, breadcrumb, back, actions', () => {
    const back = vi.fn()
    render(
      <PageHeader
        title='Anna Müller'
        description='Employee 4711'
        breadcrumb={[{ label: 'Employees', onClick: () => {} }, { label: 'Anna Müller' }]}
        onBack={back}
        actions={<button>Edit</button>}
      />,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Anna Müller' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(back).toHaveBeenCalled()
  })

  it('EmptyState, Divider and Skeleton render', () => {
    const { container } = render(
      <>
        <EmptyState
          kind='search'
          title='No contracts found'
          actions={<button>Reset filter</button>}
        />
        <Divider label='or' />
        <Divider orientation='vertical' />
        <Skeleton lines={3} />
      </>,
    )
    expect(screen.getByText('No contracts found')).toBeInTheDocument()
    expect(screen.getAllByRole('separator')).toHaveLength(2)
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(3)
  })
})

describe('Toolbar', () => {
  it('one tab stop, arrows move, toggles report their state, separators are tidied', () => {
    const onNew = vi.fn()
    render(
      <Toolbar
        aria-label='Contracts'
        overflow={false}
        items={[
          { id: 's0', type: 'separator', label: '' },
          { id: 'new', label: 'New', onClick: onNew },
          { id: 's1', type: 'separator', label: '' },
          { id: 's2', type: 'separator', label: '' },
          { id: 'grid', label: 'Grid', type: 'toggle', pressed: true },
          { id: 'del', label: 'Delete', disabled: true },
        ]}
      />,
    )
    const bar = screen.getByRole('toolbar', { name: 'Contracts' })
    expect(bar.querySelectorAll('[role=separator]')).toHaveLength(1)
    const newBtn = screen.getByRole('button', { name: 'New' })
    const grid = screen.getByRole('button', { name: 'Grid' })
    expect(newBtn).toHaveAttribute('tabindex', '0')
    expect(grid).toHaveAttribute('tabindex', '-1')
    expect(grid).toHaveAttribute('aria-pressed', 'true')
    newBtn.focus()
    fireEvent.keyDown(newBtn, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(grid)
    // the disabled button is skipped; wraps around
    fireEvent.keyDown(grid, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(newBtn)
    fireEvent.click(newBtn)
    expect(onNew).toHaveBeenCalled()
  })
})

describe('MultiPanelLayout (2.0 styling)', () => {
  it('splitters and panel tabs are accessible', () => {
    render(
      <MultiPanelLayout
        storageKey='test.mpl'
        leftCollapsedMode='smallTabs'
        initialLeftPanelContent={[
          { title: 'Structure', icon: <span>S</span>, content: <div>tree</div> },
        ]}
        mainContent={<div>main</div>}
      />,
    )
    const sep = screen.getByRole('separator', { name: 'Resize left panel' })
    expect(sep).toHaveAttribute('tabindex', '0')
    const tab = screen.getByRole('button', { name: 'Structure' })
    expect(tab).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(tab)
    expect(tab).toHaveAttribute('aria-pressed', 'false')
  })
})
