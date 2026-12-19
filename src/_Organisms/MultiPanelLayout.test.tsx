import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import MultiPanelLayout, { PanelItem } from './MultiPanelLayout'

function item(title: string): PanelItem {
  return { title, icon: <span>{'icon-' + title}</span>, content: <div>{'content-' + title}</div> }
}

/** minimal DataTransfer replacement (jsdom has none) */
function createDataTransfer() {
  const data: { [k: string]: string } = {}
  return {
    setData: (k: string, v: string) => {
      data[k] = v
    },
    getData: (k: string) => data[k] ?? '',
  }
}

function renderLayout(storageKey?: string) {
  return render(
    <MultiPanelLayout
      mainContent={<div>main</div>}
      initialLeftPanelContent={[item('A'), item('B')]}
      initialRightPanelContent={[item('C')]}
      leftCollapsedMode='smallTabs'
      rightCollapsedMode='smallTabs'
      storageKey={storageKey}
    />,
  )
}

function tab(title: string): HTMLElement {
  return screen.getByText('icon-' + title).parentElement as HTMLElement
}

describe('MultiPanelLayout (C-61)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('moves the active (last) tab to the other panel via context menu without crashing', () => {
    renderLayout()
    fireEvent.click(tab('B')) // B (index 1) becomes the active left tab
    expect(screen.getByText('content-B')).toBeInTheDocument()

    fireEvent.contextMenu(tab('B'))
    fireEvent.click(screen.getByText(/Move to Right Panel/))

    // left panel falls back to the remaining tab, B is shown on the right
    expect(screen.getByText('content-A')).toBeInTheDocument()
    expect(screen.getByText('content-B')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('multiPanelLayout')!)).toEqual({
      left: ['A'],
      right: ['C', 'B'],
    })
  })

  it('moves all tabs away by drag and drop without crashing (index out of range)', () => {
    renderLayout()
    for (const title of ['B', 'A']) {
      const dataTransfer = createDataTransfer()
      fireEvent.dragStart(tab(title), { dataTransfer })
      // dropped on a tab of the other panel: the event also bubbles to the tab bar (must move once)
      fireEvent.drop(tab('C'), { dataTransfer })
    }
    // the last moved tab is the active one of the right panel
    expect(screen.getByText('content-A')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('multiPanelLayout')!)).toEqual({
      left: [],
      right: ['C', 'B', 'A'],
    })
  })

  it('ignores drops without valid drag data', () => {
    renderLayout()
    fireEvent.drop(tab('C'), { dataTransfer: createDataTransfer() })
    fireEvent.drop(tab('C'), {
      dataTransfer: { getData: (k: string) => (k === 'panel' ? 'left' : '99') },
    })
    expect(screen.getByText('content-A')).toBeInTheDocument()
    expect(screen.getByText('content-C')).toBeInTheDocument()
  })

  it('closes the context menu on Escape and on an outside click', () => {
    renderLayout()
    fireEvent.contextMenu(tab('A'))
    expect(screen.getByText(/Move to Right Panel/)).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText(/Move to Right Panel/)).not.toBeInTheDocument()

    fireEvent.contextMenu(tab('A'))
    fireEvent.mouseDown(document.body)
    expect(screen.queryByText(/Move to Right Panel/)).not.toBeInTheDocument()
  })

  it('survives a corrupt stored layout and uses the configured storage key', () => {
    localStorage.setItem('multiPanelLayout', '{not json')
    localStorage.setItem('myLayout', JSON.stringify({ left: ['A', 'C'], right: ['B'] }))
    renderLayout('myLayout')
    expect(screen.getByText('icon-C')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('myLayout')!)).toEqual({
      left: ['A', 'C'],
      right: ['B'],
    })
    expect(localStorage.getItem('multiPanelLayout')).toBe('{not json')
  })

  it('renders no left panel when there is no left content', () => {
    const { container } = render(<MultiPanelLayout mainContent={<div>main</div>} />)
    expect(screen.getByText('main')).toBeInTheDocument()
    // only the main content area remains (no empty side panel with a splitter)
    expect(container.querySelectorAll('[style*="col-resize"]').length).toBe(1)
  })
})
