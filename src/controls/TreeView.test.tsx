import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import TreeView, { TreeItem } from './TreeView'
import LegacyTreeView, { TreeNode, TreeView1 } from '../_Molecules/TreeView'

const items: TreeItem[] = [
  {
    id: 'hq',
    label: 'Head Office',
    children: [
      {
        id: 'fin',
        label: 'Finance',
        children: [
          { id: 'acc', label: 'Accounting' },
          { id: 'tax', label: 'Tax' },
        ],
      },
      { id: 'hr', label: 'Human Resources' },
      { id: 'it', label: 'IT', disabled: true },
    ],
  },
  { id: 'br', label: 'Branches', children: [{ id: 'muc', label: 'Munich' }] },
]

const item = (name: string) => screen.getByRole('treeitem', { name: new RegExp('^' + name) })

describe('TreeView', () => {
  it('opens and closes with click and keyboard, selects, one tab stop', () => {
    const onSelect = vi.fn()
    render(<TreeView items={items} onSelect={onSelect} aria-label='Units' />)
    expect(screen.getByRole('tree')).toHaveAccessibleName('Units')
    expect(screen.queryByText('Finance')).toBeNull()
    const hq = item('Head Office')
    expect(hq).toHaveAttribute('tabindex', '0')
    expect(hq).toHaveAttribute('aria-expanded', 'false')

    fireEvent.keyDown(hq, { key: 'ArrowRight' })
    expect(hq).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(hq, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(item('Finance'))
    expect(item('Finance')).toHaveAttribute('aria-level', '2')
    fireEvent.keyDown(item('Finance'), { key: 'ArrowDown' })
    expect(document.activeElement).toBe(item('Human Resources'))
    // IT is disabled: skipped
    fireEvent.keyDown(item('Human Resources'), { key: 'ArrowDown' })
    expect(document.activeElement).toBe(item('Branches'))
    fireEvent.keyDown(item('Branches'), { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith('br', expect.objectContaining({ id: 'br' }))
    expect(item('Branches')).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(item('Human Resources'), { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(item('Head Office'))
    fireEvent.keyDown(item('Head Office'), { key: 'ArrowLeft' })
    expect(screen.queryByText('Finance')).toBeNull()

    // a click on a parent row selects and toggles it (expandTrigger 'row')
    fireEvent.click(item('Head Office'))
    expect(screen.getByText('Finance')).toBeInTheDocument()
  })

  it('type-ahead, * opens all siblings, Home/End', () => {
    render(<TreeView items={items} />)
    const hq = item('Head Office')
    fireEvent.keyDown(hq, { key: '*' })
    expect(screen.getByText('Finance')).toBeInTheDocument()
    expect(screen.getByText('Munich')).toBeInTheDocument()
    fireEvent.keyDown(hq, { key: 'm' })
    expect(document.activeElement).toBe(item('Munich'))
    fireEvent.keyDown(item('Munich'), { key: 'Home' })
    expect(document.activeElement).toBe(hq)
    fireEvent.keyDown(hq, { key: 'End' })
    expect(document.activeElement).toBe(item('Munich'))
  })

  it('multiple selection: checking a parent checks the children, parents become mixed', () => {
    const onChecked = vi.fn()
    render(
      <TreeView
        items={items}
        selectionMode='multiple'
        defaultExpanded='all'
        onCheckedChange={onChecked}
      />,
    )
    expect(screen.getByRole('tree')).toHaveAttribute('aria-multiselectable', 'true')
    fireEvent.click(item('Finance'))
    expect(onChecked).toHaveBeenLastCalledWith(expect.arrayContaining(['fin', 'acc', 'tax']))
    expect(item('Finance')).toHaveAttribute('aria-checked', 'true')
    expect(item('Head Office')).toHaveAttribute('aria-checked', 'mixed')
    fireEvent.click(item('Human Resources'))
    // IT is disabled and does not count
    expect(item('Head Office')).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(item('Accounting'))
    expect(item('Finance')).toHaveAttribute('aria-checked', 'mixed')
  })

  it('loads children on demand', async () => {
    const load = vi.fn(async () => [{ id: 'c1', label: 'Child one' }])
    render(
      <TreeView
        items={[{ id: 'lazy', label: 'Archive', hasChildren: true }]}
        loadChildren={load}
      />,
    )
    await act(async () => {
      fireEvent.click(item('Archive'))
    })
    await waitFor(() => expect(screen.getByText('Child one')).toBeInTheDocument())
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('filter shows matches with their parents', () => {
    render(<TreeView items={items} filter='tax' />)
    expect(item('Head Office')).toBeInTheDocument()
    expect(item('Finance')).toBeInTheDocument()
    expect(screen.getByText('Tax')).toBeInTheDocument()
    expect(screen.queryByText('Accounting')).toBeNull()
    expect(screen.queryByText('Branches')).toBeNull()
  })

  it('empty text', () => {
    render(<TreeView items={[]} emptyText='No units' />)
    expect(screen.getByText('No units')).toBeInTheDocument()
  })
})

describe('TreeView legacy API (_Molecules/TreeView)', () => {
  const legacyNode = (id: string, children: TreeNode[] = []): TreeNode =>
    ({
      id,
      name: id,
      type: children.length ? 'folder' : 'file',
      children,
      render: (c: string) => <b>{c}!</b>,
    }) as any

  it('nodes with render functions, open by default, onNodeSelected / setSelectedNode', () => {
    const onNodeSelected = vi.fn()
    const setSelected = vi.fn()
    render(
      <LegacyTreeView
        nodes={[legacyNode('Root', [legacyNode('Leaf')])]}
        onNodeSelected={onNodeSelected}
        setSelectedNode={setSelected}
      />,
    )
    expect(screen.getByText('Leaf!')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Leaf!'))
    expect(onNodeSelected).toHaveBeenCalledWith(expect.objectContaining({ id: 'Leaf' }))
    expect(setSelected).toHaveBeenCalledWith('Leaf')
  })

  it("a node's own onSelected replaces onNodeSelected", () => {
    const own = vi.fn()
    const onNodeSelected = vi.fn()
    const n = { ...legacyNode('X'), onSelected: own }
    render(<LegacyTreeView nodes={[n]} onNodeSelected={onNodeSelected} />)
    fireEvent.click(screen.getByText('X!'))
    expect(own).toHaveBeenCalled()
    expect(onNodeSelected).not.toHaveBeenCalled()
  })

  it('TreeView1 builds folders from a path field', () => {
    render(
      <TreeView1
        keyField='name'
        pathField='path'
        data={[
          { name: 'Sales', path: 'Reports/Monthly' },
          { name: 'Stock', path: 'Reports' },
        ]}
      />,
    )
    expect(screen.getByText('Reports')).toBeInTheDocument()
    expect(screen.getByText('Monthly')).toBeInTheDocument()
    expect(screen.getByText('Sales')).toBeInTheDocument()
  })
})
