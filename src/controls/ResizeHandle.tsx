import React, { useRef, useState } from 'react'
import { cx } from './controlStyles'

export interface ResizeHandleProps {
  /** 'vertical': a vertical line between columns (drag left/right); 'horizontal': between rows */
  orientation: 'vertical' | 'horizontal'
  /** current size of the resized panel in px */
  size: number
  min: number
  max: number
  onResize: (size: number) => void
  /** the resized panel is after the handle (right / bottom): dragging towards it shrinks it */
  invert?: boolean
  /** Enter and double-click: e.g. collapse / expand the panel */
  onToggle?: () => void
  /** px per arrow key press (Shift: 4x) */
  step?: number
  /** id of the resized panel */
  controls?: string
  'aria-label': string
  disabled?: boolean
  className?: string
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

/**
 * Separator that resizes a panel with the mouse, touch or keyboard (WAI-ARIA window splitter).
 * Keyboard: arrows move it, Home/End go to the minimum/maximum, Enter toggles (if onToggle is set).
 */
const ResizeHandle: React.FC<ResizeHandleProps> = ({
  orientation,
  size,
  min,
  max,
  onResize,
  invert = false,
  onToggle,
  step = 16,
  controls,
  'aria-label': ariaLabel,
  disabled = false,
  className,
}) => {
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ pos: number; size: number } | null>(null)
  const vertical: boolean = orientation == 'vertical'

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (disabled || e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    start.current = { pos: vertical ? e.clientX : e.clientY, size }
    setDragging(true)
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!start.current) return
    const delta: number = (vertical ? e.clientX : e.clientY) - start.current.pos
    onResize(clamp(start.current.size + (invert ? -delta : delta), min, max))
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!start.current) return
    start.current = null
    setDragging(false)
    e.currentTarget.releasePointerCapture?.(e.pointerId)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (disabled) return
    const s: number = e.shiftKey ? step * 4 : step
    const grow: string = vertical
      ? invert
        ? 'ArrowLeft'
        : 'ArrowRight'
      : invert
        ? 'ArrowUp'
        : 'ArrowDown'
    const shrink: string = vertical
      ? invert
        ? 'ArrowRight'
        : 'ArrowLeft'
      : invert
        ? 'ArrowDown'
        : 'ArrowUp'
    let handled = true
    if (e.key == grow) onResize(clamp(size + s, min, max))
    else if (e.key == shrink) onResize(clamp(size - s, min, max))
    else if (e.key == 'Home') onResize(min)
    else if (e.key == 'End') onResize(max)
    else if (e.key == 'Enter' && onToggle) onToggle()
    else handled = false
    if (handled) e.preventDefault()
  }

  return (
    <div
      role='separator'
      tabIndex={disabled ? -1 : 0}
      aria-orientation={orientation}
      aria-label={ariaLabel}
      aria-controls={controls}
      aria-valuenow={Math.round(size)}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(max)}
      aria-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      onDoubleClick={onToggle}
      className={cx(
        'group relative z-10 flex shrink-0 touch-none items-center justify-center outline-none',
        vertical ? '-mx-1 w-2 cursor-col-resize self-stretch' : '-my-1 h-2 cursor-row-resize',
        disabled && 'cursor-default',
        className,
      )}
    >
      <span
        aria-hidden='true'
        className={cx(
          'transition-colors',
          vertical ? 'h-full w-px' : 'h-px w-full',
          dragging
            ? 'bg-primary'
            : 'bg-border group-hover:bg-primary group-focus-visible:bg-primary',
          vertical
            ? 'group-hover:w-0.5 group-focus-visible:w-0.5'
            : 'group-hover:h-0.5 group-focus-visible:h-0.5',
          dragging && (vertical ? 'w-0.5' : 'h-0.5'),
          disabled && 'group-hover:bg-border',
        )}
      ></span>
    </div>
  )
}

export default ResizeHandle
