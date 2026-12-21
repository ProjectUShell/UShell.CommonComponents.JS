import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import Icon from '../../icons/Icon'
import Checkbox from '../../controls/Checkbox'
import { cx } from '../../controls/controlStyles'
import { DataTableColumn, formatCellValue, getColumnValue } from '../../controls/dataTableModel'
import { Thumbnail } from '../DocumentList'
import { fileExtension, fileIconOf, formatFileSize } from '../fileModel'
import { AfsDocument, AfsItem, parentOf } from './afsOperations'

export type ExplorerView = 'list' | 'tiles'
export interface ExplorerSort {
  key: string
  descending: boolean
}

export interface ExplorerListHandle {
  /** moves the focus into the list, to the item when given */
  focus: (path?: string) => void
}

export interface ExplorerListProps {
  /** sorted; the folders and files in the order they are shown */
  items: AfsItem[]
  view: ExplorerView
  sort: ExplorerSort
  onSort: (key: string) => void
  /** paths */
  selected: string[]
  onSelect: (paths: string[]) => void
  onOpen: (item: AfsItem) => void
  /** right click or menu key; null: the empty area */
  onMenu: (item: AfsItem | null, x: number, y: number) => void
  onDragStart?: (e: React.DragEvent, item: AfsItem) => void
  onDragEnd?: () => void
  /** shown faded */
  cut: string[]
  /** something is dragged over this folder */
  target: string | null
  /** results of a search: shows where the items are */
  folderLabel?: (path: string) => string
  loadThumbnail?: (document: AfsDocument) => Promise<Blob | null>
  columns?: DataTableColumn<AfsDocument>[]
  /** instead of items */
  empty?: React.ReactNode
  busy?: boolean
  locale?: string
  'aria-label': string
}

/** more are rendered while scrolling */
const pageSize = 200

export const typeText = (item: AfsItem): string => {
  if (item.kind == 'folder') return 'Folder'
  const extension: string = fileExtension(item.name)
  return extension ? extension.toUpperCase() : 'File'
}

/** Folders and files with multiple selection by mouse, keyboard, checkboxes and a frame. */
const ExplorerList = React.forwardRef<ExplorerListHandle, ExplorerListProps>((props, ref) => {
  const { items, view, sort, selected, onSelect, onOpen, onMenu, cut, target, locale } = props
  const root = useRef<HTMLDivElement>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const anchor = useRef<string | null>(null)
  const typed = useRef({ text: '', time: 0 })
  const [limit, setLimit] = useState(pageSize)
  const [frame, setFrame] = useState<React.CSSProperties | null>(null)
  const label: string = props['aria-label']
  useEffect(() => setLimit(pageSize), [label, view])

  const shown: AfsItem[] = items.slice(0, limit)
  const isSelected = useMemo(() => new Set(selected), [selected])
  const indexOf = (path: string | null): number => items.findIndex((i) => i.path == path)
  const elements = (): HTMLElement[] =>
    Array.from(root.current?.querySelectorAll<HTMLElement>('[data-explorer-item]') ?? [])
  const pendingFocus = useRef<number | null>(null)
  const focusIndex = (index: number) => {
    if (index < 0 || index >= items.length) return
    setFocused(items[index].path)
    const element: HTMLElement | undefined = elements()[index]
    if (element) {
      element.focus({ preventScroll: true })
      element.scrollIntoView?.({ block: 'nearest' })
    } else {
      pendingFocus.current = index
      setLimit(index + pageSize)
    }
  }
  useEffect(() => {
    if (pendingFocus.current === null) return
    const index: number = pendingFocus.current
    pendingFocus.current = null
    focusIndex(index)
  }, [limit])
  useImperativeHandle(ref, () => ({
    focus: (path) => {
      const index: number = path ? indexOf(path) : Math.max(0, indexOf(focused))
      if (items.length == 0) root.current?.focus()
      else focusIndex(Math.max(0, index))
    },
  }))

  const range = (to: number): string[] => {
    const from: number = Math.max(0, indexOf(anchor.current))
    return items.slice(Math.min(from, to), Math.max(from, to) + 1).map((i) => i.path)
  }
  const toggle = (path: string) => {
    anchor.current = path
    onSelect(isSelected.has(path) ? selected.filter((p) => p != path) : [...selected, path])
  }
  /** as in the explorers of the operating systems: Shift = range, Ctrl = add or remove */
  const select = (index: number, e: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }) => {
    const path: string = items[index].path
    const add: boolean = e.ctrlKey || e.metaKey
    if (e.shiftKey)
      onSelect(add ? Array.from(new Set([...selected, ...range(index)])) : range(index))
    else if (add) toggle(path)
    else {
      anchor.current = path
      onSelect([path])
    }
  }

  const perRow = (): number => {
    if (view == 'list') return 1
    const all: HTMLElement[] = elements()
    const next: number = all.findIndex((e) => e.offsetTop > all[0].offsetTop)
    return next > 0 ? next : Math.max(1, all.length)
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input')) return
    const index: number = indexOf(focused)
    const move = (to: number) => {
      const next: number = Math.max(0, Math.min(items.length - 1, to))
      if (items.length == 0) return
      focusIndex(next)
      // Ctrl only moves the focus, Space selects
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey) select(next, { ...modifiers(e), ctrlKey: false })
    }
    const page = (): number => {
      const height: number = elements()[0]?.offsetHeight || 40
      const visible: number = root.current?.clientHeight || 400
      return Math.max(1, Math.floor(visible / height) - 1) * perRow()
    }
    let handled = true
    if (e.altKey) return
    else if (e.key == 'ArrowDown') move(index + (index < 0 ? 1 : perRow()))
    else if (e.key == 'ArrowUp') move(index - perRow())
    else if (e.key == 'ArrowRight' && view == 'tiles') move(index + 1)
    else if (e.key == 'ArrowLeft' && view == 'tiles') move(index - 1)
    else if (e.key == 'Home') move(0)
    else if (e.key == 'End') move(items.length - 1)
    else if (e.key == 'PageDown') move(index + page())
    else if (e.key == 'PageUp') move(index - page())
    else if (e.key == 'Enter' && index >= 0) onOpen(items[index])
    else if (e.key == ' ' && index >= 0) toggle(items[index].path)
    else if (e.key == 'ContextMenu' || (e.key == 'F10' && e.shiftKey)) {
      const box = (elements()[index] ?? root.current!).getBoundingClientRect()
      onMenu(items[index] ?? null, box.left + 24, box.top + Math.min(24, box.height))
    } else if (e.key.length == 1 && !e.ctrlKey && !e.metaKey) {
      const now: number = Date.now()
      typed.current.text = (now - typed.current.time < 700 ? typed.current.text : '') + e.key
      typed.current.time = now
      const text: string = typed.current.text.toLowerCase()
      // a longer text may still match the current item
      const start: number = index + (text.length > 1 ? 0 : 1)
      const order: number[] = items.map((_, i) => (start + i + items.length) % items.length)
      const hit: number | undefined = order.find((i) =>
        items[i].name.toLowerCase().startsWith(text),
      )
      if (hit !== undefined) move(hit)
    } else handled = false
    if (handled) e.preventDefault()
  }
  const modifiers = (e: React.KeyboardEvent) => ({
    shiftKey: e.shiftKey,
    ctrlKey: e.ctrlKey,
    metaKey: false,
  })

  /** a frame that starts in the empty area selects what it touches */
  const onPointerDown = (e: React.PointerEvent) => {
    const area: HTMLDivElement = root.current!
    if (e.button != 0 || e.pointerType == 'touch') return
    if ((e.target as HTMLElement).closest('[data-explorer-item], button, input, th')) return
    const box = area.getBoundingClientRect()
    // the scrollbars belong to the element as well
    if (e.clientX > box.left + area.clientWidth || e.clientY > box.top + area.clientHeight) return
    const add: boolean = e.ctrlKey || e.metaKey || e.shiftKey
    const before: string[] = add ? selected : []
    const at = (p: { clientX: number; clientY: number }) => {
      const b = area.getBoundingClientRect()
      return { x: p.clientX - b.left + area.scrollLeft, y: p.clientY - b.top + area.scrollTop }
    }
    const from = at(e)
    if (!add) onSelect([])
    const onMove = (m: PointerEvent) => {
      const to = at(m)
      const left: number = Math.min(from.x, to.x)
      const top: number = Math.min(from.y, to.y)
      const right: number = Math.max(from.x, to.x)
      const bottom: number = Math.max(from.y, to.y)
      if (right - left + bottom - top < 6) return
      m.preventDefault()
      setFrame({ left, top, width: right - left, height: bottom - top })
      const b = area.getBoundingClientRect()
      const hits: string[] = elements()
        .filter((element) => {
          const r = element.getBoundingClientRect()
          const x: number = r.left - b.left + area.scrollLeft
          const y: number = r.top - b.top + area.scrollTop
          return x < right && x + r.width > left && y < bottom && y + r.height > top
        })
        .map((element) => element.dataset.path!)
      onSelect(Array.from(new Set([...before, ...hits])))
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      setFrame(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const tabStop: string | undefined = items[Math.max(0, indexOf(focused))]?.path
  const itemProps = (item: AfsItem, index: number) => ({
    'data-explorer-item': true,
    'data-path': item.path,
    'data-folder-path': item.kind == 'folder' ? item.path : undefined,
    tabIndex: item.path == tabStop ? 0 : -1,
    'aria-selected': isSelected.has(item.path),
    draggable: !!props.onDragStart,
    onFocus: () => setFocused(item.path),
    onClick: (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('input, label')) return
      // a finger has no double click; the checkboxes select
      if ((e.nativeEvent as PointerEvent).pointerType == 'touch') return onOpen(item)
      select(index, e)
    },
    onDoubleClick: (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('input, label')) return
      onOpen(item)
    },
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setFocused(item.path)
      onMenu(item, e.clientX, e.clientY)
    },
    onDragStart: (e: React.DragEvent) => props.onDragStart?.(e, item),
    onDragEnd: props.onDragEnd,
  })
  const box = (item: AfsItem) => (
    <Checkbox
      tabIndex={-1}
      aria-label={`Select ${item.name}`}
      checked={isSelected.has(item.path)}
      onChange={() => toggle(item.path)}
    />
  )
  const icon = (item: AfsItem, size?: number) => (
    <Icon
      name={item.kind == 'folder' ? 'folder' : fileIconOf(item.name, item.document.contentType)}
      size={size}
      className={cx('shrink-0', item.kind == 'folder' ? 'text-primary-text' : 'text-fg-muted')}
    />
  )
  const dateOf = (item: AfsItem, type: 'date' | 'datetime'): string =>
    item.kind == 'file' && item.document.modified
      ? formatCellValue(item.document.modified, type, { locale })
      : ''
  const sizeOf = (item: AfsItem): string =>
    item.kind == 'file' ? formatFileSize(item.document.size, locale) : ''

  const header = (key: string, text: React.ReactNode, className?: string) => (
    <th
      key={key}
      role='columnheader'
      aria-sort={sort.key != key ? 'none' : sort.descending ? 'descending' : 'ascending'}
      className={cx(
        'sticky top-0 z-[2] h-control border-b border-border bg-surface-sunken p-0 text-xs font-semibold text-fg-muted',
        className,
      )}
    >
      <button
        type='button'
        onClick={() => props.onSort(key)}
        className='flex h-full w-full items-center gap-1 px-3 hover:text-fg focus-visible:ushell-focus [.text-right>&]:flex-row-reverse'
      >
        <span className='truncate'>{text}</span>
        {sort.key == key && (
          <Icon
            name={sort.descending ? 'arrow-down' : 'arrow-up'}
            size='small'
            className='text-primary-text'
          />
        )}
      </button>
    </th>
  )
  const cell = 'border-b border-border px-3 py-1 truncate'
  const columns: DataTableColumn<AfsDocument>[] = props.columns ?? []
  const allSelected: boolean = items.length > 0 && items.every((i) => isSelected.has(i.path))

  return (
    <div
      ref={root}
      data-explorer-list
      // the empty area takes the keys of a folder without items
      tabIndex={items.length == 0 ? 0 : -1}
      aria-label={items.length == 0 ? label : undefined}
      role={items.length == 0 ? 'group' : undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onContextMenu={(e) => {
        e.preventDefault()
        onMenu(null, e.clientX, e.clientY)
      }}
      onScroll={(e) => {
        const s = e.currentTarget
        if (limit < items.length && s.scrollTop + s.clientHeight > s.scrollHeight - 400)
          setLimit(limit + pageSize)
      }}
      className={cx(
        'relative min-h-0 flex-1 overflow-auto outline-none focus-visible:ushell-focus',
        frame && 'select-none',
      )}
    >
      {props.busy && (
        <div
          className='pointer-events-none absolute inset-x-0 top-0 z-[4] h-0.5 overflow-hidden'
          aria-hidden='true'
        >
          <div className='h-full w-1/3 animate-progress-indeterminate bg-primary'></div>
        </div>
      )}
      {items.length == 0 ? (
        <div className='p-3'>{props.empty}</div>
      ) : view == 'list' ? (
        <table
          role='grid'
          aria-label={label}
          aria-multiselectable
          aria-rowcount={items.length + 1}
          className='w-full min-w-[30rem] table-fixed border-separate border-spacing-0 text-control'
        >
          <colgroup>
            <col style={{ width: 36 }} />
            <col />
            {props.folderLabel && <col style={{ width: '30%' }} />}
            {columns.map((c) => (
              <col key={c.key} style={{ width: c.width ?? 120 }} />
            ))}
            <col style={{ width: 150 }} />
            <col style={{ width: 80 }} />
            <col style={{ width: 90 }} />
          </colgroup>
          <thead>
            <tr role='row'>
              <th
                role='columnheader'
                className='sticky top-0 z-[2] h-control border-b border-border bg-surface-sunken px-2 text-left'
              >
                <Checkbox
                  aria-label='Select all'
                  checked={allSelected}
                  indeterminate={!allSelected && selected.length > 0}
                  onChange={() => onSelect(allSelected ? [] : items.map((i) => i.path))}
                />
              </th>
              {header('name', 'Name')}
              {props.folderLabel && header('folder', 'Folder')}
              {columns.map((c) => header(c.key, c.header, c.align == 'end' ? 'text-right' : ''))}
              {header('modified', 'Modified')}
              {header('type', 'Type')}
              {header('size', 'Size', 'text-right')}
            </tr>
          </thead>
          <tbody>
            {shown.map((item, i) => (
              <tr
                key={item.path}
                role='row'
                aria-rowindex={i + 2}
                {...itemProps(item, i)}
                className={cx(
                  'h-control cursor-default outline-none select-none focus-visible:ushell-focus',
                  target == item.path
                    ? 'bg-primary-subtle outline-2 -outline-offset-2 outline-primary'
                    : isSelected.has(item.path)
                      ? 'bg-primary-subtle'
                      : 'hover:bg-hover',
                  cut.includes(item.path) && 'opacity-50',
                )}
              >
                <td role='gridcell' className='border-b border-border px-2'>
                  {box(item)}
                </td>
                <td role='gridcell' className={cell} title={item.name}>
                  <span className='flex min-w-0 items-center gap-2'>
                    {icon(item)}
                    <span className='truncate text-fg'>{item.name}</span>
                  </span>
                </td>
                {props.folderLabel && (
                  <td role='gridcell' className={cx(cell, 'text-fg-muted')}>
                    {props.folderLabel(parentOf(item.path))}
                  </td>
                )}
                {columns.map((c) => {
                  const d: AfsDocument | null = item.kind == 'file' ? item.document : null
                  const value: unknown = d && getColumnValue(c, d)
                  const formatted: string = d ? formatCellValue(value, c.type, { locale }) : ''
                  return (
                    <td
                      key={c.key}
                      role='gridcell'
                      className={cx(cell, c.align == 'end' && 'text-right', c.className)}
                    >
                      {d && c.render
                        ? c.render(value, d, { rowId: d.id, rowIndex: i, formatted, depth: 0 })
                        : formatted}
                    </td>
                  )
                })}
                <td role='gridcell' className={cx(cell, 'text-fg-muted')}>
                  {dateOf(item, 'datetime')}
                </td>
                <td role='gridcell' className={cx(cell, 'text-fg-muted')}>
                  {typeText(item)}
                </td>
                <td role='gridcell' className={cx(cell, 'text-right text-fg-muted tabular-nums')}>
                  {sizeOf(item)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <ul
          role='listbox'
          aria-label={label}
          aria-multiselectable
          className='m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3 p-3'
        >
          {shown.map((item, i) => (
            <li
              key={item.path}
              role='option'
              aria-label={item.name}
              {...itemProps(item, i)}
              className={cx(
                'group relative flex min-w-0 cursor-default flex-col overflow-hidden rounded-panel border bg-surface outline-none select-none focus-visible:ushell-focus',
                target == item.path || isSelected.has(item.path)
                  ? 'border-primary bg-primary-subtle'
                  : 'border-border hover:bg-hover',
                cut.includes(item.path) && 'opacity-50',
              )}
            >
              <span
                className={cx(
                  'absolute top-1.5 left-1.5 z-[1] rounded-control bg-surface',
                  selected.length == 0 &&
                    'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100',
                )}
              >
                {box(item)}
              </span>
              <span className='flex h-24 items-center justify-center overflow-hidden bg-surface-sunken'>
                {item.kind == 'folder' ? (
                  icon(item, 40)
                ) : (
                  <Thumbnail document={item.document} load={props.loadThumbnail} />
                )}
              </span>
              <span className='flex min-w-0 flex-col px-2 py-1'>
                <span className='truncate text-sm text-fg' title={item.name}>
                  {item.name}
                </span>
                <span className='truncate text-xs text-fg-muted'>
                  {(props.folderLabel
                    ? [props.folderLabel(parentOf(item.path))]
                    : [item.kind == 'folder' ? 'Folder' : sizeOf(item), dateOf(item, 'date')]
                  )
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {frame && (
        <div
          aria-hidden='true'
          className='pointer-events-none absolute z-[5] border border-primary bg-primary/15'
          style={frame}
        />
      )}
    </div>
  )
})
ExplorerList.displayName = 'ExplorerList'

export default ExplorerList
