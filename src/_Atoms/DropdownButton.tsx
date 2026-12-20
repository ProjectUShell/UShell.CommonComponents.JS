import React, { useEffect, useState } from 'react'
import Popover from '../controls/Popover'

/**
 * @deprecated use `MenuButton` (menu entries or panel content with a styled button) or `Popover`
 * (any trigger element). Kept as compatible shell: same props, now positioned with @floating-ui
 * (the offsets are no longer needed and ignored).
 */
const DropdownButton: React.FC<{
  buttonContent: string | React.JSX.Element
  /** @deprecated ignored */
  topOffset?: number
  /** @deprecated ignored */
  rightOffset?: number
  /** @deprecated ignored */
  leftOffset?: number
  children: any
  /** opens/closes the panel from outside (a new object triggers the change) */
  initialOpen?: { o: boolean }
  className?: string
}> = ({ buttonContent, children, initialOpen, className }) => {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(initialOpen ? initialOpen.o : false)
  }, [initialOpen])

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      unstyled
      focusPanel={false}
      className='shadow-overlay'
      content={children}
    >
      <button
        type='button'
        className={`relative rounded-md p-0 focus-visible:ushell-focus ${className ?? ''}`}
      >
        {buttonContent}
      </button>
    </Popover>
  )
}

export default DropdownButton
