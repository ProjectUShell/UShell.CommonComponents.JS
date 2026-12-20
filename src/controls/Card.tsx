import React, { useId, useState } from 'react'
import { cx } from './controlStyles'

export interface CardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title' | 'onClick'> {
  title?: React.ReactNode
  /** smaller text under the title */
  description?: React.ReactNode
  icon?: React.ReactNode
  /** content right of the title (buttons, a menu, a badge) */
  actions?: React.ReactNode
  /** content at the bottom, separated by a line (e.g. buttons) */
  footer?: React.ReactNode
  /** content above the header without padding (image, chart) */
  media?: React.ReactNode
  /** 'outlined' (default): border; 'elevated': shadow; 'filled': sunken background without border */
  variant?: 'outlined' | 'elevated' | 'filled'
  /** padding of header, body and footer */
  padding?: 'none' | 'compact' | 'normal'
  /** makes the whole card clickable (do not combine with actions inside) */
  onClick?: (e: React.MouseEvent | React.KeyboardEvent) => void
  /** highlighted (e.g. the chosen option) */
  selected?: boolean
  disabled?: boolean
  /** the header opens / closes the body */
  collapsible?: boolean
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** heading level of the title (default 3) */
  headingLevel?: 2 | 3 | 4 | 5 | 6
  bodyClassName?: string
  children?: React.ReactNode
}

const paddings = {
  none: { x: '', y: '', gap: 'gap-2' },
  compact: { x: 'px-3', y: 'py-2', gap: 'gap-2' },
  normal: { x: 'px-panel', y: 'py-3', gap: 'gap-3' },
}

/**
 * Container for related content: a record summary, a KPI, a settings group, a choice.
 *
 * @example
 * <Card title='Contract' description='P-2026-0042' actions={<IconButton ... />} footer={<Button>Open</Button>}>
 *   ...
 * </Card>
 */
const Card: React.FC<CardProps> = ({
  title,
  description,
  icon,
  actions,
  footer,
  media,
  variant = 'outlined',
  padding = 'normal',
  onClick,
  selected = false,
  disabled = false,
  collapsible = false,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  headingLevel = 3,
  bodyClassName,
  className,
  children,
  ...rest
}) => {
  const bodyId: string = useId()
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed)
  const isCollapsed: boolean = collapsible && (collapsed ?? innerCollapsed)
  const p = paddings[padding]
  const interactive: boolean = !!onClick && !disabled
  const hasHeader: boolean = !!(title || description || icon || actions)
  const Heading = ('h' + headingLevel) as 'h3'

  function toggle() {
    if (collapsed === undefined) setInnerCollapsed(!isCollapsed)
    onCollapsedChange?.(!isCollapsed)
  }

  const titleBlock = (
    <span className='flex min-w-0 grow items-start gap-2'>
      {icon && <span className='mt-0.5 flex shrink-0 items-center text-fg-muted'>{icon}</span>}
      <span className='flex min-w-0 flex-col'>
        {title && <span className='truncate text-sm font-semibold text-fg'>{title}</span>}
        {description && <span className='text-sm text-fg-muted'>{description}</span>}
      </span>
    </span>
  )

  return (
    <section
      {...rest}
      role={interactive ? 'button' : rest.role}
      tabIndex={interactive ? 0 : rest.tabIndex}
      aria-pressed={interactive && selected ? true : undefined}
      aria-disabled={disabled || undefined}
      onClick={interactive ? onClick : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key == 'Enter' || e.key == ' ') {
                e.preventDefault()
                onClick!(e)
              }
              rest.onKeyDown?.(e)
            }
          : rest.onKeyDown
      }
      className={cx(
        'flex min-w-0 flex-col overflow-hidden rounded-panel text-fg',
        variant == 'outlined' && 'border border-border bg-surface',
        variant == 'elevated' && 'bg-surface-raised shadow-panel',
        variant == 'filled' && 'bg-surface-sunken',
        interactive &&
          'cursor-pointer outline-none transition-shadow hover:shadow-panel focus-visible:ushell-focus',
        interactive && variant == 'elevated' && 'hover:shadow-overlay',
        selected && 'ring-2 ring-primary',
        disabled && 'opacity-60',
        className,
      )}
    >
      {media && <div className='shrink-0'>{media}</div>}
      {hasHeader && (
        <div
          className={cx(
            'flex items-start',
            p.gap,
            p.x,
            p.y,
            !isCollapsed && !!(children || footer) && 'pb-0',
          )}
        >
          {collapsible ? (
            <Heading className='m-0 flex min-w-0 grow'>
              <button
                type='button'
                aria-expanded={!isCollapsed}
                aria-controls={bodyId}
                onClick={toggle}
                className='-m-1 flex min-w-0 grow items-start gap-2 rounded-control p-1 text-left outline-none hover:bg-hover focus-visible:ushell-focus'
              >
                <svg
                  viewBox='0 0 16 16'
                  aria-hidden='true'
                  className={cx(
                    'mt-0.5 h-4 w-4 shrink-0 text-fg-muted transition-transform',
                    !isCollapsed && 'rotate-90',
                  )}
                  fill='none'
                  stroke='currentColor'
                  strokeWidth={2}
                >
                  <path d='M6 3.5 10.5 8 6 12.5' strokeLinecap='round' strokeLinejoin='round' />
                </svg>
                {titleBlock}
              </button>
            </Heading>
          ) : (
            <Heading className='m-0 flex min-w-0 grow font-normal'>{titleBlock}</Heading>
          )}
          {actions && (
            <div
              className='-my-1 flex shrink-0 items-center gap-1'
              onClick={(e) => e.stopPropagation()}
            >
              {actions}
            </div>
          )}
        </div>
      )}
      {!isCollapsed && children !== undefined && children !== null && (
        <div id={bodyId} className={cx('min-w-0 grow text-sm', p.x, p.y, bodyClassName)}>
          {children}
        </div>
      )}
      {collapsible && isCollapsed && <div id={bodyId} hidden></div>}
      {!isCollapsed && footer && (
        <div
          className={cx('flex items-center justify-end border-t border-border', p.gap, p.x, p.y)}
        >
          {footer}
        </div>
      )}
    </section>
  )
}

export default Card
