import React, { cloneElement, isValidElement, useEffect, useRef } from 'react'
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  useFloating,
  useMergeRefs,
} from '@floating-ui/react'

type Placement =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end'
  | 'left-start'
  | 'left-end'
  | 'right-start'
  | 'right-end'

type AnchoredToastProps = {
  show: boolean
  message: React.ReactNode
  onHide: () => void
  autoHideMs?: number
  placement?: Placement
  gapPx?: number
  children: React.ReactElement
}

/**
 * Short message next to an element ("Copied"), hidden again after `autoHideMs`.
 * Positioned with @floating-ui (formerly tippy.js); same props.
 */
export function AnchoredToast({
  show,
  message,
  onHide,
  autoHideMs = 1100,
  placement = 'top',
  gapPx = 4,
  children,
}: AnchoredToastProps) {
  // onHide is usually an inline function: keep the latest one in a ref so a re-render does not restart the timer
  const onHideRef = useRef(onHide)
  onHideRef.current = onHide

  useEffect(() => {
    if (!show) return
    const timer = window.setTimeout(() => onHideRef.current(), autoHideMs)
    return () => window.clearTimeout(timer)
  }, [show, autoHideMs])

  const { refs, floatingStyles } = useFloating({
    open: show,
    placement,
    whileElementsMounted: autoUpdate,
    middleware: [offset(gapPx), flip({ padding: 8 }), shift({ padding: 8 })],
  })
  const childRef = isValidElement(children) ? (children as any).ref : undefined
  const mergedRef = useMergeRefs([refs.setReference, childRef])

  return (
    <>
      {isValidElement(children)
        ? cloneElement(children as React.ReactElement<any>, { ref: mergedRef })
        : children}
      {show && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            role='status'
            className='pointer-events-none z-[11000] rounded-control border border-border bg-surface-raised px-2 py-1 text-sm font-normal text-fg shadow-overlay select-none'
          >
            {message}
          </div>
        </FloatingPortal>
      )}
    </>
  )
}
