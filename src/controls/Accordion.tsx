import React, { useId, useRef, useState } from 'react'
import { cx } from './controlStyles'

export interface AccordionItem {
  id: string
  /** heading of the section */
  title?: React.ReactNode
  /** @deprecated legacy name of title */
  label?: React.ReactNode
  content: React.ReactNode
  disabled?: boolean
}

export interface AccordionProps {
  items: AccordionItem[]
  /** ids of the open sections (controlled) */
  value?: string[]
  defaultValue?: string[]
  onChange?: (openIds: string[]) => void
  /** more than one section open at a time */
  multiple?: boolean
  /** 'bordered' (default): one framed block; 'plain': separators only */
  variant?: 'bordered' | 'plain'
  className?: string
  /** @deprecated use onChange */
  onItemToggled?: (itemId: string, open: boolean) => void
  /** @deprecated use defaultValue */
  initialOpenIndex?: number
  /** @deprecated use multiple */
  multipleOpenAllowed?: boolean
  /** @deprecated colour classes of the former Accordion (still applied) */
  classNameBgHeader?: string
  /** @deprecated */
  classNameBgHeaderActive?: string
  /** @deprecated */
  classNameBgItems?: string
  /** @deprecated (ignored) */
  classNameBgItemHover?: string
  /** @deprecated (ignored) */
  classNameBgItemSelected?: string
}

/**
 * Sections that can be expanded and collapsed: settings groups, FAQ, long forms.
 * Keyboard: Enter/Space toggle, arrow keys move between the headings, Home/End.
 *
 * @example
 * <Accordion multiple defaultValue={['address']} items={[{ id: 'address', title: 'Address', content: <AddressForm /> }]} />
 */
const Accordion: React.FC<AccordionProps> = ({
  items,
  value,
  defaultValue,
  onChange,
  multiple,
  variant = 'bordered',
  className,
  onItemToggled,
  initialOpenIndex,
  multipleOpenAllowed,
  classNameBgHeader,
  classNameBgHeaderActive,
  classNameBgItems,
}) => {
  const baseId: string = useId()
  const isMultiple: boolean = multiple ?? multipleOpenAllowed ?? false
  // legacy defaults: initialOpenIndex, else all (multiple) or the first section
  const legacy: boolean = items.some((i) => i.label !== undefined && i.title === undefined)
  const [ownValue, setOwnValue] = useState<string[]>(() => {
    if (defaultValue) return defaultValue
    if (initialOpenIndex !== undefined && items[initialOpenIndex])
      return [items[initialOpenIndex].id]
    if (legacy) return isMultiple ? items.map((i) => i.id) : items[0] ? [items[0].id] : []
    return []
  })
  const open: string[] = value ?? ownValue
  const headerRefs = useRef<{ [id: string]: HTMLButtonElement | null }>({})

  const toggle = (item: AccordionItem) => {
    if (item.disabled) return
    const isOpen: boolean = open.includes(item.id)
    const next: string[] = isOpen
      ? open.filter((id) => id !== item.id)
      : isMultiple
        ? [...open, item.id]
        : [item.id]
    if (value === undefined) setOwnValue(next)
    onChange?.(next)
    if (onItemToggled) {
      for (const id of open) if (!next.includes(id)) onItemToggled(id, false)
      for (const id of next) if (!open.includes(id)) onItemToggled(id, true)
    }
  }

  const enabled: AccordionItem[] = items.filter((i) => !i.disabled)
  const onKeyDown = (e: React.KeyboardEvent, item: AccordionItem) => {
    const index: number = enabled.findIndex((i) => i.id === item.id)
    let target: AccordionItem | undefined
    if (e.key == 'ArrowDown') target = enabled[(index + 1) % enabled.length]
    if (e.key == 'ArrowUp') target = enabled[(index - 1 + enabled.length) % enabled.length]
    if (e.key == 'Home') target = enabled[0]
    if (e.key == 'End') target = enabled[enabled.length - 1]
    if (target) {
      e.preventDefault()
      headerRefs.current[target.id]?.focus()
    }
  }

  return (
    <div
      className={cx(
        'flex flex-col',
        variant == 'bordered' && 'overflow-hidden rounded-panel border border-border',
        className,
      )}
    >
      {items.map((item, i) => {
        const isOpen: boolean = open.includes(item.id)
        const headerId: string = `${baseId}-h-${i}`
        const panelId: string = `${baseId}-p-${i}`
        return (
          <div key={item.id} className={cx(i > 0 && 'border-t border-border')}>
            <h3 className='m-0 text-sm font-normal'>
              <button
                ref={(el) => {
                  headerRefs.current[item.id] = el
                }}
                type='button'
                id={headerId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                disabled={item.disabled}
                onClick={() => toggle(item)}
                onKeyDown={(e) => onKeyDown(e, item)}
                className={cx(
                  'flex w-full items-center gap-2 px-3 py-2.5 text-left font-semibold text-fg outline-none hover:bg-hover focus-visible:ushell-focus',
                  item.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
                  classNameBgHeader,
                  isOpen && classNameBgHeaderActive,
                )}
              >
                <svg
                  viewBox='0 0 16 16'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='1.75'
                  className={cx(
                    'h-4 w-4 shrink-0 text-fg-muted transition-transform',
                    isOpen && 'rotate-90',
                  )}
                  aria-hidden='true'
                >
                  <path d='M6 4l4 4-4 4' strokeLinecap='round' strokeLinejoin='round'></path>
                </svg>
                <span className='min-w-0 grow'>{item.title ?? item.label}</span>
              </button>
            </h3>
            {isOpen && (
              <div
                role='region'
                id={panelId}
                aria-labelledby={headerId}
                className={cx(classNameBgItems ?? 'px-3 pb-3 text-sm text-fg')}
              >
                {item.content}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default Accordion
