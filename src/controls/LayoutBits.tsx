import React from 'react'
import { cx } from './controlStyles'

// ------------------------------------------------------------------------------------- Divider

export interface DividerProps {
  /** 'horizontal' (default) or 'vertical' (inside a flex row) */
  orientation?: 'horizontal' | 'vertical'
  /** text in the line, e.g. "or" or a section name */
  label?: React.ReactNode
  labelPosition?: 'start' | 'center'
  variant?: 'solid' | 'dashed'
  /** space around the line */
  spacing?: 'none' | 'small' | 'medium' | 'large'
  className?: string
}

const spacingY = { none: '', small: 'my-2', medium: 'my-4', large: 'my-6' }
const spacingX = { none: '', small: 'mx-1', medium: 'mx-2', large: 'mx-4' }

/**
 * Separating line between sections or groups of buttons.
 *
 * @example
 * <Divider label='Bank account' labelPosition='start' />
 */
export const Divider: React.FC<DividerProps> = ({
  orientation = 'horizontal',
  label,
  labelPosition = 'center',
  variant = 'solid',
  spacing = 'medium',
  className,
}) => {
  const style: string = variant == 'dashed' ? 'border-dashed' : 'border-solid'
  if (orientation == 'vertical') {
    return (
      <div
        role='separator'
        aria-orientation='vertical'
        className={cx(
          'w-0 self-stretch border-l border-border',
          style,
          spacingX[spacing],
          className,
        )}
      ></div>
    )
  }
  if (!label) {
    return (
      <hr
        className={cx(
          'w-full border-0 border-t border-border',
          style,
          spacingY[spacing],
          className,
        )}
      />
    )
  }
  return (
    <div
      role='separator'
      className={cx('flex w-full items-center gap-3', spacingY[spacing], className)}
    >
      {labelPosition == 'center' && (
        <span className={cx('grow border-t border-border', style)}></span>
      )}
      <span className='shrink-0 text-xs font-medium text-fg-muted'>{label}</span>
      <span className={cx('grow border-t border-border', style)}></span>
    </div>
  )
}

// ---------------------------------------------------------------------------------- EmptyState

export type EmptyStateKind = 'empty' | 'search' | 'error' | 'noAccess' | 'done'

export interface EmptyStateProps {
  title: React.ReactNode
  description?: React.ReactNode
  /** own icon or illustration (replaces the icon of the kind) */
  icon?: React.ReactNode
  /** picks a default icon: no data yet, no search results, error, no permission, all done */
  kind?: EmptyStateKind
  /** buttons, e.g. "Create first contract" */
  actions?: React.ReactNode
  size?: 'small' | 'medium' | 'large'
  /** draws a dashed frame (e.g. as drop zone or inside a card) */
  bordered?: boolean
  className?: string
}

const kindPaths: { [k in EmptyStateKind]: string } = {
  empty: 'M4 7h16v12H4zM4 7l2-3h12l2 3M9 12h6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5M8.5 11h5',
  error: 'M12 3 2 21h20zM12 10v5M12 18h.01',
  noAccess: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  done: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6',
}

/**
 * Placeholder for a list, table or panel without content - says why it is empty and what to do.
 *
 * @example
 * <EmptyState kind='search' title='No contracts found' description='Check the filter.' actions={<Button>Reset filter</Button>} />
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  kind = 'empty',
  actions,
  size = 'medium',
  bordered = false,
  className,
}) => (
  <div
    className={cx(
      'flex flex-col items-center justify-center text-center',
      size == 'small' && 'gap-1 px-3 py-4',
      size == 'medium' && 'gap-2 px-6 py-10',
      size == 'large' && 'gap-3 px-8 py-16',
      bordered && 'rounded-panel border border-dashed border-border-strong',
      className,
    )}
  >
    <span
      className={cx(
        'flex items-center justify-center rounded-full',
        kind == 'error'
          ? 'bg-danger-subtle text-danger'
          : kind == 'done'
            ? 'bg-success-subtle text-success'
            : 'bg-surface-sunken text-fg-muted',
        size == 'small' ? 'mb-1 h-8 w-8' : size == 'medium' ? 'mb-2 h-12 w-12' : 'mb-3 h-16 w-16',
      )}
      aria-hidden='true'
    >
      {icon ?? (
        <svg
          viewBox='0 0 24 24'
          className={size == 'small' ? 'h-4 w-4' : size == 'medium' ? 'h-6 w-6' : 'h-8 w-8'}
          fill='none'
          stroke='currentColor'
          strokeWidth={1.6}
          strokeLinecap='round'
          strokeLinejoin='round'
        >
          <path d={kindPaths[kind]} />
        </svg>
      )}
    </span>
    <p className={cx('m-0 font-semibold text-fg', size == 'large' ? 'text-lg' : 'text-sm')}>
      {title}
    </p>
    {description && <p className='m-0 max-w-md text-sm text-fg-muted'>{description}</p>}
    {actions && (
      <div className='mt-2 flex flex-wrap items-center justify-center gap-2'>{actions}</div>
    )}
  </div>
)

// ------------------------------------------------------------------------------------ Skeleton

export interface SkeletonProps {
  /** 'text' (default): lines; 'rect': a block; 'circle': e.g. an avatar */
  variant?: 'text' | 'rect' | 'circle'
  /** number of text lines (the last one is shorter) */
  lines?: number
  width?: number | string
  height?: number | string
  animated?: boolean
  className?: string
}

const cssSize = (v: number | string | undefined) => (typeof v == 'number' ? v + 'px' : v)

/**
 * Grey placeholder while content loads (keeps the layout stable). Decorative: mark the loading
 * region with aria-busy and give screen readers a text (e.g. a Spinner label).
 *
 * @example
 * <Skeleton variant='circle' width={40} /> <Skeleton lines={3} />
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  variant = 'text',
  lines = 1,
  width,
  height,
  animated = true,
  className,
}) => {
  const base: string = cx('block bg-surface-sunken', animated && 'animate-pulse')
  if (variant == 'circle') {
    const s = cssSize(width ?? height ?? 40)
    return (
      <span
        aria-hidden='true'
        className={cx(base, 'shrink-0 rounded-full', className)}
        style={{ width: s, height: s }}
      ></span>
    )
  }
  if (variant == 'rect') {
    return (
      <span
        aria-hidden='true'
        className={cx(base, 'rounded-control', className)}
        style={{ width: cssSize(width ?? '100%'), height: cssSize(height ?? 80) }}
      ></span>
    )
  }
  return (
    <span
      aria-hidden='true'
      className={cx('flex flex-col gap-2', className)}
      style={{ width: cssSize(width ?? '100%') }}
    >
      {Array.from({ length: Math.max(1, lines) }, (_, i) => (
        <span
          key={i}
          className={cx(base, 'rounded-sm')}
          style={{
            height: cssSize(height ?? '0.75rem'),
            width: lines > 1 && i == lines - 1 ? '60%' : '100%',
          }}
        ></span>
      ))}
    </span>
  )
}
