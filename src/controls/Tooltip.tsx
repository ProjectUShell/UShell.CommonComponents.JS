import React, {
  cloneElement,
  isValidElement,
  ReactElement,
  ReactNode,
  RefObject,
  useEffect,
  useState,
} from 'react'
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  Placement,
  safePolygon,
  shift,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useMergeRefs,
  useRole,
} from '@floating-ui/react'
import { cx } from './controlStyles'

export type TooltipPlacement =
  'top' | 'top-start' | 'top-end' | 'right' | 'bottom' | 'bottom-start' | 'bottom-end' | 'left'

export interface TooltipProps {
  /** what the tooltip shows; strings keep their line breaks */
  content?: ReactNode | string
  /** the trigger element (wrapper mode): one element that can hold a ref, e.g. a button */
  children?: ReactNode
  /** alternative trigger: an element held by a ref (reference mode) */
  reference?: RefObject<HTMLElement>
  /**
   * @deprecated legacy mode of the former id-based Tooltip: the trigger is the element with this id
   * and `children` is the content. Use `content` + a wrapped trigger instead.
   */
  targetId?: string
  placement?: TooltipPlacement
  /** delay before showing in ms (default 400) */
  delay?: number
  /** keeps the tooltip open while the pointer is on it (for links or buttons inside) */
  interactive?: boolean
  maxWidth?: string | number
  disabled?: boolean
  className?: string
}

/**
 * Tooltip for short explanations of a control. Opens on hover (after a delay) and on keyboard
 * focus, closes on Escape. Positioned with @floating-ui (flips and shifts at the viewport edge).
 *
 * @example
 * <Tooltip content='Export as CSV'><IconButton ... /></Tooltip>
 */
const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  reference,
  targetId,
  placement = 'top',
  delay,
  interactive = false,
  maxWidth = 'min(70vw, 600px)',
  disabled = false,
  className,
}) => {
  const legacyIdMode: boolean = !!targetId
  const tooltipContent: ReactNode = legacyIdMode ? children : content
  const externalMode: boolean = legacyIdMode || !!reference
  const [open, setOpen] = useState(false)

  const { refs, floatingStyles, context } = useFloating({
    open: open && !disabled,
    onOpenChange: setOpen,
    placement: placement as Placement,
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
  })
  const hover = useHover(context, {
    enabled: !disabled,
    delay: { open: delay ?? (legacyIdMode ? 500 : 400), close: interactive ? 100 : 0 },
    handleClose: interactive ? safePolygon() : null,
  })
  const focus = useFocus(context, { enabled: !disabled })
  const dismiss = useDismiss(context)
  const role = useRole(context, { role: 'tooltip' })
  const { getReferenceProps, getFloatingProps } = useInteractions([hover, focus, dismiss, role])

  // external trigger (ref or id): position against it; the interaction hooks attach their listeners
  // through the reference props, so here they are wired by hand
  useEffect(() => {
    if (!externalMode) return
    const element: HTMLElement | null = targetId
      ? document.getElementById(targetId)
      : (reference?.current ?? null)
    if (!element) return
    refs.setReference(element)
    let timer: ReturnType<typeof setTimeout> | null = null
    const openDelay: number = delay ?? (legacyIdMode ? 500 : 400)
    const show = () => {
      if (timer) return
      timer = setTimeout(() => {
        timer = null
        setOpen(true)
      }, openDelay)
    }
    const hide = (e: Event) => {
      const related = (e as MouseEvent).relatedTarget as Node | null
      if (related && element.contains(related)) return
      if (timer) clearTimeout(timer)
      timer = null
      setOpen(false)
    }
    const showNow = () => setOpen(true)
    const hideNow = () => setOpen(false)
    element.addEventListener('mouseover', show)
    element.addEventListener('mouseout', hide)
    element.addEventListener('focusin', showNow)
    element.addEventListener('focusout', hideNow)
    return () => {
      element.removeEventListener('mouseover', show)
      element.removeEventListener('mouseout', hide)
      element.removeEventListener('focusin', showNow)
      element.removeEventListener('focusout', hideNow)
      if (timer) clearTimeout(timer)
    }
  }, [externalMode, targetId, reference, delay, legacyIdMode, refs])

  const childRef = isValidElement(children) ? (children as any).ref : undefined
  const mergedRef = useMergeRefs([refs.setReference, childRef])

  const floating =
    open &&
    !disabled &&
    tooltipContent !== undefined &&
    tooltipContent !== null &&
    tooltipContent !== '' ? (
      <FloatingPortal>
        <div
          ref={refs.setFloating}
          style={{ ...floatingStyles, maxWidth }}
          className={cx(
            'z-[10000] rounded-control border border-border bg-surface-raised px-2 py-1 text-xs text-fg shadow-overlay',
            typeof tooltipContent == 'string' && 'whitespace-pre-wrap',
            className,
          )}
          {...getFloatingProps({
            onClick: (e: React.MouseEvent) => e.stopPropagation(),
            onContextMenu: (e: React.MouseEvent) => e.stopPropagation(),
          })}
        >
          {tooltipContent}
        </div>
      </FloatingPortal>
    ) : null

  if (externalMode) return floating
  if (!isValidElement(children)) {
    // plain text or several elements: wrap them so they can be the trigger
    return (
      <>
        <span ref={refs.setReference} className='inline-flex' {...getReferenceProps()}>
          {children}
        </span>
        {floating}
      </>
    )
  }
  return (
    <>
      {cloneElement(
        children as ReactElement,
        getReferenceProps({ ref: mergedRef, ...(children as any).props }),
      )}
      {floating}
    </>
  )
}

export default Tooltip
