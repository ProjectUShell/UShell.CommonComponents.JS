import React, { useId } from 'react'
import { cx } from './controlStyles'

export interface ProgressBarProps {
  /** current value; undefined = indeterminate (running, duration unknown) */
  value?: number
  /** default 100 */
  max?: number
  /** text above the bar (also the accessible name) */
  label?: React.ReactNode
  /** text below the bar, e.g. "312 of 1,250 records" */
  description?: React.ReactNode
  /** shows the percentage right of the label */
  showValue?: boolean
  /** default 'primary' */
  level?: 'primary' | 'success' | 'warning' | 'danger'
  /** default 'medium' */
  size?: 'small' | 'medium'
  /** accessible name without `label` */
  'aria-label'?: string
  className?: string
}

const barClassNames = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

/**
 * Progress of a longer operation (import, export, server command). Without a value it shows an
 * indeterminate animation.
 *
 * @example
 * <ProgressBar label='Importing' value={312} max={1250} showValue description='312 of 1,250 records' />
 */
const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  description,
  showValue = false,
  level = 'primary',
  size = 'medium',
  'aria-label': ariaLabel,
  className,
}) => {
  const id: string = useId()
  const indeterminate: boolean = value === undefined || value === null || Number.isNaN(value)
  const percent: number = indeterminate
    ? 0
    : Math.max(0, Math.min(100, (Number(value) / (max || 100)) * 100))
  return (
    <div className={cx('flex w-full flex-col gap-1', className)}>
      {(label || (showValue && !indeterminate)) && (
        <div className='flex items-baseline justify-between gap-2 text-sm'>
          {label && (
            <span id={id + '-label'} className='text-fg'>
              {label}
            </span>
          )}
          {showValue && !indeterminate && (
            <span className='text-fg-muted tabular-nums'>{Math.round(percent)}%</span>
          )}
        </div>
      )}
      <div
        role='progressbar'
        aria-labelledby={label ? id + '-label' : undefined}
        aria-label={label ? undefined : (ariaLabel ?? 'Progress')}
        aria-valuemin={indeterminate ? undefined : 0}
        aria-valuemax={indeterminate ? undefined : max}
        aria-valuenow={indeterminate ? undefined : Number(value)}
        aria-busy={indeterminate || undefined}
        className={cx(
          'relative w-full overflow-hidden rounded-full bg-surface-sunken',
          size == 'small' ? 'h-1' : 'h-1.5',
        )}
      >
        <div
          className={cx(
            'absolute inset-y-0 left-0 rounded-full',
            barClassNames[level],
            indeterminate
              ? 'w-2/5 animate-progress-indeterminate'
              : 'transition-[width] duration-300',
          )}
          style={indeterminate ? undefined : { width: percent + '%' }}
        ></div>
      </div>
      {description && <div className='text-xs text-fg-muted'>{description}</div>}
    </div>
  )
}

export default ProgressBar
