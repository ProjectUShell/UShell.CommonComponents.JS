import React, { useLayoutEffect, useRef, useState } from 'react'
import { ControlSize, cx } from './controlStyles'
import Button, { ButtonVariant } from './Button'
import IconButton from './IconButton'
import MenuButton, { MenuItem } from './MenuButton'

export interface ToolbarItem {
  id: string
  /** text of the button; also the tooltip / accessible name of icon-only buttons and the menu entry */
  label: string
  icon?: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  variant?: ButtonVariant
  /** 'button' (default), 'toggle' (pressed state), 'separator' or 'custom' (render) */
  type?: 'button' | 'toggle' | 'separator' | 'custom'
  pressed?: boolean
  /** shows only the icon (label as tooltip) */
  iconOnly?: boolean
  /** for type 'custom': any content (always visible, never moved into the overflow menu) */
  render?: () => React.ReactNode
  /** 'high': never moves into the overflow menu; 'low': moves first */
  priority?: 'high' | 'normal' | 'low'
  /** destructive action (danger color in the overflow menu) */
  danger?: boolean
}

export interface ToolbarProps {
  items: ToolbarItem[]
  /** items aligned to the right end (e.g. view switches, settings) */
  endItems?: ToolbarItem[]
  size?: ControlSize
  /** moves items that do not fit into a "More" menu (default true) */
  overflow?: boolean
  overflowLabel?: string
  /** 'plain' (default) or 'bordered' (border and background, e.g. above a table) */
  variant?: 'plain' | 'bordered'
  'aria-label'?: string
  className?: string
}

const noItems: ToolbarItem[] = []

const MoreIcon = () => (
  <svg viewBox='0 0 16 16' aria-hidden='true' className='h-4 w-4' fill='currentColor'>
    <circle cx='3' cy='8' r='1.4' />
    <circle cx='8' cy='8' r='1.4' />
    <circle cx='13' cy='8' r='1.4' />
  </svg>
)

/** removes separators at the start / end and double separators */
function tidy(items: ToolbarItem[]): ToolbarItem[] {
  const result: ToolbarItem[] = []
  for (const i of items) {
    if (
      i.type == 'separator' &&
      (result.length == 0 || result[result.length - 1].type == 'separator')
    )
      continue
    result.push(i)
  }
  while (result.length > 0 && result[result.length - 1].type == 'separator') result.pop()
  return result
}

/**
 * Row of commands for a view (New, Edit, Delete, Export ...). Arrow keys move between the commands
 * (one tab stop); items that do not fit move into a "More" menu.
 *
 * @example
 * <Toolbar aria-label='Contracts' items={[
 *   { id: 'new', label: 'New', icon: <PlusIcon />, variant: 'primary', onClick: create, priority: 'high' },
 *   { id: 'sep', type: 'separator', label: '' },
 *   { id: 'export', label: 'Export', icon: <DownloadIcon />, onClick: exportCsv },
 * ]} />
 */
const Toolbar: React.FC<ToolbarProps> = ({
  items,
  endItems = noItems,
  size = 'medium',
  overflow = true,
  overflowLabel = 'More actions',
  variant = 'plain',
  'aria-label': ariaLabel,
  className,
}) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const [hiddenIds, setHiddenIds] = useState<string[]>([])
  const [focusIndex, setFocusIndex] = useState(0)

  // ----- overflow: measure every item once in an invisible row, then hide until it fits
  useLayoutEffect(() => {
    if (!overflow) {
      setHiddenIds((h) => (h.length == 0 ? h : []))
      return
    }
    const root = rootRef.current
    const measure = measureRef.current
    if (!root || !measure || typeof ResizeObserver == 'undefined') return
    const compute = () => {
      const widths: { [id: string]: number } = {}
      measure.querySelectorAll<HTMLElement>('[data-measure-id]').forEach((el) => {
        widths[el.dataset.measureId!] = el.getBoundingClientRect().width
      })
      const gap = 4
      const endWidth: number = endItems.reduce((s, i) => s + (widths['end:' + i.id] ?? 0) + gap, 0)
      const available: number = root.clientWidth - endWidth - 16
      const width = (list: ToolbarItem[]) => list.reduce((s, i) => s + (widths[i.id] ?? 0) + gap, 0)
      if (width(items) <= available) {
        setHiddenIds((h) => (h.length == 0 ? h : []))
        return
      }
      const moreWidth: number = widths['__more'] ?? 36
      const order: ToolbarItem[] = [
        ...items.filter((i) => i.priority == 'low').reverse(),
        ...items
          .filter((i) => (i.priority ?? 'normal') == 'normal' && i.type != 'custom')
          .reverse(),
      ].filter((i) => i.type != 'separator')
      const hidden = new Set<string>()
      for (const candidate of order) {
        const visible = tidy(items.filter((i) => !hidden.has(i.id)))
        if (width(visible) + moreWidth <= available) break
        hidden.add(candidate.id)
      }
      const next: string[] = [...hidden]
      setHiddenIds((h) => (h.join('|') == next.join('|') ? h : next))
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(root)
    return () => ro.disconnect()
  }, [items, endItems, overflow, size])

  const visible: ToolbarItem[] = tidy(items.filter((i) => !hiddenIds.includes(i.id)))
  const overflowed: ToolbarItem[] = items.filter(
    (i) => hiddenIds.includes(i.id) && i.type != 'separator',
  )

  // ----- keyboard: one tab stop, arrows move between the focusable commands
  function focusables(): HTMLElement[] {
    return Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('[data-toolbar-item]:not([disabled])') ?? [],
    )
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const list: HTMLElement[] = focusables()
    const current: number = list.indexOf(document.activeElement as HTMLElement)
    if (current < 0) return
    let next: number = -1
    if (e.key == 'ArrowRight') next = (current + 1) % list.length
    else if (e.key == 'ArrowLeft') next = (current - 1 + list.length) % list.length
    else if (e.key == 'Home') next = 0
    else if (e.key == 'End') next = list.length - 1
    if (next < 0) return
    e.preventDefault()
    list[next].focus()
  }

  let index = 0
  function renderItem(item: ToolbarItem, measuring: boolean, prefix = ''): React.ReactNode {
    const key: string = prefix + item.id
    if (item.type == 'separator') {
      return (
        <span
          key={key}
          role='separator'
          aria-orientation='vertical'
          className='mx-1 h-5 w-px shrink-0 bg-border'
        ></span>
      )
    }
    if (item.type == 'custom') {
      return (
        <span
          key={key}
          data-measure-id={measuring ? key : undefined}
          className='flex shrink-0 items-center'
        >
          {item.render?.()}
        </span>
      )
    }
    const myIndex: number = measuring ? -1 : index++
    const common = {
      'data-toolbar-item': measuring ? undefined : true,
      tabIndex: measuring ? -1 : myIndex == focusIndex ? 0 : -1,
      onFocus: measuring ? undefined : () => setFocusIndex(myIndex),
      disabled: item.disabled,
      size,
    }
    const button =
      item.iconOnly && item.icon ? (
        <IconButton
          {...common}
          icon={item.icon}
          label={item.label}
          variant={item.variant ?? 'subtle'}
          pressed={item.type == 'toggle' ? !!item.pressed : undefined}
          onClick={item.onClick}
        />
      ) : (
        <Button
          {...common}
          icon={item.icon}
          variant={item.variant ?? 'subtle'}
          aria-pressed={item.type == 'toggle' ? !!item.pressed : undefined}
          className={cx(item.type == 'toggle' && item.pressed && 'bg-selected text-primary-text')}
          onClick={item.onClick}
        >
          {item.label}
        </Button>
      )
    return (
      <span key={key} data-measure-id={measuring ? key : undefined} className='flex shrink-0'>
        {button}
      </span>
    )
  }

  const menuItems: MenuItem[] = overflowed.map((i, n) => ({
    label: i.label,
    icon: i.icon,
    onClick: i.onClick,
    disabled: i.disabled,
    danger: i.danger,
    hint: i.type == 'toggle' && i.pressed ? '✓' : undefined,
    separatorBefore:
      n > 0 && items.indexOf(i) > 0 && items[items.indexOf(i) - 1].type == 'separator',
  }))

  return (
    <div
      ref={rootRef}
      role='toolbar'
      aria-label={ariaLabel}
      aria-orientation='horizontal'
      onKeyDown={onKeyDown}
      className={cx(
        'relative flex w-full min-w-0 items-center gap-1',
        variant == 'bordered' && 'rounded-panel border border-border bg-surface-sunken p-1',
        className,
      )}
    >
      {visible.map((i) => renderItem(i, false))}
      {overflowed.length > 0 && (
        <span className='flex shrink-0'>
          <MenuButton
            label={<MoreIcon />}
            aria-label={overflowLabel}
            title={overflowLabel}
            hideChevron
            variant='subtle'
            size={size}
            items={menuItems}
          />
        </span>
      )}
      {endItems.length > 0 && <span className='grow'></span>}
      {endItems.map((i) => renderItem(i, false, 'end:'))}

      {/* invisible copy for measuring the natural widths */}
      {overflow && (
        <div
          ref={measureRef}
          aria-hidden='true'
          className='pointer-events-none invisible absolute left-0 top-0 flex h-0 items-center gap-1 overflow-hidden'
          // inert keeps the copies out of the tab order
          {...({ inert: '' } as any)}
        >
          {items.map((i) => renderItem(i, true))}
          {endItems.map((i) => renderItem(i, true, 'end:'))}
          <span data-measure-id='__more' className='flex shrink-0'>
            <IconButton
              icon={<MoreIcon />}
              label={overflowLabel}
              size={size}
              variant='subtle'
              tabIndex={-1}
            />
          </span>
        </div>
      )}
    </div>
  )
}

export default Toolbar
