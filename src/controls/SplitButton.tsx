import React, { useState } from 'react'
import Button, { ButtonVariant } from './Button'
import { ControlSize, cx } from './controlStyles'
import { MenuItem, MenuList } from './MenuButton'
import Popover from './Popover'

export interface SplitButtonProps {
  /** text of the main action */
  label: React.ReactNode
  /** the main action */
  onClick: () => void
  /** further, related actions in the menu of the arrow part */
  items: MenuItem[]
  icon?: React.ReactNode
  variant?: ButtonVariant
  size?: ControlSize
  disabled?: boolean
  /** accessible name of the arrow part (default 'More options') */
  menuLabel?: string
  className?: string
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

/**
 * A main action plus related variants in a menu, e.g. "Save" + "Save as copy".
 *
 * @example
 * <SplitButton variant='primary' label='Save' onClick={save}
 *   items={[{ label: 'Save and close', onClick: saveAndClose }]} />
 */
const SplitButton: React.FC<SplitButtonProps> = ({
  label,
  onClick,
  items,
  icon,
  variant = 'secondary',
  size = 'medium',
  disabled,
  menuLabel = 'More options',
  className,
}) => {
  const [open, setOpen] = useState(false)
  const separator: string =
    variant == 'secondary'
      ? ''
      : 'border-l border-l-[color-mix(in_oklab,currentColor_35%,transparent)]'
  return (
    <div className={cx('inline-flex', className)} role='group'>
      <Button
        variant={variant}
        size={size}
        icon={icon}
        disabled={disabled}
        onClick={onClick}
        className={cx(items.length > 0 && 'rounded-r-none')}
      >
        {label}
      </Button>
      {items.length > 0 && (
        <Popover
          open={open}
          onOpenChange={setOpen}
          placement='bottom-end'
          role='menu'
          unstyled
          className='rounded-control border border-border bg-surface-raised shadow-overlay'
          content={(close) => <MenuList items={items} close={close}></MenuList>}
        >
          <Button
            variant={variant}
            size={size}
            disabled={disabled}
            aria-label={menuLabel}
            aria-haspopup='menu'
            aria-expanded={open}
            className={cx('-ml-px rounded-l-none !px-1.5', separator)}
          >
            {chevron}
          </Button>
        </Popover>
      )}
    </div>
  )
}

export default SplitButton
