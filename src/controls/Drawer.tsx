import React, { useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cx } from './controlStyles'
import { useModalLayer } from './modalLayer'
import { CloseIcon } from './statusIcons'

export type DrawerSize = 'small' | 'medium' | 'large'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  /** action row at the bottom */
  footer?: React.ReactNode
  /** default 'right' */
  placement?: 'left' | 'right'
  /** small 20rem, medium 30rem (default), large 45rem; always at most the viewport width */
  size?: DrawerSize
  /**
   * default true. false: no close button, Escape and backdrop do not close - the drawer is closed by
   * its own actions only (e.g. a form with unsaved input: Save / Discard in the footer)
   */
  dismissible?: boolean
  /** default true */
  closeOnBackdrop?: boolean
  initialFocusRef?: React.RefObject<HTMLElement | null>
  className?: string
  bodyClassName?: string
}

const sizeClassNames: { [s in DrawerSize]: string } = {
  small: 'w-[min(20rem,100vw)]',
  medium: 'w-[min(30rem,100vw)]',
  large: 'w-[min(45rem,100vw)]',
}

/**
 * Side panel over the page: details, filters or a form next to a list, without leaving it.
 * Behaves like a Dialog (focus, Escape, backdrop) but keeps the context visible.
 *
 * @example
 * <Drawer open={!!selected} onClose={() => setSelected(null)} title={selected?.name}>...</Drawer>
 */
const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  placement = 'right',
  size = 'medium',
  closeOnBackdrop = true,
  dismissible = true,
  initialFocusRef,
  className,
  bodyClassName,
}) => {
  const id: string = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  useModalLayer({ open, panelRef, onEscape: dismissible ? onClose : undefined, initialFocusRef })

  if (!open || typeof document == 'undefined') return null
  const titleId: string = id + '-title'
  const descriptionId: string = id + '-description'

  return createPortal(
    <div
      ref={backdropRef}
      className={cx(
        'fixed inset-0 z-[9000] flex bg-overlay whitespace-normal',
        placement == 'right' ? 'justify-end' : 'justify-start',
      )}
      onMouseDown={(e) => {
        if (e.target === backdropRef.current && closeOnBackdrop && dismissible) onClose()
      }}
    >
      <div
        ref={panelRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cx(
          'flex h-full flex-col border-border bg-surface-raised text-fg shadow-overlay outline-none',
          placement == 'right' ? 'border-l' : 'border-r',
          sizeClassNames[size],
          className,
        )}
      >
        <div className='flex shrink-0 items-start gap-3 border-b border-border px-panel py-3'>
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
          {dismissible && (
            <button
              type='button'
              aria-label='Close'
              className='-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg focus-visible:ushell-focus'
              onClick={onClose}
            >
              <CloseIcon></CloseIcon>
            </button>
          )}
        </div>
        <div className={cx('min-h-0 grow overflow-auto', bodyClassName ?? 'p-panel')}>
          {children}
        </div>
        {footer && (
          <div className='flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border px-panel py-3'>
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export default Drawer
