import type React from 'react'

/** Rules of the board without user interface: order of the cards, limits, positions. */

export interface KanbanColumn {
  /** value of the column field */
  value: unknown
  /** heading; default: the value */
  title?: React.ReactNode
  /** short explanation below the heading */
  description?: React.ReactNode
  /** color of the line above the heading (CSS color, e.g. 'var(--us-success)') */
  color?: string
  /** most cards; more are marked (or refused, see `limitMode`) */
  limit?: number
}

export interface KanbanMove<T = any> {
  /** the card as it was before */
  card: T
  /** column values */
  from: unknown
  to: unknown
  /** position in the target column (without the card itself) */
  index: number
  /**
   * copies of all cards to save: the moved card (last) with the new column and priority, and the cards
   * whose priority had to shift
   */
  changedCards: T[]
}

const isEmpty = (v: unknown): boolean => v === null || v === undefined || v === ''

/** 1 and '1' are the same column, null and '' too */
export const sameColumn = (a: unknown, b: unknown): boolean =>
  a === b || (isEmpty(a) && isEmpty(b)) || (!isEmpty(a) && !isEmpty(b) && String(a) == String(b))

const priorityOf = (card: any, field: string): number => {
  const v = card[field]
  return isEmpty(v) || !Number.isFinite(Number(v)) ? Infinity : Number(v)
}

/** the cards of a column, by priority (cards without priority last, otherwise the given order) */
export function cardsOfColumn<T>(
  cards: T[],
  columnField: string,
  value: unknown,
  priorityField?: string,
): T[] {
  const own: T[] = cards.filter((c) => sameColumn((c as any)[columnField], value))
  if (!priorityField) return own
  return own
    .map((card, i) => ({ card, i, p: priorityOf(card, priorityField) }))
    .sort((a, b) => (a.p == b.p ? a.i - b.i : a.p < b.p ? -1 : 1))
    .map((x) => x.card)
}

/**
 * Puts a card at a position of a column. As few cards as possible change: following cards only shift
 * until there is a gap. Returns copies, the moved card last.
 */
export function placeCard<T>(
  /** the target column in order, without the card */
  column: T[],
  card: T,
  index: number,
  columnField: string,
  columnValue: unknown,
  priorityField?: string,
): T[] {
  const moved: any = { ...card, [columnField]: columnValue }
  if (!priorityField) return [moved]
  const changed: any[] = []
  // cards before the position: only cards without (or with the same) priority get one
  let last: number = -Infinity
  column.slice(0, index).forEach((c) => {
    const p: number = priorityOf(c, priorityField)
    if (Number.isFinite(p) && p > last) {
      last = p
      return
    }
    last = Number.isFinite(last) ? last + 1 : 1
    changed.push({ ...c, [priorityField]: last })
  })
  const next: number = index < column.length ? priorityOf(column[index], priorityField) : Infinity
  const own: number = priorityOf(card, priorityField)
  // the first card takes the priority of the next one; in an empty column it keeps its own
  if (Number.isFinite(last)) last += 1
  else last = Number.isFinite(next) ? next : Number.isFinite(own) && column.length == 0 ? own : 1
  moved[priorityField] = last
  // the following cards shift until there is a gap; cards without priority stay behind
  for (const c of column.slice(index)) {
    const p: number = priorityOf(c, priorityField)
    if (p > last) break
    last += 1
    changed.push({ ...c, [priorityField]: last })
  }
  return [...changed, moved]
}
