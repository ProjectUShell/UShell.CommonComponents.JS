import React, { useRef, useState } from 'react'
import { Placement } from '@floating-ui/react'
import Button, { ButtonVariant } from './Button'
import { ControlSize, cx } from './controlStyles'
import Popover from './Popover'

export interface MenuItem {
  label: React.ReactNode
  onClick?: () => void
  icon?: React.ReactNode
  /** e.g. a keyboard shortcut, shown right-aligned */
  hint?: React.ReactNode
  disabled?: boolean
  /** destructive action (shown in the danger color) */
  danger?: boolean
  /** draws a separator line above this item */
  separatorBefore?: boolean
}

const chevron = (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.5'
    aria-hidden='true'
  >
    <path d='M4 6l4 4 4-4' strokeLinecap='round' strokeLinejoin='round'></path>
  </svg>
)

/** the list of a menu: buttons with role menuitem, arrow keys move the focus */
export const MenuList: React.FC<{ items: MenuItem[]; close: () => void }> = ({ items, close }) => {
  const listRef = useRef<HTMLDivElement>(null)
  const focusItem = (delta: number | 'first' | 'last') => {
    const buttons: HTMLButtonElement[] = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ??
        [],
    )
    if (buttons.length == 0) return
    const index: number = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next: number =
      delta == 'first'
        ? 0
        : delta == 'last'
          ? buttons.length - 1
          : (index + delta + buttons.length) % buttons.length
    buttons[next].focus()
  }
  return (
    <div
      ref={listRef}
      className='flex min-w-40 flex-col py-1'
      onKeyDown={(e) => {
        if (e.key == 'ArrowDown') (e.preventDefault(), focusItem(1))
        else if (e.key == 'ArrowUp') (e.preventDefault(), focusItem(-1))
        else if (e.key == 'Home') (e.preventDefault(), focusItem('first'))
        else if (e.key == 'End') (e.preventDefault(), focusItem('last'))
      }}
    >
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {item.separatorBefore && (
            <div role='separator' className='my-1 border-t border-border'></div>
          )}
          <button
            type='button'
            role='menuitem'
            disabled={item.disabled}
            autoFocus={i == 0}
            className={cx(
              'mx-1 flex items-center gap-2 rounded-control px-2 py-1.5 text-left text-control outline-none',
              'hover:bg-hover focus-visible:bg-hover',
              item.danger ? 'text-danger' : 'text-fg',
              item.disabled && 'cursor-not-allowed opacity-50',
            )}
            onClick={() => {
              close()
              item.onClick?.()
            }}
          >
            {item.icon && (
              <span className='flex h-4 w-4 shrink-0 items-center justify-center [&>svg]:h-4 [&>svg]:w-4'>
                {item.icon}
              </span>
            )}
            <span className='flex-1 whitespace-nowrap'>{item.label}</span>
            {item.hint && <span className='ml-4 text-xs text-fg-subtle'>{item.hint}</span>}
          </button>
        </React.Fragment>
      ))}
    </div>
  )
}

export interface MenuButtonProps {
  /** text (or content) of the button */
  label: React.ReactNode
  icon?: React.ReactNode
  /** the menu entries ... */
  items?: MenuItem[]
  /** ... or any panel content instead (a function gets `close`) */
  children?: React.ReactNode | ((close: () => void) => React.ReactNode)
  variant?: ButtonVariant
  size?: ControlSize
  disabled?: boolean
  placement?: Placement
  /** hides the chevron */
  hideChevron?: boolean
  className?: string
  /** accessible name - required when the label is only an icon */
  'aria-label'?: string
  /** tooltip text of the trigger */
  title?: string
  /** tab index of the trigger (-1 inside composite widgets like a table row) */
  tabIndex?: number
}

/**
 * Button that opens a menu (or any panel) - for secondary actions that do not fit into a toolbar.
 * Keyboard: Enter/Space opens, arrows move, Escape closes.
 *
 * @example
 * <MenuButton label='Export' items={[{ label: 'CSV', onClick: toCsv }, { label: 'Excel', onClick: toXlsx }]} />
 */
const MenuButton: React.FC<MenuButtonProps> = ({
  label,
  icon,
  items,
  children,
  variant = 'secondary',
  size = 'medium',
  disabled,
  placement = 'bottom-start',
  hideChevron = false,
  className,
  'aria-label': ariaLabel,
  title,
  tabIndex,
}) => {
  const [open, setOpen] = useState(false)
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      placement={placement}
      role={items ? 'menu' : 'dialog'}
      unstyled={!!items}
      className={
        items ? 'rounded-control border border-border bg-surface-raised shadow-overlay' : undefined
      }
      content={(close) =>
        items ? (
          <MenuList items={items} close={close}></MenuList>
        ) : typeof children == 'function' ? (
          children(close)
        ) : (
          children
        )
      }
    >
      <Button
        variant={variant}
        size={size}
        icon={icon}
        disabled={disabled}
        className={className}
        aria-expanded={open}
        aria-label={ariaLabel}
        title={title}
        tabIndex={tabIndex}
        aria-haspopup={items ? 'menu' : 'dialog'}
      >
        {label}
        {!hideChevron && (
          <span className={cx('-mr-1 transition-transform', open && 'rotate-180')}>{chevron}</span>
        )}
      </Button>
    </Popover>
  )
}

export default MenuButton
