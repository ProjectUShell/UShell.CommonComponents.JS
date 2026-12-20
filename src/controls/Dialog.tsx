import React, { useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import Button from './Button'
import { cx } from './controlStyles'
import { useModalLayer } from './modalLayer'
import { CloseIcon } from './statusIcons'

export type DialogSize = 'small' | 'medium' | 'large' | 'xlarge' | 'full' | 'auto'

/** result of the legacy button row (`buttons` / `onResult`) */
export type DialogResult = 'Ok' | 'Cancel'

export interface DialogProps {
  /** default true: a rendered dialog is open (as the legacy Modal/Dialog) */
  open?: boolean
  /** close request: close button, Escape and (closeOnBackdrop) a click on the backdrop */
  onClose?: () => void
  title?: React.ReactNode
  /** short text below the title */
  description?: React.ReactNode
  children?: React.ReactNode
  /** action row at the bottom, usually Buttons - the primary action last */
  footer?: React.ReactNode
  /** width preset; 'auto' fits the content (max 90vw) */
  size?: DialogSize
  /** default: true when onClose is set */
  dismissible?: boolean
  /** default true; set false for forms that would lose input */
  closeOnBackdrop?: boolean
  hideCloseButton?: boolean
  /** 'alertdialog' for confirmations that need an answer */
  role?: 'dialog' | 'alertdialog'
  /** element to focus first (default: first element with data-autofocus, else the dialog) */
  initialFocusRef?: React.RefObject<HTMLElement | null>
  /** classes of the panel (e.g. a background) */
  className?: string
  /** classes of the scrollable body (default padding) */
  bodyClassName?: string
  /** explicit width / height (CSS values) */
  width?: string
  height?: string
  /** @deprecated position: use size; kept for the legacy Modal/Dialog */
  top?: string
  /** @deprecated */
  bottom?: string
  /** @deprecated */
  left?: string
  /** @deprecated */
  right?: string
  /** @deprecated legacy button row: use footer */
  buttons?: DialogResult[]
  /** @deprecated legacy button row: use footer */
  onResult?: (result: DialogResult) => void
}

const sizeClassNames: { [s in DialogSize]: string } = {
  small: 'w-[min(26rem,calc(100vw-2rem))]',
  medium: 'w-[min(36rem,calc(100vw-2rem))]',
  large: 'w-[min(52rem,calc(100vw-2rem))]',
  xlarge: 'w-[min(72rem,calc(100vw-2rem))]',
  full: 'w-[calc(100vw-2rem)] h-[calc(100vh-2rem)]',
  auto: 'w-fit max-w-[calc(100vw-2rem)]',
}

function isSet(v: string | undefined): v is string {
  return v !== undefined && v !== null && v !== ''
}

/**
 * Modal dialog: a decision, a short form or details on top of the page. Focus moves into the
 * dialog and stays there, Escape closes it, the page behind does not scroll; lists and menus
 * opened inside still work (they render in portals).
 *
 * @example
 * <Dialog open={open} onClose={() => setOpen(false)} title='Edit employee'
 *   footer={<><Button onClick={close}>Cancel</Button><Button variant='primary' onClick={save}>Save</Button></>}>
 *   <FormField label='Name'><TextInput value={name} onChange={setName} /></FormField>
 * </Dialog>
 */
const Dialog: React.FC<DialogProps> = ({
  open = true,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'medium',
  dismissible,
  closeOnBackdrop = true,
  hideCloseButton = false,
  role = 'dialog',
  initialFocusRef,
  className,
  bodyClassName,
  width,
  height,
  top,
  bottom,
  left,
  right,
  buttons,
  onResult,
}) => {
  const id: string = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)

  // legacy button row: Escape answers 'Cancel' when that button exists
  const close: (() => void) | undefined =
    onClose ?? (onResult && buttons?.includes('Cancel') ? () => onResult('Cancel') : undefined)
  const canDismiss: boolean = (dismissible ?? true) && !!close

  useModalLayer({
    open,
    panelRef,
    onEscape: canDismiss ? close : undefined,
    initialFocusRef,
  })

  if (!open || typeof document == 'undefined') return null

  const legacyFooter: React.ReactNode =
    !footer && buttons && buttons.length > 0 ? (
      <>
        {buttons.map((b, i) => (
          <Button
            key={i}
            variant={b == 'Ok' ? 'primary' : 'secondary'}
            onClick={() => onResult?.(b)}
          >
            {b == 'Ok' ? 'OK' : b}
          </Button>
        ))}
      </>
    ) : null
  const footerContent: React.ReactNode = footer ?? legacyFooter

  const positioned: boolean = [top, bottom, left, right].some(isSet)
  const panelStyle: React.CSSProperties = {}
  if (isSet(width)) panelStyle.width = width
  if (isSet(height)) panelStyle.height = height
  if (positioned) {
    panelStyle.position = 'fixed'
    if (isSet(top)) panelStyle.top = top
    if (isSet(bottom)) panelStyle.bottom = bottom
    if (isSet(left)) panelStyle.left = left
    if (isSet(right)) panelStyle.right = right
    if (isSet(left) && isSet(right) && !isSet(width)) panelStyle.width = 'auto'
    if (isSet(top) && isSet(bottom) && !isSet(height)) panelStyle.height = 'auto'
  }

  const titleId: string = id + '-title'
  const descriptionId: string = id + '-description'
  const showClose: boolean = canDismiss && !hideCloseButton

  return createPortal(
    <div
      ref={backdropRef}
      className='UShell_Modal fixed inset-0 z-[9000] flex items-center justify-center bg-overlay p-4 whitespace-normal'
      onMouseDown={(e) => {
        // only a press on the backdrop itself (not in portals of inner lists/menus)
        if (e.target === backdropRef.current && canDismiss && closeOnBackdrop) close?.()
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal='true'
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        style={panelStyle}
        className={cx(
          'flex max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-panel border border-border bg-surface-raised text-fg shadow-overlay outline-none',
          !isSet(width) && !positioned && sizeClassNames[size],
          className,
        )}
      >
        {(title || showClose) && (
          <div className='flex shrink-0 items-start gap-3 px-panel pt-panel pb-2'>
            <div className='flex min-w-0 grow flex-col gap-1'>
              {title && (
                <h2 id={titleId} className='m-0 text-base font-semibold text-fg'>
                  {title}
                </h2>
              )}
              {description && (
                <p id={descriptionId} className='m-0 text-sm text-fg-muted'>
                  {description}
                </p>
              )}
            </div>
            {showClose && (
              <button
                type='button'
                aria-label='Close'
                className='-mt-1 -mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg focus-visible:ushell-focus'
                onClick={() => close?.()}
              >
                <CloseIcon></CloseIcon>
              </button>
            )}
          </div>
        )}
        <div className={cx('min-h-0 grow overflow-auto', bodyClassName ?? 'px-panel pb-panel')}>
          {children}
        </div>
        {footerContent && (
          <div className='flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-surface px-panel py-3'>
            {footerContent}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export default Dialog
