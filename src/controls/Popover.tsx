import React, { cloneElement, isValidElement, ReactElement, useState } from 'react'
import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingPortal,
  offset,
  Placement,
  shift,
  size as sizeMiddleware,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useMergeRefs,
  useRole,
} from '@floating-ui/react'
import { cx } from './controlStyles'

export interface PopoverProps {
  /** the trigger: one element that can hold a ref (e.g. a Button); a click toggles the popover */
  children: ReactElement
  /** the panel content; a function gets `close` */
  content: React.ReactNode | ((close: () => void) => React.ReactNode)
  /** controlled open state */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultOpen?: boolean
  placement?: Placement
  /** 'dialog' (default) or 'menu' (sets the aria roles) */
  role?: 'dialog' | 'menu' | 'listbox'
  /** moves the focus into the panel when it opens (default true for dialogs) */
  focusPanel?: boolean
  /** returns the focus to the trigger when it closes (default true) */
  returnFocus?: boolean
  /** panel at least as wide as the trigger */
  matchTriggerWidth?: boolean
  /** removes padding, border and background of the panel (for own panel layouts) */
  unstyled?: boolean
  className?: string
}

/**
 * Floating panel opened by a click on its trigger: filters, column choosers, small forms, menus.
 * Closes on outside click and Escape, keeps the focus inside while open, flips at the viewport
 * edge and is rendered in a portal.
 *
 * @example
 * <Popover content={<ColumnChooser />}><Button icon={<Columns />}>Columns</Button></Popover>
 */
const Popover: React.FC<PopoverProps> = ({
  children,
  content,
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
  placement = 'bottom-start',
  role = 'dialog',
  focusPanel,
  returnFocus = true,
  matchTriggerWidth = false,
  unstyled = false,
  className,
}) => {
  const [ownOpen, setOwnOpen] = useState<boolean>(defaultOpen)
  const open: boolean = controlledOpen ?? ownOpen
  const setOpen = (o: boolean) => {
    if (controlledOpen === undefined) setOwnOpen(o)
    onOpenChange?.(o)
  }
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(4),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      sizeMiddleware({
        padding: 8,
        apply({ rects, availableHeight, elements }) {
          Object.assign(elements.floating.style, {
            maxHeight: Math.max(120, availableHeight) + 'px',
            minWidth: matchTriggerWidth ? rects.reference.width + 'px' : '',
          })
        },
      }),
    ],
  })
  const click = useClick(context)
  const dismiss = useDismiss(context)
  const ariaRole = useRole(context, { role })
  const { getReferenceProps, getFloatingProps } = useInteractions([click, dismiss, ariaRole])
  const childRef = isValidElement(children) ? (children as any).ref : undefined
  const mergedRef = useMergeRefs([refs.setReference, childRef])
  const close = () => setOpen(false)
  return (
    <>
      {cloneElement(children, getReferenceProps({ ref: mergedRef, ...(children.props as any) }))}
      {open && (
        <FloatingPortal>
          <FloatingFocusManager
            context={context}
            modal={false}
            initialFocus={(focusPanel ?? role == 'dialog') ? 0 : -1}
            returnFocus={returnFocus}
          >
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              className={cx(
                'z-[10000] overflow-auto text-fg',
                !unstyled &&
                  'rounded-panel border border-border bg-surface-raised p-2 shadow-overlay',
                className,
              )}
              {...getFloatingProps()}
            >
              {typeof content == 'function' ? content(close) : content}
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  )
}

export default Popover
