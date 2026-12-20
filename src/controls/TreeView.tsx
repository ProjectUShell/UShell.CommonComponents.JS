import React, { useEffect, useMemo, useRef, useState } from 'react'
import { cx } from './controlStyles'
import Checkbox from './Checkbox'
import Spinner from './Spinner'

export interface TreeItem {
  id: string
  label: React.ReactNode
  /** text for filtering and type-ahead (default: label if it is a string) */
  text?: string
  icon?: React.ReactNode
  badge?: React.ReactNode
  disabled?: boolean
  children?: TreeItem[]
  /** the item has children that are loaded on demand with loadChildren */
  hasChildren?: boolean
  /** any data of the caller */
  data?: any
}

export type TreeSelectionMode = 'single' | 'multiple' | 'none'
export type ExpandTrigger = 'icon' | 'row'

export interface TreeViewProps {
  items?: TreeItem[]
  /** 'single' (default): one selected item; 'multiple': checkboxes; 'none': navigation only */
  selectionMode?: TreeSelectionMode
  /** selected item (single selection) */
  value?: string | null
  defaultValue?: string | null
  onSelect?: (id: string, item: TreeItem) => void
  /**
   * double click or Enter on an item ("open", "dive"); with it, Enter activates and Space selects
   */
  onActivate?: (id: string, item: TreeItem) => void
  /** checked items (multiple selection); checking a parent checks its loaded descendants */
  checked?: string[]
  defaultChecked?: string[]
  onCheckedChange?: (ids: string[]) => void
  /** open items; 'all' opens every loaded parent */
  expanded?: string[]
  defaultExpanded?: string[] | 'all'
  onExpandedChange?: (ids: string[]) => void
  /** 'row' (default): a click on a parent row also opens/closes it; 'icon': only the chevron does */
  expandTrigger?: ExpandTrigger
  /** loads the children of an item with hasChildren */
  loadChildren?: (item: TreeItem) => Promise<TreeItem[]>
  /** shows matching items and their parents (case-insensitive), opens everything while set */
  filter?: string
  /** content at the end of a row, visible on hover and focus (e.g. an IconButton) */
  renderActions?: (item: TreeItem) => React.ReactNode
  /** replaces the label rendering */
  renderLabel?: (item: TreeItem, state: { selected: boolean; hovered: boolean }) => React.ReactNode
  onItemContextMenu?: (e: React.MouseEvent, item: TreeItem) => void
  size?: 'small' | 'medium'
  /** indentation per level in px */
  indent?: number
  /** shown when there are no items */
  emptyText?: React.ReactNode
  'aria-label'?: string
  className?: string
}

interface Row {
  item: TreeItem
  depth: number
  parentId: string | null
  posInSet: number
  setSize: number
  isParent: boolean
  open: boolean
  loading: boolean
}

function textOf(item: TreeItem): string {
  if (item.text !== undefined) return item.text
  return typeof item.label == 'string' || typeof item.label == 'number' ? String(item.label) : ''
}

function collectParents(items: TreeItem[], result: string[] = []): string[] {
  for (const i of items) {
    if (i.children && i.children.length > 0) {
      result.push(i.id)
      collectParents(i.children, result)
    }
  }
  return result
}

function descendantIds(
  item: TreeItem,
  children: (i: TreeItem) => TreeItem[] | undefined,
): string[] {
  const result: string[] = []
  for (const c of children(item) ?? []) {
    if (c.disabled) continue
    result.push(c.id, ...descendantIds(c, children))
  }
  return result
}

const Chevron: React.FC<{ open: boolean }> = ({ open }) => (
  <svg
    viewBox='0 0 16 16'
    aria-hidden='true'
    className={cx('h-3.5 w-3.5 transition-transform', open && 'rotate-90')}
    fill='none'
    stroke='currentColor'
    strokeWidth={2}
    strokeLinecap='round'
    strokeLinejoin='round'
  >
    <path d='M6 3.5 10.5 8 6 12.5' />
  </svg>
)

/**
 * Hierarchical list (org units, folders, chart of accounts, permissions).
 * Single selection, checkboxes with partly checked parents, lazy loading, filter, row actions.
 * Keyboard (WAI-ARIA tree): Up/Down, Right opens or goes to the first child, Left closes or goes
 * to the parent, Home/End, Enter/Space selects (or checks), * opens all siblings, typing jumps.
 *
 * @example
 * <TreeView items={units} value={unit} onSelect={setUnit} defaultExpanded='all' />
 */
const TreeView: React.FC<TreeViewProps & LegacyTreeViewProps> = (props) => {
  const legacy: boolean = !props.items && !!props.nodes
  const p: TreeViewProps = legacy ? fromLegacyProps(props) : props
  const {
    items = [],
    selectionMode = 'single',
    value,
    defaultValue = null,
    onSelect,
    onActivate,
    checked,
    defaultChecked = [],
    onCheckedChange,
    expanded,
    defaultExpanded,
    onExpandedChange,
    expandTrigger = 'row',
    loadChildren,
    filter,
    renderActions,
    renderLabel,
    onItemContextMenu,
    size = 'medium',
    indent = 16,
    emptyText,
    className,
  } = p

  // ---------- state ----------
  const [loaded, setLoaded] = useState<{ [id: string]: TreeItem[] }>({})
  const [loading, setLoading] = useState<{ [id: string]: boolean }>({})
  const childrenOf = (i: TreeItem): TreeItem[] | undefined =>
    i.children && i.children.length > 0 ? i.children : loaded[i.id]
  const isParent = (i: TreeItem): boolean =>
    (i.children !== undefined && i.children.length > 0) ||
    (!!i.hasChildren && (loaded[i.id] === undefined || loaded[i.id].length > 0))

  const [innerExpanded, setInnerExpanded] = useState<string[]>(() =>
    defaultExpanded == 'all' ? collectParents(items) : (defaultExpanded ?? []),
  )
  const expandedIds: string[] = expanded ?? innerExpanded
  // 'all': parents that appear later (new items) are opened as well
  const seenParents = useRef<Set<string>>(new Set(collectParents(items)))
  useEffect(() => {
    if (defaultExpanded != 'all' || expanded) return
    const added: string[] = collectParents(items).filter((id) => !seenParents.current.has(id))
    added.forEach((id) => seenParents.current.add(id))
    if (added.length > 0) setInnerExpanded((e) => [...e, ...added])
  }, [items])

  const [innerValue, setInnerValue] = useState<string | null>(defaultValue)
  const selectedId: string | null = value !== undefined ? value : innerValue
  const [innerChecked, setInnerChecked] = useState<string[]>(defaultChecked)
  const checkedIds: string[] = checked ?? innerChecked
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const typeAhead = useRef<{ text: string; time: number }>({ text: '', time: 0 })

  // ---------- filter ----------
  const filterText: string = (filter ?? '').trim().toLowerCase()
  const matches = useMemo(() => {
    if (!filterText) return null
    const visible = new Set<string>()
    const walk = (list: TreeItem[]): boolean => {
      let any = false
      for (const i of list) {
        const self: boolean = textOf(i).toLowerCase().includes(filterText)
        const child: boolean = walk(childrenOf(i) ?? [])
        if (self || child) {
          visible.add(i.id)
          any = true
        }
      }
      return any
    }
    walk(items)
    return visible
  }, [filterText, items, loaded])

  // ---------- visible rows ----------
  const rows: Row[] = useMemo(() => {
    const result: Row[] = []
    const walk = (list: TreeItem[], depth: number, parentId: string | null) => {
      const shown: TreeItem[] = matches ? list.filter((i) => matches.has(i.id)) : list
      shown.forEach((item, index) => {
        const parent: boolean = isParent(item)
        const open: boolean = parent && (!!matches || expandedIds.includes(item.id))
        result.push({
          item,
          depth,
          parentId,
          posInSet: index + 1,
          setSize: shown.length,
          isParent: parent,
          open,
          loading: !!loading[item.id],
        })
        if (open) walk(childrenOf(item) ?? [], depth + 1, item.id)
      })
    }
    walk(items, 0, null)
    return result
  }, [items, loaded, loading, expandedIds, matches])

  const byId: { [id: string]: Row } = {}
  rows.forEach((r) => (byId[r.item.id] = r))
  const tabStopId: string | null =
    (focusedId && byId[focusedId] && focusedId) ||
    (selectedId && byId[selectedId] && selectedId) ||
    rows.find((r) => !r.item.disabled)?.item.id ||
    null

  // ---------- actions ----------
  function setExpanded(next: string[]) {
    if (expanded === undefined) setInnerExpanded(next)
    onExpandedChange?.(next)
  }

  function open(row: Row) {
    if (!row.isParent || expandedIds.includes(row.item.id)) return
    setExpanded([...expandedIds, row.item.id])
    load(row.item)
  }

  /** loads the children of a lazy item once */
  function load(item: TreeItem) {
    if (
      item.hasChildren &&
      !(item.children && item.children.length > 0) &&
      !loaded[item.id] &&
      loadChildren
    ) {
      setLoading((l) => ({ ...l, [item.id]: true }))
      loadChildren(item)
        .then((children) => setLoaded((l) => ({ ...l, [item.id]: children })))
        .catch(() => setLoaded((l) => ({ ...l, [item.id]: [] })))
        .finally(() => setLoading((l) => ({ ...l, [item.id]: false })))
    }
  }

  function close(row: Row) {
    if (!expandedIds.includes(row.item.id)) return
    setExpanded(expandedIds.filter((id) => id !== row.item.id))
  }

  function toggle(row: Row) {
    if (row.open) close(row)
    else open(row)
  }

  function select(row: Row) {
    if (row.item.disabled) return
    if (selectionMode == 'multiple') {
      toggleChecked(row.item)
      return
    }
    if (selectionMode == 'single') {
      if (value === undefined) setInnerValue(row.item.id)
    }
    onSelect?.(row.item.id, row.item)
  }

  function checkState(item: TreeItem): boolean | 'mixed' {
    const desc: string[] = descendantIds(item, childrenOf)
    if (desc.length == 0) return checkedIds.includes(item.id)
    const count: number = desc.filter((id) => checkedIds.includes(id)).length
    if (count == desc.length) return true
    if (count == 0) return checkedIds.includes(item.id) ? 'mixed' : false
    return 'mixed'
  }

  function toggleChecked(item: TreeItem) {
    const ids: string[] = [item.id, ...descendantIds(item, childrenOf)]
    const on: boolean = checkState(item) !== true
    let next: string[] = checkedIds.filter((id) => !ids.includes(id))
    if (on) next = [...next, ...ids]
    // parents follow their children
    const fix = (list: TreeItem[]) => {
      for (const i of list) {
        const children = childrenOf(i)
        if (!children || children.length == 0) continue
        fix(children)
        const desc: string[] = descendantIds(i, childrenOf)
        const all: boolean = desc.length > 0 && desc.every((id) => next.includes(id))
        next = next.filter((id) => id !== i.id)
        if (all && !i.disabled) next.push(i.id)
      }
    }
    fix(items)
    if (checked === undefined) setInnerChecked(next)
    onCheckedChange?.(next)
  }

  function focusRow(id: string | undefined | null) {
    if (!id) return
    setFocusedId(id)
    const el = containerRef.current?.querySelector<HTMLElement>(`[data-tree-id="${cssEscape(id)}"]`)
    el?.focus()
  }

  function onKeyDown(e: React.KeyboardEvent, row: Row) {
    const index: number = rows.indexOf(row)
    const enabled = (r: Row | undefined) => r && !r.item.disabled
    const next = (from: number, step: number): Row | undefined => {
      for (let i = from + step; i >= 0 && i < rows.length; i += step)
        if (enabled(rows[i])) return rows[i]
      return undefined
    }
    let handled = true
    switch (e.key) {
      case 'ArrowDown':
        focusRow(next(index, 1)?.item.id)
        break
      case 'ArrowUp':
        focusRow(next(index, -1)?.item.id)
        break
      case 'Home':
        focusRow(next(-1, 1)?.item.id)
        break
      case 'End':
        focusRow(next(rows.length, -1)?.item.id)
        break
      case 'ArrowRight':
        if (row.isParent && !row.open) open(row)
        else if (row.open)
          focusRow(rows[index + 1]?.depth > row.depth ? rows[index + 1].item.id : null)
        break
      case 'ArrowLeft':
        if (row.open) close(row)
        else focusRow(row.parentId)
        break
      case 'Enter':
        if (onActivate && !row.item.disabled) {
          e.preventDefault()
          select(row)
          onActivate(row.item.id, row.item)
          break
        }
        select(row)
        break
      case ' ':
        select(row)
        break
      case '*': {
        const siblings: Row[] = rows.filter(
          (r) => r.parentId === row.parentId && r.isParent && !r.open,
        )
        siblings.forEach((s) => load(s.item))
        if (siblings.length > 0) setExpanded([...expandedIds, ...siblings.map((s) => s.item.id)])
        break
      }
      default:
        handled = false
        if (e.key.length == 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const now: number = Date.now()
          const t = typeAhead.current
          t.text = (now - t.time < 600 ? t.text : '') + e.key.toLowerCase()
          t.time = now
          const ordered: Row[] = [...rows.slice(index + 1), ...rows.slice(0, index + 1)]
          const hit: Row | undefined = ordered.find(
            (r) => enabled(r) && textOf(r.item).toLowerCase().startsWith(t.text),
          )
          if (hit) {
            focusRow(hit.item.id)
            handled = true
          }
        }
    }
    if (handled) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  // ---------- render ----------
  if (rows.length == 0) {
    return (
      <div className={cx('px-2 py-3 text-sm text-fg-muted', className)}>
        {emptyText ?? (filterText ? 'No matches' : 'No items')}
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      role='tree'
      aria-label={p['aria-label']}
      aria-multiselectable={selectionMode == 'multiple' || undefined}
      className={cx('flex flex-col gap-px text-sm text-fg', className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocusedId(null)
      }}
    >
      {rows.map((row) => {
        const item: TreeItem = row.item
        const selected: boolean = selectionMode == 'single' && selectedId == item.id
        const hovered: boolean = hoveredId == item.id
        const state: boolean | 'mixed' = selectionMode == 'multiple' ? checkState(item) : false
        return (
          <div
            key={item.id}
            role='treeitem'
            data-tree-id={item.id}
            aria-level={row.depth + 1}
            aria-posinset={row.posInSet}
            aria-setsize={row.setSize}
            aria-expanded={row.isParent ? row.open : undefined}
            aria-selected={selectionMode == 'single' ? selected : undefined}
            aria-checked={selectionMode == 'multiple' ? state : undefined}
            aria-disabled={item.disabled || undefined}
            aria-busy={row.loading || undefined}
            tabIndex={tabStopId == item.id ? 0 : -1}
            onFocus={() => setFocusedId(item.id)}
            onKeyDown={(e) => onKeyDown(e, row)}
            onMouseEnter={() => setHoveredId(item.id)}
            onMouseLeave={() => setHoveredId(null)}
            onContextMenu={onItemContextMenu ? (e) => onItemContextMenu(e, item) : undefined}
            onClick={(e) => {
              if (item.disabled) return
              e.stopPropagation()
              select(row)
              if (row.isParent && expandTrigger == 'row' && selectionMode != 'multiple') toggle(row)
            }}
            onDoubleClick={
              onActivate
                ? (e) => {
                    if (item.disabled) return
                    e.stopPropagation()
                    onActivate(item.id, item)
                  }
                : undefined
            }
            className={cx(
              'group flex cursor-pointer select-none items-center gap-1.5 rounded-control pr-2 outline-none focus-visible:ushell-focus',
              size == 'small' ? 'min-h-7 py-0.5' : 'min-h-8 py-1',
              selected
                ? 'bg-primary-subtle font-medium text-primary-text'
                : !item.disabled && 'hover:bg-hover',
              item.disabled && 'cursor-default text-fg-subtle',
            )}
            style={{ paddingLeft: `calc(0.25rem + ${row.depth * indent}px)` }}
          >
            <span
              className={cx(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-control text-fg-muted',
                row.isParent && 'hover:bg-hover hover:text-fg',
              )}
              onClick={(e) => {
                if (!row.isParent) return
                e.stopPropagation()
                toggle(row)
              }}
              aria-hidden='true'
            >
              {row.loading ? (
                <Spinner size='small' label='Loading' />
              ) : (
                row.isParent && <Chevron open={row.open} />
              )}
            </span>
            {selectionMode == 'multiple' && (
              <span onClick={(e) => e.stopPropagation()} className='flex items-center'>
                <Checkbox
                  tabIndex={-1}
                  aria-hidden='true'
                  checked={state === true}
                  indeterminate={state === 'mixed'}
                  disabled={item.disabled}
                  onChange={() => toggleChecked(item)}
                />
              </span>
            )}
            {item.icon && (
              <span className='flex shrink-0 items-center text-fg-muted'>{item.icon}</span>
            )}
            <span
              className={cx('min-w-0 grow truncate', row.isParent && !selected && 'font-medium')}
            >
              {renderLabel ? (
                renderLabel(item, { selected, hovered })
              ) : (
                <Highlight text={item.label} query={filterText} />
              )}
            </span>
            {item.badge !== undefined && (
              <span className='shrink-0 rounded-full bg-surface-sunken px-1.5 text-xs text-fg-muted'>
                {item.badge}
              </span>
            )}
            {renderActions && (
              <span
                className='flex shrink-0 items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 group-focus-visible:opacity-100'
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
              >
                {renderActions(item)}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

const Highlight: React.FC<{ text: React.ReactNode; query: string }> = ({ text, query }) => {
  if (!query || typeof text != 'string') return <>{text}</>
  const i: number = text.toLowerCase().indexOf(query)
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className='rounded-sm bg-warning-subtle px-0 text-inherit'>
        {text.slice(i, i + query.length)}
      </mark>
      {text.slice(i + query.length)}
    </>
  )
}

function cssEscape(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value)
  return value.replace(/["\\]/g, '\\$&')
}

// ---------------------------------------------------------------------------------------------
// Legacy API (TreeView before 2.0): nodes with render functions. Kept so existing modules work.
// ---------------------------------------------------------------------------------------------

/** @deprecated use TreeItem */
export class TreeNode {
  id: any
  children: TreeNode[] = []
  name: string = ''
  type: 'folder' | 'file' = 'file'
  render: (column: string, data?: TreeNodeRenderData) => JSX.Element = () => <div>{this.name}</div>
  onSelected?: () => void = () => {}
  onContextMenu?: (event: React.MouseEvent) => void
}

/** @deprecated use renderLabel */
export class TreeNodeRenderData {
  name: string = ''
  isHovered: boolean = false
  isSelected: boolean = false
}

/** @deprecated props of the TreeView before 2.0 */
export interface LegacyTreeViewProps {
  /** @deprecated use items */
  nodes?: TreeNode[]
  /** @deprecated use onSelect */
  onNodeSelected?: (n: TreeNode) => void
  /** @deprecated use indent */
  indentationPerLevelInPx?: number
  /** @deprecated use value */
  selectedNode?: string | null
  /** @deprecated use onSelect */
  setSelectedNode?: (n: string | null) => void
}

function fromLegacyProps(props: TreeViewProps & LegacyTreeViewProps): TreeViewProps {
  const nodesById: { [id: string]: TreeNode } = {}
  const toItems = (nodes: TreeNode[]): TreeItem[] =>
    nodes.map((n) => {
      nodesById[String(n.id)] = n
      return {
        id: String(n.id),
        label: n.name,
        text: n.name,
        children: n.children && n.children.length > 0 ? toItems(n.children) : undefined,
        data: n,
      }
    })
  const items: TreeItem[] = toItems(props.nodes ?? [])
  return {
    ...props,
    items,
    // folders were open by default
    defaultExpanded: props.defaultExpanded ?? 'all',
    indent: props.indent ?? props.indentationPerLevelInPx ?? 30,
    value:
      props.value !== undefined
        ? props.value
        : props.selectedNode !== undefined && props.selectedNode !== null
          ? String(props.selectedNode)
          : props.selectedNode,
    renderLabel:
      props.renderLabel ??
      ((item, state) => {
        const n: TreeNode = item.data
        return n.render
          ? n.render(n.name, { name: n.name, isHovered: state.hovered, isSelected: state.selected })
          : n.name
      }),
    onItemContextMenu:
      props.onItemContextMenu ??
      ((e, item) => {
        const n: TreeNode = item.data
        n.onContextMenu?.(e)
      }),
    onSelect: (id, item) => {
      const n: TreeNode = nodesById[id]
      props.setSelectedNode?.(n ? n.id : id)
      // as before: a node's own onSelected replaces onNodeSelected
      if (n?.onSelected) n.onSelected()
      else if (n) props.onNodeSelected?.(n)
      props.onSelect?.(id, item)
    },
  }
}

export default TreeView
