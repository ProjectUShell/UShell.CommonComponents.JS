/** Layout of a dashboard: order, size and visibility of the cards. Plain JSON, ready to be stored. */

export interface DashboardLayoutItem {
  id: string
  /** columns of the grid (of 12) */
  width: number
  /** rows of the grid */
  height: number
  hidden?: boolean
}
export interface DashboardLayout {
  /** in display order */
  cards: DashboardLayoutItem[]
}

/** size of a card in the program */
export interface DashboardCardSize {
  id: string
  width?: number
  height?: number
  minWidth?: number
  minHeight?: number
  defaultHidden?: boolean
}

export const DASHBOARD_COLUMNS = 12
export const DASHBOARD_MAX_ROWS = 12

const clamp = (v: unknown, min: number, max: number, fallback: number): number => {
  const n: number = Math.round(Number(v))
  return Math.max(min, Math.min(max, Number.isFinite(n) ? n : fallback))
}

export function clampSize(
  card: DashboardCardSize,
  width: unknown,
  height: unknown,
): { width: number; height: number } {
  return {
    width: clamp(width, card.minWidth ?? 2, DASHBOARD_COLUMNS, card.width ?? 4),
    height: clamp(height, card.minHeight ?? 1, DASHBOARD_MAX_ROWS, card.height ?? 3),
  }
}

/**
 * The layout for the cards of the program: the stored order and sizes, new cards at the end. Entries of
 * unknown cards stay in the layout (e.g. a card the user has no permission for at the moment).
 */
export function resolveLayout(
  cards: DashboardCardSize[],
  stored: DashboardLayout | null | undefined,
): DashboardLayoutItem[] {
  const seen = new Set<string>()
  const items: DashboardLayoutItem[] = (Array.isArray(stored?.cards) ? stored!.cards : [])
    .filter((i) => !!i && typeof i.id == 'string' && !seen.has(i.id) && !!seen.add(i.id))
    .map((i) => {
      const card = cards.find((c) => c.id == i.id)
      return card ? { ...i, ...clampSize(card, i.width, i.height) } : i
    })
  cards.forEach((c) => {
    if (seen.has(c.id)) return
    items.push({
      id: c.id,
      ...clampSize(c, c.width ?? 4, c.height ?? 3),
      ...(c.defaultHidden ? { hidden: true } : {}),
    })
  })
  return items
}

/** puts a card before another one (null: at the end) */
export function moveItem(
  items: DashboardLayoutItem[],
  id: string,
  beforeId: string | null,
): DashboardLayoutItem[] {
  const item = items.find((i) => i.id == id)
  if (!item || id == beforeId) return items
  const rest: DashboardLayoutItem[] = items.filter((i) => i.id != id)
  const at: number = beforeId === null ? -1 : rest.findIndex((i) => i.id == beforeId)
  return at < 0 ? [...rest, item] : [...rest.slice(0, at), item, ...rest.slice(at)]
}

/** columns of the grid for the available width in px */
export function gridColumnsFor(width: number): number {
  // unknown (first render, tests): the full grid
  return width <= 0 || width >= 960 ? DASHBOARD_COLUMNS : width >= 560 ? 6 : 1
}

/** width of a card in a narrower grid */
export function spanFor(width: number, gridColumns: number): number {
  if (gridColumns >= DASHBOARD_COLUMNS) return Math.min(width, gridColumns)
  if (gridColumns == 1) return 1
  // rounded down, so that cards that share a row still do; never thinner than a third
  return Math.min(gridColumns, Math.max(2, Math.floor((width * gridColumns) / DASHBOARD_COLUMNS)))
}
