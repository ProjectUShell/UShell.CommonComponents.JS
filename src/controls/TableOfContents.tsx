import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cx } from './controlStyles'

/** one entry of a table of contents: a target element (by id) and its label */
export interface TocItem {
  /** id of the target element */
  id: string
  label: React.ReactNode
  /** 1 = top level, 2 = below the previous level-1 entry, ... */
  level?: number
}

export interface UseTableOfContentsOptions {
  /**
   * collects the entries from the headings in this container (default selector 'h2[id], h3[id]');
   * re-collected when the content changes
   */
  container?: React.RefObject<HTMLElement | null> | HTMLElement | null
  /** headings to collect, in document order; the level is the position of the matching selector part */
  selector?: string
  /** fixed entries instead of collected headings */
  items?: TocItem[]
  /** the scrolling element (default: the nearest scrollable ancestor of the targets, else the window) */
  scrollContainer?: React.RefObject<HTMLElement | null> | HTMLElement | null
  /** distance from the top of the scroll area at which a section counts as reached (px, default 48) */
  offset?: number
}

export interface TableOfContentsState {
  items: TocItem[]
  /** id of the section in view */
  activeId: string | null
  /** scrolls to the target and moves the focus to it */
  scrollTo: (id: string) => void
}

function resolve<T extends HTMLElement>(
  ref: React.RefObject<T | null> | T | null | undefined,
): T | null {
  if (!ref) return null
  return 'current' in ref ? ref.current : ref
}

function scrollParentOf(element: HTMLElement | null): HTMLElement | null {
  let e: HTMLElement | null = element?.parentElement ?? null
  while (e && e != document.body) {
    const overflowY: string = getComputedStyle(e).overflowY
    if (overflowY == 'auto' || overflowY == 'scroll') return e
    e = e.parentElement
  }
  return null
}

/**
 * the entries of the headings in a container: text (or `data-toc-label`) as label, level from the selector part
 * that matches; headings inside an element marked `data-toc-ignore` (within the container) are left out
 */
export function collectTocItems(
  container: HTMLElement,
  selector: string = 'h2[id], h3[id]',
): TocItem[] {
  const parts: string[] = selector.split(',').map((s) => s.trim())
  return Array.from(container.querySelectorAll<HTMLElement>(selector))
    .filter((e) => {
      if (!e.id) return false
      // areas marked inside the container are left out (e.g. live examples that have own headings)
      const ignored: Element | null = e.closest('[data-toc-ignore]')
      return !ignored || ignored == container || !container.contains(ignored)
    })
    .map((e) => ({
      id: e.id,
      label: e.getAttribute('data-toc-label') ?? (e.textContent ?? '').trim(),
      level: Math.max(1, parts.findIndex((p) => e.matches(p)) + 1),
    }))
}

function sameItems(a: TocItem[], b: TocItem[]): boolean {
  return (
    a.length == b.length &&
    a.every((x, i) => x.id == b[i].id && x.label === b[i].label && x.level == b[i].level)
  )
}

/**
 * Entries and scroll position of a long page: collects the headings of a container (or takes fixed
 * entries), tracks the section in view ("scroll spy") and scrolls to a section. Feed the result into
 * `TableOfContents` - or into a MenuButton, a Select, tabs ...
 */
export function useTableOfContents(options: UseTableOfContentsOptions = {}): TableOfContentsState {
  const { selector = 'h2[id], h3[id]', offset = 48 } = options
  const [collected, setCollected] = useState<TocItem[]>([])
  const items: TocItem[] = options.items ?? collected
  const [activeId, setActiveId] = useState<string | null>(null)
  // while a click scrolls smoothly, the spy must not jump through the sections in between
  const pinned = useRef<{ id: string; until: number } | null>(null)
  const lastClicked = useRef<string | null>(null)
  const scrollContainerRef = useRef(options.scrollContainer)
  scrollContainerRef.current = options.scrollContainer

  // collect (and re-collect when the content changes)
  useEffect(() => {
    if (options.items) return
    const container: HTMLElement | null = resolve(options.container)
    if (!container) return
    const update = () =>
      setCollected((prev) => {
        const next: TocItem[] = collectTocItems(container, selector)
        return sameItems(prev, next) ? prev : next
      })
    update()
    if (typeof MutationObserver == 'undefined') return
    const observer = new MutationObserver(update)
    observer.observe(container, { childList: true, subtree: true, characterData: true })
    return () => observer.disconnect()
  }, [options.items, options.container, selector])

  // scroll spy
  useEffect(() => {
    if (items.length == 0) {
      setActiveId(null)
      return
    }
    const first: HTMLElement | null = document.getElementById(items[0].id)
    const scroller: HTMLElement | null = resolve(options.scrollContainer) ?? scrollParentOf(first)
    const target: HTMLElement | Window = scroller ?? window
    let frame: number = 0
    const measure = () => {
      frame = 0
      if (pinned.current) {
        if (Date.now() < pinned.current.until) {
          setActiveId(pinned.current.id)
          return
        }
        pinned.current = null
      }
      const top: number = scroller ? scroller.getBoundingClientRect().top : 0
      let current: string | null = items[0].id
      for (const item of items) {
        const e: HTMLElement | null = document.getElementById(item.id)
        if (!e) continue
        if (e.getBoundingClientRect().top - top <= offset) current = item.id
        else break
      }
      // at the end of the page the last section counts as reached even if it is short
      const atEnd: boolean = scroller
        ? scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
        : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const canScroll: boolean = scroller
        ? scroller.scrollHeight > scroller.clientHeight
        : document.documentElement.scrollHeight > window.innerHeight
      if (atEnd && canScroll) {
        // ... unless the user just jumped to a section that is visible at the end
        const clicked: HTMLElement | null = lastClicked.current
          ? document.getElementById(lastClicked.current)
          : null
        const visible: boolean =
          !!clicked &&
          clicked.getBoundingClientRect().top - top >= -1 &&
          clicked.getBoundingClientRect().top - top <
            (scroller ? scroller.clientHeight : window.innerHeight)
        current = visible ? lastClicked.current! : items[items.length - 1].id
      } else if (lastClicked.current && current != lastClicked.current && !pinned.current) {
        lastClicked.current = null
      }
      setActiveId(current)
    }
    let settle: ReturnType<typeof setTimeout> | undefined
    const onScroll = () => {
      // a jump keeps its section until the (smooth) scrolling has stopped
      if (pinned.current) pinned.current.until = Math.max(pinned.current.until, Date.now() + 150)
      if (!frame) frame = requestAnimationFrame(measure)
      // one more measurement when the scrolling stopped
      clearTimeout(settle)
      settle = setTimeout(measure, 200)
    }
    measure()
    target.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      target.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
      clearTimeout(settle)
    }
  }, [items, options.scrollContainer, offset])

  const scrollTo = useCallback((id: string) => {
    const e: HTMLElement | null = document.getElementById(id)
    if (!e) return
    const reduce: boolean = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    pinned.current = { id, until: Date.now() + (reduce ? 100 : 400) }
    lastClicked.current = id
    setActiveId(id)
    const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'
    // only the own scroll area moves (scrollIntoView would scroll every ancestor, e.g. the whole page)
    const scroller: HTMLElement | null = resolve(scrollContainerRef.current) ?? scrollParentOf(e)
    const margin: number = parseFloat(getComputedStyle(e).scrollMarginTop || '0') || 0
    if (scroller && typeof scroller.scrollTo == 'function') {
      const top: number =
        scroller.scrollTop +
        e.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top -
        margin
      scroller.scrollTo({ top, behavior })
    } else if (scroller) {
      e.scrollIntoView?.({ behavior, block: 'start' })
    } else {
      window.scrollTo?.({ top: window.scrollY + e.getBoundingClientRect().top - margin, behavior })
    }
    // the focus follows, so keyboard and screen reader users continue at the section
    if (!e.hasAttribute('tabindex')) e.setAttribute('tabindex', '-1')
    e.focus({ preventScroll: true })
  }, [])

  return { items, activeId, scrollTo }
}

export interface TableOfContentsProps extends UseTableOfContentsOptions {
  /** heading above the list; null hides it */
  title?: React.ReactNode
  /** entries and active section from an own `useTableOfContents` (instead of collecting here) */
  state?: TableOfContentsState
  /** deeper levels are shown for the active top-level entry only (long pages) */
  collapseInactive?: boolean
  /** deepest level shown (default all) */
  maxLevel?: number
  /** writes '#<id>' into the address (default false - pages with hash routing) */
  updateHash?: boolean
  onNavigate?: (id: string) => void
  size?: 'small' | 'medium'
  'aria-label'?: string
  className?: string
}

/**
 * "On this page": the sections of a long page as a list of links. The section in view is marked,
 * a click scrolls there (smoothly unless the user prefers reduced motion) and moves the focus.
 *
 * @example
 * const content = useRef<HTMLDivElement>(null)
 * <div ref={content}>...<h2 id='general'>General</h2>...</div>
 * <TableOfContents container={content} />
 */
const TableOfContents: React.FC<TableOfContentsProps> = (props) => {
  const {
    title = 'On this page',
    state,
    collapseInactive = false,
    maxLevel,
    updateHash = false,
    onNavigate,
    size = 'medium',
    className,
  } = props
  const own: TableOfContentsState = useTableOfContents(state ? { items: [] } : props)
  const { items, activeId, scrollTo } = state ?? own

  // the top-level entry that contains the active one
  const activeTop: string | null = useMemo(() => {
    const index: number = items.findIndex((i) => i.id == activeId)
    for (let i = index; i >= 0; i--) if ((items[i].level ?? 1) <= 1) return items[i].id
    return null
  }, [items, activeId])

  const visible: { item: TocItem; top: string | null }[] = useMemo(() => {
    let top: string | null = null
    const result: { item: TocItem; top: string | null }[] = []
    items.forEach((item) => {
      const level: number = item.level ?? 1
      if (level <= 1) top = item.id
      if (maxLevel && level > maxLevel) return
      if (collapseInactive && level > 1 && top != activeTop) return
      result.push({ item, top })
    })
    return result
  }, [items, maxLevel, collapseInactive, activeTop])

  if (items.length == 0) return null
  const minLevel: number = Math.min(...items.map((i) => i.level ?? 1))
  return (
    <nav
      aria-label={props['aria-label'] ?? (typeof title == 'string' ? title : 'On this page')}
      className={cx('flex flex-col gap-2', className)}
    >
      {title !== null && (
        <div className={cx('font-semibold text-fg', size == 'small' ? 'text-xs' : 'text-sm')}>
          {title}
        </div>
      )}
      <ul className='m-0 flex list-none flex-col border-l border-border p-0'>
        {visible.map(({ item }) => {
          const level: number = (item.level ?? 1) - minLevel
          const active: boolean = item.id == activeId
          return (
            <li key={item.id} className='m-0'>
              <a
                href={'#' + item.id}
                aria-current={active ? 'location' : undefined}
                onClick={(e) => {
                  if (e.button != 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                  e.preventDefault()
                  scrollTo(item.id)
                  if (updateHash) history.replaceState(null, '', '#' + item.id)
                  onNavigate?.(item.id)
                }}
                style={{ paddingLeft: `${0.75 + level * 0.75}rem` }}
                className={cx(
                  '-ml-px block border-l-2 py-1 pr-2 no-underline outline-none focus-visible:ushell-focus',
                  size == 'small' ? 'text-xs' : 'text-sm',
                  active
                    ? 'border-primary font-medium text-primary-text'
                    : 'border-transparent text-fg-muted hover:border-border-strong hover:text-fg',
                )}
              >
                {item.label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default TableOfContents
