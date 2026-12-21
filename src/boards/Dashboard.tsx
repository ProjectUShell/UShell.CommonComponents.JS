import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { loadJson, safeRemoveItem, saveJson } from '../_Utilities/SafeStorage'
import Button from '../controls/Button'
import Card from '../controls/Card'
import { EmptyState } from '../controls/LayoutBits'
import MenuButton, { MenuItem } from '../controls/MenuButton'
import { cx } from '../controls/controlStyles'
import {
  clampSize,
  DASHBOARD_COLUMNS,
  DashboardCardSize,
  DashboardLayout,
  DashboardLayoutItem,
  gridColumnsFor,
  moveItem,
  resolveLayout,
  spanFor,
} from './dashboardModel'

export interface DashboardCard extends DashboardCardSize {
  /** unique and stable: the stored layout refers to it */
  id: string
  /** heading; also the name of the card in the menus */
  title: string
  description?: React.ReactNode
  icon?: React.ReactNode
  /** content right of the title (not while customizing) */
  actions?: React.ReactNode
  /** the content; charts fill the card with `height='100%'` */
  content?: React.ReactNode
  /** instead of `content`: only called for visible cards */
  render?: () => React.ReactNode
  /** false: no frame and heading, for content that has its own, e.g. a StatTile */
  frame?: boolean
  /** columns of 12 (default 4) */
  width?: number
  /** rows (default 3) */
  height?: number
  /** default 2 */
  minWidth?: number
  /** default 1 */
  minHeight?: number
  /** the user has to add the card first */
  defaultHidden?: boolean
  /** false: the user cannot remove the card */
  hideable?: boolean
}

export interface DashboardProps {
  cards: DashboardCard[]
  title?: React.ReactNode
  description?: React.ReactNode
  /** content right of the title (filters, a refresh button) */
  actions?: React.ReactNode
  /** stores the layout of the user in this browser under this name */
  storageKey?: string
  /** layout from outside, e.g. from the user settings of the backend; null: the one of the program */
  layout?: DashboardLayout | null
  /** the user changed the layout; null: "Reset" */
  onLayoutChange?: (layout: DashboardLayout | null) => void
  /** the user may arrange the cards (default: when the layout can be stored) */
  customizable?: boolean
  /** controlled "Customize" mode */
  editing?: boolean
  onEditingChange?: (editing: boolean) => void
  /** height of a row in px (default 80) */
  rowHeight?: number
  /** space between the cards in px (default 16) */
  gap?: number
  className?: string
}

const storageName = (key: string): string => 'UShell_Dashboard_' + key

const MoveIcon = () => (
  <svg viewBox='0 0 16 16' className='h-4 w-4' fill='currentColor' aria-hidden='true'>
    {[4, 8, 12].map((y) => (
      <React.Fragment key={y}>
        <circle cx='6' cy={y} r='1.1' />
        <circle cx='10' cy={y} r='1.1' />
      </React.Fragment>
    ))}
  </svg>
)

/**
 * Grid of cards (figures, charts, lists) that users arrange themselves: "Customize" lets them move, resize,
 * remove and add cards. On narrow screens the cards use fewer columns.
 *
 * Keyboard while customizing: arrows move the card, Shift + arrows change its size, Delete removes it.
 *
 * @example
 * <Dashboard title='Sales' storageKey='sales' cards={[
 *   { id: 'open', title: 'Open orders', width: 3, height: 2, frame: false,
 *     content: <StatTile className='h-full' label='Open orders' value={42} /> },
 *   { id: 'month', title: 'Revenue', width: 9, height: 4,
 *     content: <DataSourceChart dataSource={orders} groupBy='month(OrderDate)' height='100%' /> },
 * ]} />
 */
const Dashboard: React.FC<DashboardProps> = ({
  cards,
  title,
  description,
  actions,
  storageKey,
  layout,
  onLayoutChange,
  customizable = !!storageKey || !!onLayoutChange,
  editing,
  onEditingChange,
  rowHeight = 80,
  gap = 16,
  className,
}) => {
  const load = (key?: string): DashboardLayout | null =>
    key ? loadJson<DashboardLayout | null>(storageName(key), null) : null
  const [own, setOwn] = useState(() => ({ key: storageKey, layout: load(storageKey) }))
  // another dashboard in the same place
  const ownLayout: DashboardLayout | null = own.key == storageKey ? own.layout : load(storageKey)
  const [innerEditing, setInnerEditing] = useState(false)
  const isEditing: boolean = customizable && (editing ?? innerEditing)
  const [message, setMessage] = useState('')
  // size while dragging the corner, stored when the mouse is released
  const [draft, setDraft] = useState<DashboardLayoutItem | null>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [drop, setDrop] = useState<{ id: string; after: boolean } | null>(null)
  const resizeStart = useRef<{ x: number; y: number; width: number; height: number } | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const followId = useRef<string | null>(null)

  const [gridWidth, setGridWidth] = useState(0)
  useLayoutEffect(() => {
    const el = grid.current
    if (!el) return
    setGridWidth(el.clientWidth)
    if (typeof ResizeObserver == 'undefined') return
    const observer = new ResizeObserver(() => setGridWidth(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const gridColumns: number = gridColumnsFor(gridWidth)

  const items: DashboardLayoutItem[] = useMemo(
    () => resolveLayout(cards, layout !== undefined ? layout : ownLayout),
    [cards, layout, ownLayout],
  )
  const cardOf = (id: string): DashboardCard | undefined => cards.find((c) => c.id == id)
  const visible: DashboardLayoutItem[] = items.filter((i) => !i.hidden && cardOf(i.id))
  const hidden: DashboardLayoutItem[] = items.filter((i) => i.hidden && cardOf(i.id))

  function change(next: DashboardLayoutItem[] | null, text: string): void {
    const value: DashboardLayout | null = next && { cards: next }
    setMessage(text)
    if (layout === undefined) {
      setOwn({ key: storageKey, layout: value })
      if (storageKey) {
        if (value) saveJson(storageName(storageKey), value)
        else safeRemoveItem(storageName(storageKey))
      }
    }
    onLayoutChange?.(value)
  }
  function setEditingMode(on: boolean): void {
    setInnerEditing(on)
    onEditingChange?.(on)
  }
  function resize(id: string, width: number, height: number): void {
    const card = cardOf(id)
    const item = items.find((i) => i.id == id)
    if (!card || !item) return
    const size = clampSize(card, width, height)
    if (size.width == item.width && size.height == item.height) return
    change(
      items.map((i) => (i.id == id ? { ...i, ...size } : i)),
      `${card.title}: ${size.width} of ${DASHBOARD_COLUMNS} columns, ${size.height} rows.`,
    )
  }
  /** one place forward or back among the visible cards */
  function step(id: string, delta: -1 | 1): void {
    const index: number = visible.findIndex((i) => i.id == id)
    const to: number = index + delta
    if (index < 0 || to < 0 || to >= visible.length) return
    const before: string | null = visible[delta < 0 ? to : to + 1]?.id ?? null
    change(
      moveItem(items, id, before),
      `${cardOf(id)?.title}: position ${to + 1} of ${visible.length}.`,
    )
  }
  function hide(id: string): void {
    change(
      items.map((i) => (i.id == id ? { ...i, hidden: true } : i)),
      `${cardOf(id)?.title} removed.`,
    )
  }
  function show(id: string): void {
    const item = items.find((i) => i.id == id)!
    followId.current = id
    change(
      [...items.filter((i) => i.id != id), { ...item, hidden: false }],
      `${cardOf(id)?.title} added.`,
    )
  }

  // a moved card keeps the focus, an added card gets it
  useEffect(() => {
    const id: string | null = followId.current
    if (!id) return
    const el = Array.from(
      grid.current?.querySelectorAll<HTMLElement>('[data-dashboard-card]') ?? [],
    ).find((e) => e.dataset.dashboardCard == id)
    if (!el) return
    followId.current = null
    el.focus()
    // the closing menu gives the focus back to its button
    requestAnimationFrame(() => el.isConnected && el.focus())
    el.scrollIntoView?.({ block: 'nearest' })
  }, [items])

  function onKeyDown(e: React.KeyboardEvent, item: DashboardLayoutItem): void {
    if (e.target != e.currentTarget) return
    const dx: number = e.key == 'ArrowLeft' ? -1 : e.key == 'ArrowRight' ? 1 : 0
    const dy: number = e.key == 'ArrowUp' ? -1 : e.key == 'ArrowDown' ? 1 : 0
    if (dx || dy) {
      e.preventDefault()
      followId.current = item.id
      if (e.shiftKey) resize(item.id, item.width + dx, item.height + dy)
      else step(item.id, dx + dy < 0 ? -1 : 1)
    } else if (e.key == 'Delete' && cardOf(item.id)?.hideable !== false) {
      e.preventDefault()
      hide(item.id)
    }
  }

  function dragOver(e: React.DragEvent, id: string): void {
    if (!draggedId) return
    e.preventDefault()
    const r: DOMRect = e.currentTarget.getBoundingClientRect()
    const after: boolean =
      gridColumns == 1 ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2
    if (drop?.id != id || drop.after != after) setDrop({ id: id, after })
  }

  // ---------------------------------------------------------------- resizing with the mouse
  function onResizeMove(e: React.PointerEvent, item: DashboardLayoutItem): void {
    const start = resizeStart.current
    if (!start) return
    // one of 12 columns, also in a narrower grid
    const unit: number = (gridWidth + gap) / DASHBOARD_COLUMNS
    const width: number =
      gridColumns == 1 || unit <= 0 ? start.width : start.width + (e.clientX - start.x) / unit
    const height: number = start.height + (e.clientY - start.y) / (rowHeight + gap)
    setDraft({ ...item, ...clampSize(cardOf(item.id)!, width, height) })
  }
  function onResizeEnd(): void {
    if (resizeStart.current && draft) resize(draft.id, draft.width, draft.height)
    resizeStart.current = null
    setDraft(null)
  }

  const menuOf = (item: DashboardLayoutItem, card: DashboardCard, index: number): MenuItem[] => {
    const min = clampSize(card, 0, 0)
    const max = clampSize(card, 99, 99)
    return [
      { label: 'Move forward', disabled: index == 0, onClick: () => step(item.id, -1) },
      {
        label: 'Move back',
        disabled: index == visible.length - 1,
        onClick: () => step(item.id, 1),
      },
      {
        label: 'Wider',
        separatorBefore: true,
        disabled: item.width >= max.width,
        onClick: () => resize(item.id, item.width + 1, item.height),
      },
      {
        label: 'Narrower',
        disabled: item.width <= min.width,
        onClick: () => resize(item.id, item.width - 1, item.height),
      },
      {
        label: 'Taller',
        disabled: item.height >= max.height,
        onClick: () => resize(item.id, item.width, item.height + 1),
      },
      {
        label: 'Shorter',
        disabled: item.height <= min.height,
        onClick: () => resize(item.id, item.width, item.height - 1),
      },
      ...(card.hideable === false
        ? []
        : [{ label: 'Remove', separatorBefore: true, onClick: () => hide(item.id) }]),
    ]
  }

  return (
    <div className={cx('UShell_Dashboard flex min-w-0 flex-col gap-4', className)}>
      {(title || description || actions || customizable) && (
        <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
          <div className='flex min-w-0 flex-col'>
            {title && <h2 className='m-0 text-lg font-semibold text-fg'>{title}</h2>}
            {description && <span className='text-sm text-fg-muted'>{description}</span>}
          </div>
          <div className='ml-auto flex flex-wrap items-center gap-2'>
            {!isEditing && actions}
            {isEditing && (
              <>
                {hidden.length > 0 && (
                  <MenuButton
                    label='Add card'
                    items={hidden.map((i) => ({
                      label: cardOf(i.id)!.title,
                      icon: cardOf(i.id)!.icon,
                      onClick: () => show(i.id),
                    }))}
                  />
                )}
                <Button variant='subtle' onClick={() => change(null, 'Layout reset.')}>
                  Reset
                </Button>
              </>
            )}
            {customizable && (
              <Button
                variant={isEditing ? 'primary' : 'secondary'}
                onClick={() => setEditingMode(!isEditing)}
              >
                {isEditing ? 'Done' : 'Customize'}
              </Button>
            )}
          </div>
        </div>
      )}
      <span role='status' className='sr-only'>
        {message}
      </span>
      <div
        ref={grid}
        className='grid min-w-0'
        style={{
          gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))`,
          gridAutoRows: rowHeight,
          gap,
        }}
      >
        {visible.map((stored, index) => {
          const item: DashboardLayoutItem = draft?.id == stored.id ? draft : stored
          const card: DashboardCard = cardOf(item.id)!
          const framed: boolean = isEditing || card.frame !== false
          return (
            <div
              key={item.id}
              data-dashboard-card={item.id}
              role={isEditing ? 'group' : undefined}
              aria-label={isEditing ? card.title : undefined}
              aria-roledescription={isEditing ? 'movable card' : undefined}
              tabIndex={isEditing ? 0 : undefined}
              onKeyDown={isEditing ? (e) => onKeyDown(e, item) : undefined}
              draggable={isEditing && !draft}
              onDragStart={(e) => {
                if (!isEditing) return
                e.dataTransfer?.setData('text/plain', card.title)
                if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
                setDraggedId(item.id)
              }}
              onDragEnd={() => {
                setDraggedId(null)
                setDrop(null)
              }}
              onDragEnter={(e) => dragOver(e, item.id)}
              onDragOver={(e) => dragOver(e, item.id)}
              onDrop={(e) => {
                e.preventDefault()
                if (!draggedId || !drop || draggedId == item.id) return
                const before: string | null = drop.after
                  ? (visible[index + 1]?.id ?? null)
                  : item.id
                if (before != draggedId)
                  change(moveItem(items, draggedId, before), `${cardOf(draggedId)?.title} moved.`)
              }}
              style={{
                gridColumn: `span ${spanFor(item.width, gridColumns)}`,
                gridRow: `span ${item.height}`,
              }}
              className={cx(
                'relative min-h-0 min-w-0 rounded-panel outline-none',
                isEditing && 'cursor-grab ring-1 ring-border-strong focus-visible:ushell-focus',
                draggedId == item.id && 'opacity-40',
              )}
            >
              {drop?.id == item.id && draggedId != item.id && (
                <span
                  aria-hidden='true'
                  className={cx(
                    'absolute z-10 rounded-full bg-primary',
                    gridColumns == 1 ? 'inset-x-0 h-1' : 'inset-y-0 w-1',
                    gridColumns == 1
                      ? drop.after
                        ? '-bottom-2.5'
                        : '-top-2.5'
                      : drop.after
                        ? '-right-2.5'
                        : '-left-2.5',
                  )}
                />
              )}
              <Card
                title={framed ? card.title : undefined}
                description={framed ? card.description : undefined}
                icon={isEditing ? <MoveIcon /> : framed ? card.icon : undefined}
                actions={
                  isEditing ? (
                    <MenuButton
                      aria-label={`Options of ${card.title}`}
                      label='…'
                      hideChevron
                      size='small'
                      variant='subtle'
                      placement='bottom-end'
                      items={menuOf(item, card, index)}
                    />
                  ) : framed ? (
                    card.actions
                  ) : undefined
                }
                padding={framed ? 'normal' : 'none'}
                className={cx('h-full', !framed && 'border-0! bg-transparent!')}
                bodyClassName='min-h-0 overflow-auto'
              >
                {/* always the same element: the content keeps its state; not usable while customizing */}
                <div
                  {...((isEditing ? { inert: '' } : {}) as any)}
                  className={cx('h-full', isEditing && 'select-none opacity-60')}
                >
                  {card.render ? card.render() : card.content}
                </div>
              </Card>
              {isEditing && (
                <span
                  aria-hidden='true'
                  title='Drag to resize'
                  draggable={false}
                  className='absolute bottom-0 right-0 z-10 h-5 w-5 cursor-nwse-resize touch-none'
                  onPointerDown={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    e.currentTarget.setPointerCapture?.(e.pointerId)
                    const { width, height } = item
                    resizeStart.current = { x: e.clientX, y: e.clientY, width, height }
                    setDraft(item)
                  }}
                  onPointerMove={(e) => onResizeMove(e, item)}
                  onPointerUp={onResizeEnd}
                  onPointerCancel={onResizeEnd}
                >
                  <svg
                    viewBox='0 0 16 16'
                    className='h-full w-full text-fg-muted'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='1.5'
                  >
                    <path d='M13 5v8H5M13 9.5V13H9.5' />
                  </svg>
                </span>
              )}
            </div>
          )
        })}
      </div>
      {visible.length == 0 && (
        <EmptyState
          title='No cards'
          description={customizable && !isEditing ? 'Add cards with "Customize".' : undefined}
        />
      )}
    </div>
  )
}

export default Dashboard
