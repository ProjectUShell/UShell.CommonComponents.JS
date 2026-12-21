import React from 'react'
import Card from '../controls/Card'
import { Skeleton } from '../controls/LayoutBits'
import { cx } from '../controls/controlStyles'
import { ChartFormat, formatChartValue, formatCompactValue } from './chartModel'

export interface StatTileProps {
  /** what is measured */
  label: React.ReactNode
  /** a number is formatted with `format`; text is shown as it is */
  value: number | string | null | undefined
  format?: ChartFormat
  /** 1,284,000 -> 1.3M (default true); the full value is shown as tooltip */
  compact?: boolean
  /** change against the period named in `deltaLabel` */
  delta?: number
  /** format of the change (default percent: 0.05 = 5 %) */
  deltaFormat?: ChartFormat
  /** e.g. "vs. last month" */
  deltaLabel?: React.ReactNode
  /** is a rise good? (default true); false e.g. for costs; 'neutral': no rating */
  upIsGood?: boolean | 'neutral'
  /** values of the last periods for a small line */
  trend?: (number | null)[]
  icon?: React.ReactNode
  loading?: boolean
  /** message instead of the value */
  error?: React.ReactNode
  onClick?: () => void
  className?: string
}

const Sparkline: React.FC<{ values: (number | null)[] }> = ({ values }) => {
  const points = values
    .map((v, i) => ({ v, i }))
    .filter((p): p is { v: number; i: number } => typeof p.v == 'number' && Number.isFinite(p.v))
  if (points.length < 2) return null
  const all: number[] = points.map((p) => p.v)
  const min: number = Math.min(...all)
  const range: number = Math.max(...all) - min
  const x = (i: number): number => 4 + (i / (values.length - 1)) * 88
  const y = (v: number): number => (range == 0 ? 14 : 24 - ((v - min) / range) * 20)
  const last = points[points.length - 1]
  return (
    <svg viewBox='0 0 96 28' className='h-7 w-24 shrink-0' aria-hidden='true'>
      <polyline
        points={points.map((p) => `${x(p.i)},${y(p.v)}`).join(' ')}
        fill='none'
        stroke='var(--us-border-strong)'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <circle cx={x(last.i)} cy={y(last.v)} r='3.5' fill='var(--us-primary)' />
    </svg>
  )
}

/**
 * One key figure, optionally with its change and a small trend line.
 * @example <StatTile label='Open orders' value={128} delta={0.12} deltaLabel='vs. last month' />
 */
const StatTile: React.FC<StatTileProps> = ({
  label,
  value,
  format,
  compact = true,
  delta,
  deltaFormat = { type: 'percent' },
  deltaLabel,
  upIsGood = true,
  trend,
  icon,
  loading,
  error,
  onClick,
  className,
}) => {
  const full: string = typeof value == 'number' ? formatChartValue(value, format) : (value ?? '')
  const shown: string =
    typeof value == 'number' && compact ? formatCompactValue(value, format) : full
  const rated: boolean = !!delta && upIsGood !== 'neutral'
  const good: boolean = rated && delta! > 0 === upIsGood
  return (
    <Card className={className} onClick={onClick}>
      <div className='flex min-w-0 flex-col gap-1' aria-busy={loading || undefined}>
        <div className='flex items-center gap-2 text-sm text-fg-muted'>
          {icon}
          <span className='min-w-0 truncate'>{label}</span>
        </div>
        {error ? (
          <div role='alert' className='text-sm text-danger'>
            {error}
          </div>
        ) : loading && (value === null || value === undefined) ? (
          <Skeleton variant='rect' width={96} height={32} />
        ) : (
          <div className={cx('flex items-end justify-between gap-3', loading && 'opacity-60')}>
            <span
              className='min-w-0 truncate text-2xl font-semibold'
              title={full != shown ? full : undefined}
            >
              {shown || '-'}
            </span>
            {trend && <Sparkline values={trend} />}
          </div>
        )}
        {!error && delta !== undefined && (
          <div className='text-xs text-fg-muted'>
            <span className={cx('font-semibold', rated && (good ? 'text-success' : 'text-danger'))}>
              <span aria-hidden='true'>{delta > 0 ? '▲ ' : delta < 0 ? '▼ ' : ''}</span>
              {delta > 0 ? '+' : ''}
              {formatChartValue(delta, deltaFormat)}
            </span>{' '}
            {deltaLabel}
          </div>
        )}
      </div>
    </Card>
  )
}

export default StatTile
