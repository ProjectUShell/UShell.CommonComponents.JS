import React, { useId, useState } from 'react'
import Button from '../controls/Button'
import IconButton from '../controls/IconButton'
import { EmptyState, Skeleton } from '../controls/LayoutBits'
import { cx } from '../controls/controlStyles'

const TableIcon = () => (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.25'
    aria-hidden='true'
  >
    <path d='M2 3h12v10H2zM2 6.5h12M2 9.75h12M6.5 6.5V13' />
  </svg>
)

/** props every chart has */
export interface ChartFrameProps {
  title?: React.ReactNode
  /** smaller text below the title: what is measured, the unit, the period */
  description?: React.ReactNode
  /** content right of the title (a menu, a select) */
  actions?: React.ReactNode
  /** height of the plot (default 280); '100%' fills the parent */
  height?: number | string
  /** first load: placeholder; when there is data already: the chart stays, dimmed */
  loading?: boolean
  /** message instead of the chart */
  error?: React.ReactNode
  onRetry?: () => void
  /** text without data (default "No data") */
  emptyText?: string
  /** small text below the chart: source, restrictions of the data */
  note?: React.ReactNode
  /** button that shows the values as a table (default true) - the accessible form of the chart, keep it */
  tableToggle?: boolean
  /** start with the table */
  defaultShowTable?: boolean
  /** accessible name (default: the title) */
  'aria-label'?: string
  className?: string
}

export interface LegendItem {
  key: string
  label: string
  color: string
  hidden?: boolean
  /** value behind the label (pie charts) */
  value?: string
}

/**
 * Legend: the mark carries the color, the text keeps the text color. With `onToggle` an entry hides /
 * shows its series.
 */
export const ChartLegend: React.FC<{
  items: LegendItem[]
  mark?: 'rect' | 'line'
  vertical?: boolean
  onToggle?: (key: string) => void
}> = ({ items, mark = 'rect', vertical, onToggle }) => (
  <ul
    aria-label='Legend'
    className={cx(
      'm-0 flex list-none gap-y-1 p-0 text-xs text-fg-muted',
      vertical ? 'min-w-0 flex-col' : 'flex-wrap gap-x-3',
    )}
  >
    {items.map((item) => {
      const content = (
        <>
          <span
            aria-hidden='true'
            className={cx(
              'inline-block shrink-0',
              mark == 'line' ? 'h-0.5 w-3.5' : 'h-2.5 w-2.5 rounded-[2px]',
            )}
            style={{ backgroundColor: item.color }}
          />
          <span className='min-w-0 truncate'>{item.label}</span>
          {item.value !== undefined && (
            <span className='ml-auto whitespace-nowrap pl-3 text-right text-fg tabular-nums'>
              {item.value}
            </span>
          )}
        </>
      )
      return (
        <li key={item.key} className='flex min-w-0 max-w-full'>
          {onToggle ? (
            <button
              type='button'
              aria-pressed={!item.hidden}
              title={item.hidden ? 'Show' : 'Hide'}
              onClick={() => onToggle(item.key)}
              className={cx(
                'flex min-w-0 cursor-pointer items-center gap-1.5 rounded-control border-0 bg-transparent px-1 py-0.5 text-fg-muted hover:bg-hover',
                item.hidden && 'line-through opacity-50',
              )}
            >
              {content}
            </button>
          ) : (
            <span className='flex w-full min-w-0 items-center gap-1.5 px-1 py-0.5'>{content}</span>
          )}
        </li>
      )
    })}
  </ul>
)

/** the tooltip panel: values lead, names follow */
export const ChartTooltipPanel: React.FC<{
  title?: string
  rows: { key: string; label: string; value: string; color?: string }[]
}> = ({ title, rows }) => (
  <div className='rounded-control border border-border bg-surface-raised px-3 py-2 text-xs text-fg shadow-overlay'>
    {title && <div className='mb-1 text-fg-muted'>{title}</div>}
    {rows.map((r) => (
      <div key={r.key} className='flex items-center gap-2 py-px'>
        <span
          aria-hidden='true'
          className='inline-block h-0.5 w-3 shrink-0'
          style={{ backgroundColor: r.color ?? 'transparent' }}
        />
        <strong className='font-semibold tabular-nums'>{r.value || '-'}</strong>
        <span className='text-fg-muted'>{r.label}</span>
      </div>
    ))}
  </div>
)

/** title, legend, states and the table view around a plot */
export const ChartFrame: React.FC<
  ChartFrameProps & {
    isEmpty: boolean
    legend?: React.ReactNode
    table: React.ReactNode
    /** name of the chart type, used when there is neither title nor aria-label */
    kindLabel: string
    children: React.ReactNode
  }
> = ({
  title,
  description,
  actions,
  height = 280,
  loading,
  error,
  onRetry,
  emptyText = 'No data',
  note,
  tableToggle = true,
  defaultShowTable = false,
  'aria-label': label,
  className,
  isEmpty,
  legend,
  table,
  kindLabel,
  children,
}) => {
  const [showTable, setShowTable] = useState(defaultShowTable)
  const titleId: string = useId()
  const fill: boolean = height === '100%'
  const hasPlot: boolean = !error && !isEmpty
  const toggle: boolean = tableToggle && hasPlot

  let body: React.ReactNode
  if (error) {
    body = (
      <div className='flex h-full items-center justify-center' role='alert'>
        <EmptyState
          kind='error'
          size='small'
          title='The data could not be loaded'
          description={error}
          actions={
            onRetry && (
              <Button size='small' onClick={onRetry}>
                Try again
              </Button>
            )
          }
        />
      </div>
    )
  } else if (isEmpty) {
    body = loading ? (
      <Skeleton variant='rect' width='100%' height='100%' />
    ) : (
      <div className='flex h-full items-center justify-center'>
        <EmptyState size='small' title={emptyText} />
      </div>
    )
  } else {
    body = showTable ? <div className='h-full overflow-auto'>{table}</div> : children
  }

  return (
    <figure
      aria-label={label ?? (title ? undefined : kindLabel)}
      aria-labelledby={!label && title ? titleId : undefined}
      aria-busy={loading || undefined}
      className={cx(
        'UShell_Chart m-0 flex min-w-0 flex-col gap-2 text-fg',
        fill && 'h-full w-full',
        className,
      )}
    >
      {(title || description || actions || toggle) && (
        <div className='flex items-start gap-2'>
          <div className='min-w-0 flex-1'>
            {title && (
              <div id={titleId} className='text-sm font-semibold'>
                {title}
              </div>
            )}
            {description && <div className='text-xs text-fg-muted'>{description}</div>}
          </div>
          {actions}
          {toggle && (
            <IconButton
              size='small'
              variant='subtle'
              icon={<TableIcon />}
              label='Show as table'
              pressed={showTable}
              onClick={() => setShowTable((s) => !s)}
            />
          )}
        </div>
      )}
      {hasPlot && !showTable && legend}
      <div
        className={cx(
          'min-h-0 w-full min-w-0',
          fill && 'flex-1',
          loading && !isEmpty && 'opacity-60',
        )}
        style={fill ? undefined : { height }}
      >
        {body}
      </div>
      {note && hasPlot && <div className='text-xs text-fg-muted'>{note}</div>}
    </figure>
  )
}
