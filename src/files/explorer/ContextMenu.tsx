import React from 'react'
import {
  FloatingFocusManager,
  FloatingPortal,
  flip,
  shift,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react'
import { MenuItem, MenuList } from '../../controls/MenuButton'

export interface ContextMenuState {
  x: number
  y: number
  items: MenuItem[]
}

/** The menu of a right click (or the menu key) at a position of the window. */
const ContextMenu: React.FC<ContextMenuState & { label: string; onClose: () => void }> = (
  props,
) => {
  const { x, y, items, label, onClose } = props
  const { refs, floatingStyles, context } = useFloating({
    open: true,
    onOpenChange: (open) => !open && onClose(),
    placement: 'bottom-start',
    strategy: 'fixed',
    middleware: [flip({ padding: 8 }), shift({ padding: 8, crossAxis: true })],
  })
  React.useLayoutEffect(() => {
    const rect = { x, y, left: x, right: x, top: y, bottom: y, width: 0, height: 0 }
    refs.setPositionReference({ getBoundingClientRect: () => rect })
  }, [x, y, refs])
  const { getFloatingProps } = useInteractions([
    useDismiss(context, { ancestorScroll: true }),
    useRole(context, { role: 'menu' }),
  ])
  return (
    <FloatingPortal>
      <FloatingFocusManager context={context} modal={false}>
        <div
          ref={refs.setFloating}
          style={floatingStyles}
          aria-label={label}
          className='z-[10000] overflow-auto rounded-panel border border-border bg-surface-raised text-fg shadow-overlay outline-none'
          {...getFloatingProps()}
          onContextMenu={(e) => e.preventDefault()}
        >
          <MenuList items={items} close={onClose} />
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  )
}

export default ContextMenu
