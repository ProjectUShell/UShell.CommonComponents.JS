import React, { useId, useRef, useState } from 'react'
import { cx } from './controlStyles'
import { CloseIcon } from './statusIcons'

export interface TabsItem {
  id: string
  label: React.ReactNode
  icon?: React.ReactNode
  /** small counter or status after the label */
  badge?: React.ReactNode
  disabled?: boolean
  /** shows a close button (also Delete key) - needs onClose */
  closable?: boolean
  /** panel content; a function is only called for the active tab */
  content?: React.ReactNode | (() => React.ReactNode)
}

export interface TabsProps {
  items: TabsItem[]
  /** id of the active tab (controlled) */
  value?: string
  defaultValue?: string
  onChange?: (id: string, item: TabsItem) => void
  onClose?: (id: string, item: TabsItem) => void
  /** 'line' (default): underline; 'pill': filled background */
  variant?: 'line' | 'pill'
  size?: 'small' | 'medium'
  /** fills the parent height; the panel scrolls */
  fill?: boolean
  /** keeps inactive panels mounted (hidden) - for state inside the panels */
  keepMounted?: boolean
  /** accessible name of the tab list */
  'aria-label'?: string
  className?: string
  /** classes of the tab bar */
  listClassName?: string
  /** classes of the panel */
  panelClassName?: string
  /** content right of the tabs (e.g. a toolbar) */
  actions?: React.ReactNode
}

/**
 * Tabs switch between views of the same object. Keyboard: arrow keys move between tabs (and
 * activate them), Home/End, Delete closes a closable tab.
 *
 * @example
 * <Tabs items={[{ id: 'general', label: 'General', content: <General /> }, { id: 'contracts', label: 'Contracts', badge: 3, content: <Contracts /> }]} />
 */
const Tabs: React.FC<TabsProps> = ({
  items,
  value,
  defaultValue,
  onChange,
  onClose,
  variant = 'line',
  size = 'medium',
  fill = false,
  keepMounted = false,
  'aria-label': ariaLabel,
  className,
  listClassName,
  panelClassName,
  actions,
}) => {
  const baseId: string = useId()
  const [ownValue, setOwnValue] = useState<string | undefined>(defaultValue)
  const requested: string | undefined = value ?? ownValue
  const enabled: TabsItem[] = items.filter((i) => !i.disabled)
  const activeId: string | undefined = items.some((i) => i.id === requested && !i.disabled)
    ? requested
    : enabled[0]?.id
  const tabRefs = useRef<{ [id: string]: HTMLButtonElement | null }>({})

  const select = (item: TabsItem) => {
    if (item.disabled) return
    if (value === undefined) setOwnValue(item.id)
    if (item.id !== activeId) onChange?.(item.id, item)
  }

  const focusAndSelect = (item: TabsItem | undefined) => {
    if (!item) return
    tabRefs.current[item.id]?.focus()
    select(item)
  }

  const onKeyDown = (e: React.KeyboardEvent, item: TabsItem) => {
    const index: number = enabled.findIndex((i) => i.id === item.id)
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault()
        focusAndSelect(enabled[(index + 1) % enabled.length])
        break
      case 'ArrowLeft':
        e.preventDefault()
        focusAndSelect(enabled[(index - 1 + enabled.length) % enabled.length])
        break
      case 'Home':
        e.preventDefault()
        focusAndSelect(enabled[0])
        break
      case 'End':
        e.preventDefault()
        focusAndSelect(enabled[enabled.length - 1])
        break
      case 'Delete':
        if (item.closable && onClose) {
          e.preventDefault()
          const next: TabsItem | undefined = enabled[index + 1] ?? enabled[index - 1]
          onClose(item.id, item)
          if (next) window.setTimeout(() => tabRefs.current[next.id]?.focus(), 0)
        }
        break
    }
  }

  const tabId = (id: string) => `${baseId}-tab-${id}`
  const panelId = (id: string) => `${baseId}-panel-${id}`
  const renderContent = (item: TabsItem): React.ReactNode =>
    typeof item.content == 'function' ? (item.content as () => React.ReactNode)() : item.content

  const small: boolean = size == 'small'

  return (
    <div className={cx('flex min-w-0 flex-col', fill && 'h-full min-h-0', className)}>
      <div
        className={cx(
          'flex shrink-0 items-end gap-2',
          variant == 'line' && 'border-b border-border',
          listClassName,
        )}
      >
        <div
          role='tablist'
          aria-label={ariaLabel}
          aria-orientation='horizontal'
          className={cx(
            'flex min-w-0 grow items-end overflow-x-auto overflow-y-hidden [scrollbar-width:thin]',
            variant == 'pill' ? 'gap-1 py-1' : 'gap-0.5',
          )}
        >
          {items.map((item) => {
            const active: boolean = item.id === activeId
            return (
              <div
                key={item.id}
                className={cx(
                  'group relative flex shrink-0 items-center',
                  variant == 'line' && '-mb-px border-b-2',
                  variant == 'line' && (active ? 'border-primary' : 'border-transparent'),
                  variant == 'pill' && 'rounded-control',
                  variant == 'pill' && (active ? 'bg-primary-subtle' : 'hover:bg-hover'),
                )}
              >
                <button
                  ref={(el) => {
                    tabRefs.current[item.id] = el
                  }}
                  type='button'
                  role='tab'
                  id={tabId(item.id)}
                  aria-selected={active}
                  aria-controls={panelId(item.id)}
                  aria-disabled={item.disabled || undefined}
                  disabled={item.disabled}
                  tabIndex={active ? 0 : -1}
                  onClick={() => select(item)}
                  onKeyDown={(e) => onKeyDown(e, item)}
                  className={cx(
                    'flex items-center gap-1.5 whitespace-nowrap rounded-control outline-none focus-visible:ushell-focus',
                    small ? 'h-7 px-2 text-xs' : 'h-control px-3 text-sm',
                    item.closable && onClose && 'pr-1',
                    active
                      ? cx('font-semibold', variant == 'pill' ? 'text-primary-text' : 'text-fg')
                      : 'text-fg-muted hover:text-fg',
                    variant == 'line' && !active && 'hover:bg-hover',
                    item.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
                  )}
                >
                  {item.icon && <span className='flex shrink-0 items-center'>{item.icon}</span>}
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge !== null && (
                    <span className='rounded-full bg-surface-sunken px-1.5 text-xs font-medium text-fg-muted'>
                      {item.badge}
                    </span>
                  )}
                </button>
                {item.closable && onClose && (
                  <button
                    type='button'
                    tabIndex={-1}
                    aria-label={typeof item.label == 'string' ? `Close ${item.label}` : 'Close tab'}
                    className='mr-1 flex h-5 w-5 items-center justify-center rounded-control text-fg-subtle hover:bg-hover hover:text-fg'
                    onClick={() => onClose(item.id, item)}
                  >
                    <CloseIcon className='h-3 w-3'></CloseIcon>
                  </button>
                )}
              </div>
            )
          })}
        </div>
        {actions && <div className='flex shrink-0 items-center gap-1 pb-1'>{actions}</div>}
      </div>
      {items.map((item) => {
        const active: boolean = item.id === activeId
        if (!active && !keepMounted) return null
        if (item.content === undefined) return null
        return (
          <div
            key={item.id}
            role='tabpanel'
            id={panelId(item.id)}
            aria-labelledby={tabId(item.id)}
            hidden={!active}
            className={cx(
              fill && 'min-h-0 grow',
              fill && !panelClassName && 'overflow-auto',
              panelClassName,
            )}
          >
            {renderContent(item)}
          </div>
        )
      })}
    </div>
  )
}

export default Tabs
