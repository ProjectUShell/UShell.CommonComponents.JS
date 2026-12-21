import React, { useLayoutEffect, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import { cx } from './controlStyles'
import Popover from './Popover'

export interface NavMenuItem {
  id: string
  label: React.ReactNode
  icon?: React.ReactNode
  /** counter or status after the label */
  badge?: React.ReactNode
  disabled?: boolean
  /** 'group': a heading whose children are always shown; default 'item' */
  type?: 'item' | 'group'
  /** sub items: a folder (vertical, expands inline) or a dropdown (horizontal) */
  children?: NavMenuItem[]
  onClick?: () => void
  /** renders the entry as a link */
  href?: string
  /** marks the item as current when activated; default true for items without children */
  selectable?: boolean
}

export interface NavMenuProps {
  items: NavMenuItem[]
  /** id of the current item (controlled) */
  value?: string | null
  defaultValue?: string
  /** called when an item is activated (also for not selectable ones) */
  onSelect?: (id: string, item: NavMenuItem) => void
  orientation?: 'vertical' | 'horizontal'
  /** horizontal: entries without space move into a last menu; needs a width from outside (flex-1) */
  overflow?: boolean
  /** default 'More' */
  overflowLabel?: string
  /** ids of the expanded folders (controlled) */
  expanded?: string[]
  defaultExpanded?: string[]
  onExpandedChange?: (expanded: string[]) => void
  'aria-label'?: string
  className?: string
}

type FlatEntry = { item: NavMenuItem; parentId: string | null; depth: number }

function isFolder(item: NavMenuItem): boolean {
  return item.type != 'group' && !!item.children && item.children.length > 0
}

function isSelectable(item: NavMenuItem): boolean {
  return item.selectable ?? !isFolder(item)
}

/** visible, focusable entries in display order (groups are headings, not focusable) */
function flattenVisible(
  items: NavMenuItem[],
  expanded: Set<string>,
  depth = 0,
  parentId: string | null = null,
  result: FlatEntry[] = [],
): FlatEntry[] {
  for (const item of items) {
    if (item.type == 'group') {
      flattenVisible(item.children ?? [], expanded, depth, parentId, result)
      continue
    }
    result.push({ item, parentId, depth })
    if (isFolder(item) && expanded.has(item.id)) {
      flattenVisible(item.children!, expanded, depth + 1, item.id, result)
    }
  }
  return result
}

function containsId(items: NavMenuItem[] | undefined, id: string | null | undefined): boolean {
  if (!items || !id) return false
  return items.some((i) => i.id === id || containsId(i.children, id))
}

const Chevron: React.FC<{ open?: boolean; down?: boolean }> = ({ open, down }) => (
  <Icon
    name={down ? 'chevron-down' : 'chevron-right'}
    size='small'
    className={cx('text-fg-subtle transition-transform', !down && open && 'rotate-90')}
  />
)

/**
 * Navigation menu: vertical with expandable folders and group headings, or horizontal with
 * dropdowns. Keyboard: arrow keys move, Right/Left expand and collapse folders, Home/End,
 * Enter/Space activate. The current item is marked with aria-current.
 *
 * @example
 * <NavMenu aria-label='Main' value={route} onSelect={navigate} items={[
 *   { id: 'hr', type: 'group', label: 'Human resources', children: [{ id: 'employees', label: 'Employees' }] },
 * ]} />
 */
const NavMenu: React.FC<NavMenuProps> = (props) =>
  props.orientation == 'horizontal' ? (
    <HorizontalNavMenu {...props}></HorizontalNavMenu>
  ) : (
    <VerticalNavMenu {...props}></VerticalNavMenu>
  )

function useNavState(props: NavMenuProps) {
  const [ownValue, setOwnValue] = useState<string | undefined>(props.defaultValue)
  const value: string | null | undefined = props.value !== undefined ? props.value : ownValue
  const [ownExpanded, setOwnExpanded] = useState<string[]>(props.defaultExpanded ?? [])
  const expanded: string[] = props.expanded ?? ownExpanded
  const setExpanded = (next: string[]) => {
    if (props.expanded === undefined) setOwnExpanded(next)
    props.onExpandedChange?.(next)
  }
  const activate = (item: NavMenuItem) => {
    if (item.disabled) return
    if (isSelectable(item) && props.value === undefined) setOwnValue(item.id)
    item.onClick?.()
    props.onSelect?.(item.id, item)
  }
  return { value, expanded, setExpanded, activate }
}

const itemBaseClassName =
  'flex w-full items-center gap-2 rounded-control text-left text-sm outline-none focus-visible:ushell-focus'

const VerticalNavMenu: React.FC<NavMenuProps> = (props) => {
  const { items, className } = props
  const { value, expanded, setExpanded, activate } = useNavState(props)
  const expandedSet = new Set<string>(expanded)
  const flat: FlatEntry[] = flattenVisible(items, expandedSet).filter((e) => !e.item.disabled)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const refs = useRef<{ [id: string]: HTMLElement | null }>({})

  // one tab stop: the focused, else the current, else the first item
  const tabStopId: string | undefined =
    (focusedId && flat.some((e) => e.item.id === focusedId) ? focusedId : undefined) ??
    (flat.some((e) => e.item.id === value) ? (value as string) : undefined) ??
    flat[0]?.item.id

  const focusItem = (id: string | undefined | null) => {
    if (!id) return
    setFocusedId(id)
    refs.current[id]?.focus()
  }

  const toggle = (id: string, open?: boolean) => {
    const isOpen: boolean = expandedSet.has(id)
    const shouldOpen: boolean = open ?? !isOpen
    if (shouldOpen == isOpen) return
    setExpanded(shouldOpen ? [...expanded, id] : expanded.filter((x) => x !== id))
  }

  const onKeyDown = (e: React.KeyboardEvent, entry: FlatEntry) => {
    const index: number = flat.findIndex((f) => f.item.id === entry.item.id)
    const item: NavMenuItem = entry.item
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        focusItem(flat[Math.min(index + 1, flat.length - 1)]?.item.id)
        break
      case 'ArrowUp':
        e.preventDefault()
        focusItem(flat[Math.max(index - 1, 0)]?.item.id)
        break
      case 'Home':
        e.preventDefault()
        focusItem(flat[0]?.item.id)
        break
      case 'End':
        e.preventDefault()
        focusItem(flat[flat.length - 1]?.item.id)
        break
      case 'ArrowRight':
        if (isFolder(item)) {
          e.preventDefault()
          if (!expandedSet.has(item.id)) toggle(item.id, true)
          else focusItem(flat[index + 1]?.item.id)
        }
        break
      case 'ArrowLeft':
        e.preventDefault()
        if (isFolder(item) && expandedSet.has(item.id)) toggle(item.id, false)
        else focusItem(entry.parentId)
        break
    }
  }

  const renderItems = (list: NavMenuItem[], depth: number): React.ReactNode =>
    list.map((item) => {
      if (item.type == 'group') {
        return (
          <li key={item.id} className='mt-3 first:mt-0'>
            <div className='flex items-center gap-2 px-2 pb-1 text-xs font-semibold tracking-wide text-fg-subtle uppercase'>
              {item.icon}
              <span>{item.label}</span>
            </div>
            <ul className='m-0 flex list-none flex-col gap-0.5 p-0'>
              {renderItems(item.children ?? [], depth)}
            </ul>
          </li>
        )
      }
      const folder: boolean = isFolder(item)
      const open: boolean = folder && expandedSet.has(item.id)
      const current: boolean = value === item.id
      const containsCurrent: boolean = !current && !open && containsId(item.children, value)
      const entry: FlatEntry = { item, depth, parentId: null }
      const parentEntry: FlatEntry | undefined = flat.find((f) => f.item.id === item.id)
      if (parentEntry) entry.parentId = parentEntry.parentId
      const common = {
        ref: (el: HTMLElement | null) => {
          refs.current[item.id] = el
        },
        tabIndex: item.id === tabStopId ? 0 : -1,
        'data-navitem': item.id,
        onFocus: () => setFocusedId(item.id),
        onKeyDown: (e: React.KeyboardEvent) => onKeyDown(e, entry),
        style: { paddingLeft: `calc(0.5rem + ${depth * 1}rem)` },
        className: cx(
          itemBaseClassName,
          'min-h-8 py-1.5 pr-2',
          current
            ? 'bg-primary-subtle font-semibold text-primary-text'
            : containsCurrent
              ? 'font-semibold text-fg hover:bg-hover'
              : 'text-fg hover:bg-hover',
          item.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
        ),
      }
      const content = (
        <>
          {item.icon && (
            <span className='flex h-4 w-4 shrink-0 items-center justify-center'>{item.icon}</span>
          )}
          <span className='min-w-0 grow truncate'>{item.label}</span>
          {item.badge !== undefined && item.badge !== null && (
            <span className='rounded-full bg-surface-sunken px-1.5 text-xs font-medium text-fg-muted'>
              {item.badge}
            </span>
          )}
          {folder && <Chevron open={open}></Chevron>}
        </>
      )
      return (
        <li key={item.id}>
          {item.href && !folder ? (
            <a
              {...common}
              href={item.href}
              aria-current={current ? 'page' : undefined}
              aria-disabled={item.disabled || undefined}
              onClick={(e) => {
                if (item.disabled) {
                  e.preventDefault()
                  return
                }
                activate(item)
              }}
            >
              {content}
            </a>
          ) : (
            <button
              {...common}
              type='button'
              disabled={item.disabled}
              aria-expanded={folder ? open : undefined}
              aria-current={current ? 'page' : undefined}
              onClick={() => {
                if (folder) toggle(item.id)
                if (!folder || isSelectable(item) || item.onClick) activate(item)
              }}
            >
              {content}
            </button>
          )}
          {folder && open && (
            <ul className='m-0 mt-0.5 flex list-none flex-col gap-0.5 p-0'>
              {renderItems(item.children!, depth + 1)}
            </ul>
          )}
        </li>
      )
    })

  return (
    <nav aria-label={props['aria-label']} className={cx('UShell_NavMenu select-none', className)}>
      <ul className='m-0 flex list-none flex-col gap-0.5 p-0'>{renderItems(items, 0)}</ul>
    </nav>
  )
}

const HorizontalNavMenu: React.FC<NavMenuProps> = (props) => {
  const { items, className } = props
  const { value, activate } = useNavState(props)
  const rootRef = useRef<HTMLElement>(null)
  const measureRef = useRef<HTMLUListElement>(null)
  const [fitting, setFitting] = useState<number>(items.length)
  // every entry is measured in an invisible row
  useLayoutEffect(() => {
    const root = rootRef.current
    const measure = measureRef.current
    if (!props.overflow || !root || !measure || typeof ResizeObserver == 'undefined') {
      setFitting(items.length)
      return
    }
    const compute = () => {
      const widths: number[] = Array.from(measure.children).map(
        (e) => e.getBoundingClientRect().width + 2,
      )
      const more: number = widths.pop() ?? 0
      const available: number = root.clientWidth
      let used = 0
      let count = 0
      while (count < widths.length) {
        used += widths[count]
        if (used + (count < widths.length - 1 ? more : 0) > available) break
        count++
      }
      // an entry that only does not fit next to "More" fits when it is the last one
      setFitting(widths.reduce((s, w) => s + w, 0) <= available ? widths.length : count)
    }
    compute()
    const observer = new ResizeObserver(compute)
    observer.observe(root)
    observer.observe(measure)
    return () => observer.disconnect()
  }, [items, props.overflow])
  const moreItem: NavMenuItem = {
    id: '__more',
    label: props.overflowLabel ?? 'More',
    children: items.slice(fitting),
  }
  const shown: NavMenuItem[] =
    props.overflow && fitting < items.length ? [...items.slice(0, fitting), moreItem] : items
  const top: NavMenuItem[] = shown.filter((i) => !i.disabled)
  const refs = useRef<{ [id: string]: HTMLElement | null }>({})
  const [openId, setOpenId] = useState<string | null>(null)

  const onKeyDown = (e: React.KeyboardEvent, item: NavMenuItem) => {
    const index: number = top.findIndex((i) => i.id === item.id)
    let target: NavMenuItem | undefined
    if (e.key == 'ArrowRight') target = top[(index + 1) % top.length]
    if (e.key == 'ArrowLeft') target = top[(index - 1 + top.length) % top.length]
    if (e.key == 'Home') target = top[0]
    if (e.key == 'End') target = top[top.length - 1]
    if (target) {
      e.preventDefault()
      refs.current[target.id]?.focus()
    }
  }

  return (
    <nav
      ref={rootRef}
      aria-label={props['aria-label']}
      className={cx('UShell_NavMenu select-none', props.overflow && 'relative', className)}
    >
      {props.overflow && (
        <div aria-hidden='true' className='invisible absolute inset-0 h-0 overflow-hidden'>
          <ul ref={measureRef} className='m-0 flex w-max list-none gap-0.5 p-0'>
            {[...items, moreItem].map((item) => (
              // as wide as the current entry (bold)
              <li key={item.id} className={cx(itemBaseClassName, 'w-auto px-3 font-semibold')}>
                {item.icon && <span className='flex shrink-0 items-center'>{item.icon}</span>}
                <span className='whitespace-nowrap'>{item.label}</span>
                {!!item.children && item.children.length > 0 && <Chevron down></Chevron>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul className='m-0 flex list-none items-center gap-0.5 p-0'>
        {shown.map((item) => {
          const hasChildren: boolean = !!item.children && item.children.length > 0
          const current: boolean = value === item.id || containsId(item.children, value)
          const buttonClassName: string = cx(
            itemBaseClassName,
            'h-control px-3 whitespace-nowrap',
            current ? 'font-semibold text-primary-text' : 'text-fg hover:bg-hover',
            current && 'bg-primary-subtle',
            item.disabled && 'cursor-not-allowed opacity-50',
          )
          const label = (
            <>
              {item.icon && <span className='flex shrink-0 items-center'>{item.icon}</span>}
              <span>{item.label}</span>
              {hasChildren && <Chevron down></Chevron>}
            </>
          )
          return (
            <li key={item.id}>
              {hasChildren ? (
                <Popover
                  open={openId === item.id}
                  onOpenChange={(o) => setOpenId(o ? item.id : null)}
                  placement='bottom-start'
                  className='min-w-48 p-1'
                  content={(close) => (
                    <VerticalNavMenu
                      items={item.children!}
                      value={value ?? null}
                      defaultExpanded={props.defaultExpanded}
                      onSelect={(id, child) => {
                        if (!isFolder(child)) {
                          props.onSelect?.(id, child)
                          close()
                        }
                      }}
                    ></VerticalNavMenu>
                  )}
                >
                  <button
                    ref={(el) => {
                      refs.current[item.id] = el
                    }}
                    type='button'
                    disabled={item.disabled}
                    aria-haspopup='true'
                    className={buttonClassName}
                    onKeyDown={(e) => {
                      if (e.key == 'ArrowDown') {
                        e.preventDefault()
                        setOpenId(item.id)
                        return
                      }
                      onKeyDown(e, item)
                    }}
                  >
                    {label}
                  </button>
                </Popover>
              ) : (
                <button
                  ref={(el) => {
                    refs.current[item.id] = el
                  }}
                  type='button'
                  disabled={item.disabled}
                  aria-current={value === item.id ? 'page' : undefined}
                  className={buttonClassName}
                  onClick={() => activate(item)}
                  onKeyDown={(e) => onKeyDown(e, item)}
                >
                  {label}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default NavMenu
