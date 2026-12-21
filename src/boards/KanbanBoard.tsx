import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import MenuButton from '../controls/MenuButton'
import { Skeleton } from '../controls/LayoutBits'
import { cx } from '../controls/controlStyles'
import { cardsOfColumn, KanbanColumn, KanbanMove, placeCard, sameColumn } from './kanbanModel'

export interface KanbanBoardProps<T = any> {
  cards: T[]
  /** field of the cards that decides the column */
  columnField: string
  /** the columns, in order; cards with another value are not shown */
  columns?: KanbanColumn[]
  /** short form of `columns`: only the values */
  columnValues?: any[]
  /** heading of the standard card and name of the card for screen readers */
  titleField?: string
  /** number field with the order inside a column; without it cards only change the column */
  priorityField?: string
  /** unique id of a card (default: field `id`) */
  getCardId?: (card: T) => string | number
  /** content of a card; default: the title (and the priority) */
  renderCard?: (card: T) => React.ReactNode
  /** name of a card for screen readers when there is no `titleField` */
  cardLabel?: (card: T) => string
  /** a card was moved: save `move.changedCards` and pass the new cards */
  onMove?: (move: KanbanMove<T>) => void
  /** false: the card cannot be moved (to this column) */
  canMove?: (card: T, toColumnValue: any) => boolean
  /** click or Enter on a card */
  onCardClick?: (card: T) => void
  /** 'warn' (default): more cards than the limit are marked; 'block': they are refused */
  limitMode?: 'warn' | 'block'
  readOnly?: boolean
  /** "Move to ..." menu on each card, for touch screens (default true) */
  moveMenu?: boolean
  /** first load without cards: placeholders */
  loading?: boolean
  /** text of an empty column (default 'No cards') */
  emptyText?: React.ReactNode
  /** background of the columns by value; prefer `columns[].color` */
  columnColors?: { [columnValue: string]: string }
  /** each changed card of a move, the moved card last; prefer `onMove` */
  updateCard?: (card: T) => void
  /** all changed cards of a move at once; prefer `onMove` */
  updateCards?: (cards: T[]) => void
  'aria-label'?: string
  className?: string
}

/** the position a dragged card would get */
interface Target {
  column: number
  index: number
}

const DotsIcon = () => (
  <svg viewBox='0 0 16 16' className='h-4 w-4' fill='currentColor' aria-hidden='true'>
    <circle cx='3.5' cy='8' r='1.25' />
    <circle cx='8' cy='8' r='1.25' />
    <circle cx='12.5' cy='8' r='1.25' />
  </svg>
)

/**
 * Cards in columns, moved by drag and drop, keyboard or menu. The board never changes the cards: it reports
 * the move and shows the cards it gets. For a data source use DataSourceKanban.
 *
 * Keyboard: arrows go from card to card, Space picks a card up, arrows move it, Space drops, Escape cancels.
 *
 * @example
 * <KanbanBoard cards={tasks} columnField='status' titleField='title' priorityField='priority'
 *   columns={[{ value: 'todo', title: 'To do' }, { value: 'doing', title: 'Doing', limit: 3 }]}
 *   onMove={(m) => save(m.changedCards)} />
 */
function KanbanBoard<T = any>({
  cards,
  columnField,
  columns: columnsProp,
  columnValues,
  titleField,
  priorityField,
  getCardId = (c: any) => c.id,
  renderCard,
  cardLabel,
  onMove,
  canMove,
  onCardClick,
  limitMode = 'warn',
  readOnly = false,
  moveMenu = true,
  loading = false,
  emptyText = 'No cards',
  columnColors,
  updateCard,
  updateCards,
  'aria-label': ariaLabel = 'Board',
  className,
}: KanbanBoardProps<T>) {
  const baseId: string = useId()
  const board = useRef<HTMLDivElement>(null)
  // drag and drop with the mouse
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<Target | null>(null)
  // a card picked up with the keyboard; it is shown at its target position
  const [grabbed, setGrabbed] = useState<(Target & { id: string }) | null>(null)
  const [tabStop, setTabStop] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  // a moved card is rendered in another column: the focus follows it
  const followId = useRef<string | null>(null)

  const columns: KanbanColumn[] = useMemo(
    () => columnsProp ?? (columnValues ?? []).map((value) => ({ value })),
    [columnsProp, columnValues],
  )
  const idOf = (card: T): string => String(getCardId(card))
  const lists: T[][] = columns.map((c) => cardsOfColumn(cards, columnField, c.value, priorityField))
  const columnOf = (id: string): number => lists.findIndex((l) => l.some((c) => idOf(c) == id))
  const cardOf = (id: string): T | undefined => cards.find((c) => idOf(c) == id)
  const nameOf = (card: T): string =>
    cardLabel?.(card) ?? String((titleField && (card as any)[titleField]) ?? idOf(card))
  const titleOf = (i: number): React.ReactNode => {
    const { title, value } = columns[i]
    return (
      title ?? (value === null || value === undefined || value === '' ? '(empty)' : String(value))
    )
  }
  const textOf = (i: number): string => {
    const t: React.ReactNode = titleOf(i)
    return typeof t == 'string' || typeof t == 'number' ? String(t) : String(columns[i].value)
  }

  const isFull = (i: number): boolean =>
    limitMode == 'block' && columns[i].limit !== undefined && lists[i].length >= columns[i].limit!
  /** the card may be dropped there; its own column only when the cards have an order */
  const accepts = (card: T | undefined, i: number): boolean => {
    if (!card || readOnly || !columns[i]) return false
    if (sameColumn((card as any)[columnField], columns[i].value))
      return !!priorityField && (canMove?.(card, columns[i].value) ?? true)
    return !isFull(i) && (canMove?.(card, columns[i].value) ?? true)
  }
  const isMovable = (card: T): boolean => !readOnly && columns.some((_, i) => accepts(card, i))

  // what is shown: a picked up card at its target position
  const grabbedCard: T | undefined = grabbed ? cardOf(grabbed.id) : undefined
  const shown: T[][] =
    grabbed && grabbedCard
      ? lists.map((l, i) => {
          const rest: T[] = l.filter((c) => idOf(c) != grabbed.id)
          return i == grabbed.column
            ? [...rest.slice(0, grabbed.index), grabbedCard, ...rest.slice(grabbed.index)]
            : rest
        })
      : lists

  const elementOf = (id: string): HTMLElement | null =>
    Array.from(board.current?.querySelectorAll<HTMLElement>('[data-kanban-card]') ?? []).find(
      (e) => e.dataset.kanbanCard == id,
    ) ?? null
  useLayoutEffect(() => {
    const active: Element | null = document.activeElement
    if (followId.current && (!active || active == document.body))
      elementOf(followId.current)?.focus()
  })
  useEffect(() => {
    const stop = () => (followId.current = null)
    document.addEventListener('pointerdown', stop, true)
    return () => document.removeEventListener('pointerdown', stop, true)
  }, [])

  function move(card: T, to: number, index?: number): void {
    const from: number = columnOf(idOf(card))
    if (!accepts(card, to)) return
    const rest: T[] = lists[to].filter((c) => c !== card)
    const at: number = Math.min(index ?? rest.length, rest.length)
    if (from == to && lists[to].indexOf(card) == at) return
    const changedCards: T[] = placeCard(
      rest,
      card,
      at,
      columnField,
      columns[to].value,
      priorityField,
    )
    setMessage(`${nameOf(card)} moved to ${textOf(to)}, position ${at + 1}.`)
    onMove?.({
      card,
      from: (card as any)[columnField],
      to: columns[to].value,
      index: at,
      changedCards,
    })
    if (updateCards) updateCards(changedCards)
    else if (updateCard) changedCards.forEach((c) => updateCard(c))
  }

  function onKeyDown(e: React.KeyboardEvent, card: T, column: number, index: number): void {
    // keys of buttons and links inside the card belong to them
    if (e.target != e.currentTarget) return
    const id: string = idOf(card)
    const dx: number = e.key == 'ArrowLeft' ? -1 : e.key == 'ArrowRight' ? 1 : 0
    const dy: number = e.key == 'ArrowUp' ? -1 : e.key == 'ArrowDown' ? 1 : 0
    if (grabbed) {
      if (dx || dy || e.key == ' ' || e.key == 'Enter' || e.key == 'Escape' || e.key == 'Tab')
        e.preventDefault()
      followId.current = id
      if (e.key == 'Escape' || e.key == 'Tab') {
        setGrabbed(null)
        setMessage(`${nameOf(card)} is back at its place.`)
      } else if (e.key == ' ' || e.key == 'Enter') {
        setGrabbed(null)
        setMessage(`${nameOf(card)} dropped in ${textOf(grabbed.column)}.`)
        move(card, grabbed.column, priorityField ? grabbed.index : undefined)
      } else if (dx) {
        // over columns that do not take the card
        let to: number = grabbed.column + dx
        const home: number = columnOf(id)
        while (columns[to] && to != home && !accepts(card, to)) to += dx
        if (!columns[to]) return
        const length: number = lists[to].filter((c) => c !== card).length
        const at: number = priorityField ? Math.min(grabbed.index, length) : length
        setGrabbed({ id, column: to, index: to == home ? lists[to].indexOf(card) : at })
        setMessage(`${textOf(to)}, position ${at + 1} of ${length + 1}.`)
      } else if (dy && priorityField) {
        const length: number = shown[grabbed.column].length
        const at: number = Math.max(0, Math.min(length - 1, grabbed.index + dy))
        setGrabbed({ ...grabbed, index: at })
        setMessage(`Position ${at + 1} of ${length}.`)
      }
      return
    }
    if (e.key == ' ') {
      e.preventDefault()
      if (!isMovable(card)) return
      followId.current = id
      setGrabbed({ id, column, index })
      setMessage(`${nameOf(card)} picked up. Arrow keys move it, Space drops it, Escape cancels.`)
    } else if (e.key == 'Enter' && onCardClick) {
      e.preventDefault()
      onCardClick(card)
    } else if (dx || dy) {
      e.preventDefault()
      let to: number = column + dx
      while (dx && lists[to] && lists[to].length == 0) to += dx
      const list: T[] | undefined = lists[to]
      const next: T | undefined = list?.[Math.min(index + dy, list.length - 1)]
      if (next) elementOf(idOf(next))?.focus()
    }
  }

  // ---------------------------------------------------------------- mouse
  const dragged: T | undefined = draggedId === null ? undefined : cardOf(draggedId)
  function endDrag(): void {
    setDraggedId(null)
    setDropTarget(null)
  }
  function dragOver(e: React.DragEvent, column: number): void {
    if (!accepts(dragged, column)) {
      if (dropTarget) setDropTarget(null)
      return
    }
    e.preventDefault()
    // position by the middle of the cards, the dragged one does not count
    const others: HTMLElement[] = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>('[data-kanban-card]'),
    ).filter((el) => el.dataset.kanbanCard != draggedId)
    const before: number = others.findIndex((el) => {
      const r: DOMRect = el.getBoundingClientRect()
      return e.clientY < r.top + r.height / 2
    })
    const index: number = before < 0 ? others.length : before
    if (dropTarget?.column != column || dropTarget.index != index) setDropTarget({ column, index })
  }

  const firstLoad: boolean = loading && cards.length == 0
  const allIds: string[] = lists.flat().map(idOf)
  const tabStopId: string | undefined = tabStop && allIds.includes(tabStop) ? tabStop : allIds[0]
  const line = <li aria-hidden='true' className='-my-1 h-0.5 shrink-0 rounded-full bg-primary' />

  return (
    <div
      ref={board}
      role='group'
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
      className={cx('UShell_KanbanBoard flex h-full min-h-0 gap-3 overflow-x-auto', className)}
    >
      <span id={baseId + '-help'} hidden>
        {readOnly
          ? 'Arrow keys go to other cards.'
          : 'Space picks the card up, arrow keys move it.'}
      </span>
      <span role='status' className='sr-only'>
        {message}
      </span>
      {columns.map((column, i) => {
        const count: number = shown[i].length
        const over: boolean = column.limit !== undefined && count > column.limit
        const isTarget: boolean = dropTarget?.column == i
        // the position without the dragged card
        let position = -1
        return (
          <section
            key={String(column.value)}
            aria-labelledby={`${baseId}-c${i}`}
            onDragEnter={(e) => dragOver(e, i)}
            onDragOver={(e) => dragOver(e, i)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropTarget(null)
            }}
            onDrop={(e) => {
              e.preventDefault()
              if (dragged && dropTarget) move(dragged, i, dropTarget.index)
              endDrag()
            }}
            style={{ backgroundColor: columnColors?.[String(column.value)] }}
            className={cx(
              'UShell_kanban-column flex min-w-56 max-w-md flex-1 flex-col rounded-panel bg-surface-sunken',
              isTarget && 'ring-2 ring-inset ring-primary',
              dragged && !accepts(dragged, i) && columnOf(draggedId!) != i && 'opacity-50',
            )}
          >
            <header
              className='flex shrink-0 flex-col gap-0.5 rounded-t-panel border-t-4 border-transparent px-3 pb-2 pt-2'
              style={column.color ? { borderTopColor: column.color } : undefined}
            >
              <div className='flex items-center justify-between gap-2'>
                <h3 id={`${baseId}-c${i}`} className='m-0 truncate text-sm font-semibold text-fg'>
                  {titleOf(i)}
                </h3>
                {!firstLoad && (
                  <span
                    title={
                      column.limit === undefined
                        ? undefined
                        : over
                          ? `More than the limit of ${column.limit}`
                          : `Limit ${column.limit}`
                    }
                    className={cx(
                      'shrink-0 rounded-full px-2 text-xs font-medium',
                      over ? 'bg-warning-subtle text-warning' : 'text-fg-muted',
                    )}
                  >
                    {over && '⚠ '}
                    {count}
                    {column.limit !== undefined && ` / ${column.limit}`}
                    <span className='sr-only'>{over ? ' cards, over the limit' : ' cards'}</span>
                  </span>
                )}
              </div>
              {column.description && (
                <span className='text-xs text-fg-muted'>{column.description}</span>
              )}
            </header>
            <ul className='m-0 flex min-h-16 flex-1 list-none flex-col gap-2 overflow-y-auto p-2 pt-0.5'>
              {firstLoad ? (
                // on a card: the placeholder has the color of the column
                <li className='rounded-control border border-border bg-surface p-2.5'>
                  <Skeleton lines={2} />
                </li>
              ) : (
                count == 0 &&
                !isTarget && (
                  <li className='py-4 text-center text-xs text-fg-subtle'>{emptyText}</li>
                )
              )}
              {shown[i].map((card, index) => {
                const id: string = idOf(card)
                const movable: boolean = isMovable(card)
                if (id != draggedId) position++
                const isGrabbed: boolean = grabbed?.id == id
                const menu =
                  moveMenu && movable
                    ? columns
                        .map((_, c) => ({ c, label: textOf(c) }))
                        .filter(({ c }) => c != i && accepts(card, c))
                    : []
                return (
                  <React.Fragment key={id}>
                    {priorityField &&
                      isTarget &&
                      id != draggedId &&
                      dropTarget!.index == position &&
                      line}
                    <li className='shrink-0'>
                      <div
                        data-kanban-card={id}
                        role='group'
                        aria-roledescription='card'
                        aria-label={nameOf(card)}
                        aria-describedby={baseId + '-help'}
                        tabIndex={id == tabStopId ? 0 : -1}
                        draggable={movable}
                        onFocus={() => setTabStop(id)}
                        onBlur={(e) => {
                          // the user leaves with the mouse; a card rendered elsewhere is followed
                          if (isGrabbed && e.relatedTarget) setGrabbed(null)
                        }}
                        onKeyDown={(e) => onKeyDown(e, card, i, index)}
                        onClick={onCardClick ? () => onCardClick(card) : undefined}
                        onDragStart={(e) => {
                          e.dataTransfer?.setData('text/plain', nameOf(card))
                          if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
                          setGrabbed(null)
                          setDraggedId(id)
                        }}
                        onDragEnd={endDrag}
                        className={cx(
                          'group flex items-start gap-1 rounded-control border border-border bg-surface p-2.5 text-sm text-fg outline-none focus-visible:ushell-focus',
                          (movable || onCardClick) && 'hover:border-border-strong',
                          movable ? 'cursor-grab' : onCardClick && 'cursor-pointer',
                          id == draggedId && 'opacity-40',
                          isGrabbed && 'shadow-overlay ring-2 ring-primary',
                        )}
                      >
                        <div className='min-w-0 flex-1'>
                          {renderCard ? (
                            renderCard(card)
                          ) : (
                            <>
                              <div className='break-words'>{nameOf(card)}</div>
                              {priorityField && (
                                <div className='text-xs text-fg-muted'>
                                  {(card as any)[priorityField]}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                        {menu.length > 0 && (
                          <div
                            className='-my-1 -mr-1 shrink-0'
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MenuButton
                              aria-label={`Move ${nameOf(card)}`}
                              label={<DotsIcon />}
                              hideChevron
                              size='small'
                              variant='subtle'
                              tabIndex={-1}
                              placement='bottom-end'
                              items={menu.map(({ c, label }) => ({
                                label: `Move to ${label}`,
                                onClick: () => {
                                  followId.current = id
                                  move(card, c)
                                },
                              }))}
                            />
                          </div>
                        )}
                      </div>
                    </li>
                  </React.Fragment>
                )
              })}
              {priorityField && isTarget && dropTarget!.index > position && line}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

export default KanbanBoard
