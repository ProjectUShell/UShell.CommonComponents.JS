import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { cx } from './controlStyles'
import ResizeHandle from './ResizeHandle'
import { loadJson, saveJson } from '../_Utilities/SafeStorage'

export type PaneSize = number | `${number}%`

export interface SplitPaneProps {
  /** exactly two panes: [start, end] */
  children: [React.ReactNode, React.ReactNode]
  /** 'horizontal' (default): side by side; 'vertical': one above the other */
  orientation?: 'horizontal' | 'vertical'
  /** the pane whose size is set; the other one takes the rest (default 'start') */
  primary?: 'start' | 'end'
  /** size of the primary pane: px or percent of the container */
  size?: PaneSize
  defaultSize?: PaneSize
  onSizeChange?: (px: number) => void
  minSize?: PaneSize
  maxSize?: PaneSize
  /** the primary pane can be collapsed (Enter or double-click on the separator, or the button) */
  collapsible?: boolean
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** label of the collapsed bar */
  collapsedLabel?: string
  /** stores size and collapsed state in localStorage under this key */
  storageKey?: string
  /** name of the separator for screen readers (default 'Resize') */
  'aria-label'?: string
  disabled?: boolean
  className?: string
  /** classes of the primary / secondary pane */
  primaryClassName?: string
  secondaryClassName?: string
}

function toPx(size: PaneSize | undefined, total: number, fallback: number): number {
  if (size === undefined) return fallback
  if (typeof size == 'number') return size
  const p: number = parseFloat(size)
  return isNaN(p) ? fallback : (total * p) / 100
}

const Chevron: React.FC<{ direction: 'left' | 'right' | 'up' | 'down' }> = ({ direction }) => {
  const rotate = { right: '', down: 'rotate-90', left: 'rotate-180', up: '-rotate-90' }[direction]
  return (
    <svg
      viewBox='0 0 16 16'
      aria-hidden='true'
      className={cx('h-3.5 w-3.5', rotate)}
      fill='none'
      stroke='currentColor'
      strokeWidth={2}
    >
      <path d='M6 3.5 10.5 8 6 12.5' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  )
}

/**
 * Two panes with a separator that can be moved with the mouse or the keyboard - master/detail,
 * navigation + content, editor + preview. Optional collapsing and stored size.
 *
 * @example
 * <SplitPane defaultSize='30%' minSize={200} collapsible storageKey='customers.split'>
 *   <CustomerList />
 *   <CustomerDetails />
 * </SplitPane>
 */
const SplitPane: React.FC<SplitPaneProps> = ({
  children,
  orientation = 'horizontal',
  primary = 'start',
  size,
  defaultSize = '30%',
  onSizeChange,
  minSize = 120,
  maxSize = '80%',
  collapsible = false,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  collapsedLabel,
  storageKey,
  'aria-label': ariaLabel = 'Resize',
  disabled = false,
  className,
  primaryClassName,
  secondaryClassName,
}) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const paneId: string = useId()
  const horizontal: boolean = orientation == 'horizontal'
  const stored = useRef(
    storageKey ? loadJson<{ size?: number; collapsed?: boolean }>(storageKey, {}) : {},
  )

  const [total, setTotal] = useState<number>(0)
  const [innerSize, setInnerSize] = useState<number | null>(stored.current?.size ?? null)
  const [innerCollapsed, setInnerCollapsed] = useState<boolean>(
    stored.current?.collapsed ?? defaultCollapsed,
  )
  const isCollapsed: boolean = collapsible && (collapsed ?? innerCollapsed)

  // measure the container (percent sizes and limits depend on it)
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const measure = () => setTotal(horizontal ? el.clientWidth : el.clientHeight)
    measure()
    if (typeof ResizeObserver == 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [horizontal])

  const min: number = toPx(minSize, total, 120)
  const max: number = Math.max(
    min,
    total > 0 ? Math.min(toPx(maxSize, total, total), total - 40) : toPx(maxSize, 0, 100000),
  )
  const current: number = Math.max(
    min,
    Math.min(
      max,
      size !== undefined ? toPx(size, total, 240) : (innerSize ?? toPx(defaultSize, total, 240)),
    ),
  )

  useEffect(() => {
    if (storageKey)
      saveJson(storageKey, { size: innerSize ?? undefined, collapsed: innerCollapsed })
  }, [storageKey, innerSize, innerCollapsed])

  function resize(px: number) {
    if (size === undefined) setInnerSize(px)
    onSizeChange?.(px)
  }

  function setCollapsed(next: boolean) {
    if (collapsed === undefined) setInnerCollapsed(next)
    onCollapsedChange?.(next)
  }

  const [startPane, endPane] = children
  const primaryPane: React.ReactNode = primary == 'start' ? startPane : endPane
  const secondaryPane: React.ReactNode = primary == 'start' ? endPane : startPane
  const invert: boolean = primary == 'end'
  const expandDirection = horizontal ? (invert ? 'left' : 'right') : invert ? 'up' : 'down'

  const primaryEl = (
    <div
      id={paneId}
      key='primary'
      hidden={isCollapsed}
      className={cx('min-h-0 min-w-0 shrink-0 overflow-auto', primaryClassName)}
      style={
        horizontal
          ? { width: total > 0 ? current : toCssSize(size ?? defaultSize) }
          : { height: total > 0 ? current : toCssSize(size ?? defaultSize) }
      }
    >
      {primaryPane}
    </div>
  )

  const collapsedBar = isCollapsed && (
    <button
      key='bar'
      type='button'
      aria-controls={paneId}
      aria-expanded={false}
      title={collapsedLabel ? `Show ${collapsedLabel}` : 'Expand'}
      aria-label={collapsedLabel ? `Show ${collapsedLabel}` : 'Expand'}
      onClick={() => setCollapsed(false)}
      className={cx(
        'flex shrink-0 items-center justify-center gap-2 bg-surface-sunken text-fg-muted outline-none hover:bg-hover hover:text-fg focus-visible:ushell-focus',
        horizontal ? 'w-6 flex-col py-2' : 'h-6 px-2',
        horizontal
          ? invert
            ? 'border-l border-border'
            : 'border-r border-border'
          : invert
            ? 'border-t border-border'
            : 'border-b border-border',
      )}
    >
      <Chevron direction={expandDirection} />
      {collapsedLabel && (
        <span
          className={cx('text-xs whitespace-nowrap', horizontal && '[writing-mode:vertical-rl]')}
        >
          {collapsedLabel}
        </span>
      )}
    </button>
  )

  const handle = !isCollapsed && (
    <ResizeHandle
      key='handle'
      orientation={horizontal ? 'vertical' : 'horizontal'}
      size={current}
      min={min}
      max={max}
      invert={invert}
      onResize={resize}
      onToggle={collapsible ? () => setCollapsed(true) : undefined}
      controls={paneId}
      aria-label={ariaLabel}
      disabled={disabled}
    />
  )

  const secondaryEl = (
    <div key='secondary' className={cx('min-h-0 min-w-0 grow overflow-auto', secondaryClassName)}>
      {secondaryPane}
    </div>
  )

  return (
    <div
      ref={rootRef}
      className={cx(
        'flex h-full w-full min-h-0 min-w-0',
        horizontal ? 'flex-row' : 'flex-col',
        className,
      )}
    >
      {invert
        ? [secondaryEl, handle, collapsedBar, primaryEl]
        : [primaryEl, collapsedBar, handle, secondaryEl]}
    </div>
  )
}

function toCssSize(size: PaneSize): string {
  return typeof size == 'number' ? size + 'px' : size
}

export default SplitPane
