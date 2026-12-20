import { RefObject, useEffect, useRef } from 'react'

/*
 * Shared behaviour of modal layers (Dialog, Drawer):
 * - a stack of open layers: Escape closes only the top-most one
 * - focus moves into the layer, Tab cycles inside it and the focus returns to the opener on close
 * - the page behind does not scroll
 *
 * Deliberately no inert/aria-hidden on the rest of the page and no focus fight: lists, menus and
 * popovers opened from inside a dialog render in portals outside of it and must stay usable.
 */

const layerStack: number[] = []
let layerCounter = 0
let scrollLockCount = 0
let scrollLockPreviousOverflow = ''

function lockScroll() {
  if (scrollLockCount++ == 0) {
    scrollLockPreviousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
}

function unlockScroll() {
  if (--scrollLockCount == 0) document.body.style.overflow = scrollLockPreviousOverflow
}

const focusableSelector: string = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',')

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    (el) => !el.closest('[inert]') && el.getAttribute('aria-hidden') != 'true',
  )
}

export interface ModalLayerOptions {
  open: boolean
  panelRef: RefObject<HTMLElement | null>
  /** called on Escape when this is the top-most layer; undefined = Escape does nothing */
  onEscape?: () => void
  /** element to focus first; default: the first element with [data-autofocus], else the panel */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** default true */
  lockScroll?: boolean
}

export function useModalLayer({
  open,
  panelRef,
  onEscape,
  initialFocusRef,
  lockScroll: shouldLockScroll = true,
}: ModalLayerOptions) {
  const onEscapeRef = useRef(onEscape)
  onEscapeRef.current = onEscape

  useEffect(() => {
    if (!open) return
    const layerId: number = ++layerCounter
    layerStack.push(layerId)
    const opener: Element | null = document.activeElement
    if (shouldLockScroll) lockScroll()

    // initial focus (after the panel was rendered)
    const focusTimer = window.setTimeout(() => {
      const panel: HTMLElement | null = panelRef.current
      if (!panel || panel.contains(document.activeElement)) return
      const target: HTMLElement | null =
        initialFocusRef?.current ?? panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel
      target.focus({ preventScroll: true })
    }, 0)

    const isTopLayer = () => layerStack[layerStack.length - 1] === layerId

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isTopLayer()) return
      const panel: HTMLElement | null = panelRef.current
      if (!panel) return
      if (e.key == 'Escape') {
        // handled by an inner control (open select list, ...) or focus is in a popover outside
        if (e.defaultPrevented) return
        const active: Element | null = document.activeElement
        if (active && active != document.body && !panel.contains(active)) return
        if (onEscapeRef.current) {
          e.preventDefault()
          onEscapeRef.current()
        }
        return
      }
      if (e.key == 'Tab') {
        const active: Element | null = document.activeElement
        if (active && active != document.body && active != panel && !panel.contains(active)) return
        const focusables: HTMLElement[] = getFocusableElements(panel)
        if (focusables.length == 0) {
          e.preventDefault()
          panel.focus()
          return
        }
        const first: HTMLElement = focusables[0]
        const last: HTMLElement = focusables[focusables.length - 1]
        if (e.shiftKey && (active == first || active == panel)) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active == last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      const index: number = layerStack.lastIndexOf(layerId)
      if (index >= 0) layerStack.splice(index, 1)
      if (shouldLockScroll) unlockScroll()
      // focus back to the opener (if it still exists)
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
}
