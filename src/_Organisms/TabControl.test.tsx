import React, { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import TabControl, { TabItem } from './TabControl'

function tab(id: string): TabItem {
  return {
    id,
    tag: id,
    title: id,
    canClose: true,
    renderMethod: () => <div>{'content-' + id}</div>,
  }
}

/** closes tabs, but (like a simple consumer) does not change initialActiveTabIndex */
const Host: React.FC<{ initialIndex: number }> = ({ initialIndex }) => {
  const [tabs, setTabs] = useState<TabItem[]>([tab('A'), tab('B'), tab('C')])
  return (
    <TabControl
      tabItems={tabs}
      initialActiveTabIndex={initialIndex}
      onTabChange={() => {}}
      onTabClose={(t) => setTabs((ts) => ts.filter((x) => x.id !== t.id))}
    />
  )
}

describe('TabControl (C-71)', () => {
  it('keeps the active tab when an earlier tab is closed', () => {
    render(<Host initialIndex={0} />)
    fireEvent.click(screen.getByText('C'))
    expect(screen.getByText('content-C')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Close A'))
    expect(screen.getByText('content-C')).toBeInTheDocument()
  })

  it('shows the previous tab after the active last tab was closed (not a blank page)', () => {
    render(<Host initialIndex={2} />)
    expect(screen.getByText('content-C')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Close C'))
    expect(screen.getByText('content-B')).toBeInTheDocument()
  })

  it('remounts the content when switching tabs', () => {
    const Counter: React.FC = () => {
      const [n, setN] = useState(0)
      return <button onClick={() => setN(n + 1)}>{'count ' + n}</button>
    }
    const tabs: TabItem[] = [
      { ...tab('A'), renderMethod: () => <Counter /> },
      { ...tab('B'), renderMethod: () => <Counter /> },
    ]
    render(
      <TabControl
        tabItems={tabs}
        initialActiveTabIndex={0}
        onTabChange={() => {}}
        onTabClose={() => {}}
      />,
    )
    fireEvent.click(screen.getByText('count 0'))
    expect(screen.getByText('count 1')).toBeInTheDocument()
    fireEvent.click(screen.getByText('B'))
    // state of tab A must not leak into tab B
    expect(screen.getByText('count 0')).toBeInTheDocument()
  })
})
