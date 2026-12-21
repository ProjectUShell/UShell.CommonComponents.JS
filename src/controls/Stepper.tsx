import React, { useLayoutEffect, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import { cx } from './controlStyles'

/** 'done': finished and valid, 'error': something is wrong, 'open': not finished yet */
export type StepState = 'open' | 'done' | 'error' | 'skipped'

export interface StepperStep {
  id: string
  label: React.ReactNode
  /** short text below the label */
  description?: React.ReactNode
  /** name of an icon, shown instead of the number while the step is open or current */
  icon?: string
  /** default 'open' */
  state?: StepState
  /** the step cannot be selected */
  disabled?: boolean
}

export interface StepperProps {
  steps: StepperStep[]
  /** id of the current step (null: none, e.g. everything is finished) */
  current?: string | null
  /** makes the steps clickable; without it the stepper only shows the progress */
  onSelect?: (id: string) => void
  /** default 'horizontal' */
  orientation?: 'horizontal' | 'vertical'
  /** only 'Step 2 of 4: ...' and a bar; default 'auto': when there is not enough width */
  compact?: boolean | 'auto'
  /** default 'Progress' */
  'aria-label'?: string
  className?: string
}

/** width a step needs beside the others before the stepper becomes compact */
const minStepWidth = 112

const stateText: { [s in StepState]: string } = {
  open: '',
  done: 'done',
  error: 'has errors',
  skipped: 'skipped',
}

const Marker: React.FC<{ step: StepperStep; number: number; isCurrent: boolean }> = ({
  step,
  number,
  isCurrent,
}) => {
  const state: StepState = step.state ?? 'open'
  return (
    <span
      aria-hidden='true'
      className={cx(
        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
        state == 'error'
          ? 'border-danger bg-danger-subtle text-danger'
          : isCurrent
            ? 'border-primary bg-primary text-primary-fg'
            : state == 'done'
              ? 'border-primary bg-surface text-primary'
              : 'border-border-strong bg-surface text-fg-muted',
        state == 'skipped' && !isCurrent && 'border-dashed',
      )}
    >
      {state == 'error' ? (
        <Icon name='warning' size={14} />
      ) : state == 'done' && !isCurrent ? (
        <Icon name='check' size={14} />
      ) : step.icon ? (
        <Icon name={step.icon} size={14} />
      ) : (
        number
      )}
    </span>
  )
}

/**
 * The steps of a process and how far it is. Part of `Wizard`; alone it shows the progress of
 * something that runs elsewhere (approval, delivery).
 *
 * @example
 * <Stepper current='check' steps={[
 *   { id: 'request', label: 'Request', state: 'done' },
 *   { id: 'check', label: 'Check' },
 *   { id: 'approve', label: 'Approval' },
 * ]} />
 */
const Stepper: React.FC<StepperProps> = ({
  steps,
  current = null,
  onSelect,
  orientation = 'horizontal',
  compact = 'auto',
  'aria-label': ariaLabel = 'Progress',
  className,
}) => {
  const root = useRef<HTMLElement>(null)
  const [narrow, setNarrow] = useState(false)
  const count: number = steps.length
  const measured: boolean = compact == 'auto' && orientation == 'horizontal'

  useLayoutEffect(() => {
    const el = root.current
    if (!el || !measured) return
    // width 0: not visible (or no layout, as in tests)
    const measure = () => setNarrow(el.clientWidth > 0 && el.clientWidth < count * minStepWidth)
    measure()
    if (typeof ResizeObserver == 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measured, count])

  const currentIndex: number = steps.findIndex((s) => s.id == current)
  const isCompact: boolean = compact === true || (measured && narrow)

  if (isCompact) {
    const step: StepperStep | undefined = steps[currentIndex]
    const done: number = step
      ? currentIndex + 1
      : steps.filter((s) => s.state == 'done' || s.state == 'skipped').length
    const errors: number = steps.filter((s) => s.state == 'error').length
    return (
      <nav ref={root} aria-label={ariaLabel} className={cx('w-full min-w-0', className)}>
        <div className='flex items-baseline justify-between gap-2 text-sm'>
          <span className='min-w-0 truncate' aria-current={step ? 'step' : undefined}>
            <span className='text-fg-muted'>
              {step ? `Step ${done} of ${count}: ` : `${done} of ${count} steps done`}
            </span>
            {step && <span className='font-semibold'>{step.label}</span>}
          </span>
          {errors > 0 && (
            <span className='shrink-0 text-xs text-danger'>
              {errors == 1 ? '1 step has errors' : `${errors} steps have errors`}
            </span>
          )}
        </div>
        <div aria-hidden='true' className='mt-2 flex gap-1'>
          {steps.map((s, i) => (
            <span
              key={s.id}
              className={cx(
                'h-1 flex-1 rounded-full',
                s.state == 'error'
                  ? 'bg-danger'
                  : i < done || s.state == 'done'
                    ? 'bg-primary'
                    : 'bg-border',
              )}
            />
          ))}
        </div>
      </nav>
    )
  }

  const vertical: boolean = orientation == 'vertical'
  return (
    <nav
      ref={root}
      aria-label={ariaLabel}
      className={cx('min-w-0', !vertical && 'w-full', className)}
    >
      <ol className={cx('m-0 flex list-none p-0', vertical ? 'flex-col' : 'w-full items-start')}>
        {steps.map((step, i) => {
          const isCurrent: boolean = step.id == current
          const state: StepState = step.state ?? 'open'
          const last: boolean = i == count - 1
          const clickable: boolean = !!onSelect && !step.disabled && !isCurrent
          const passed: boolean = state == 'done' || state == 'skipped'
          const body = (
            <>
              <Marker step={step} number={i + 1} isCurrent={isCurrent} />
              <span className='flex min-w-0 flex-col pt-1 text-left'>
                <span
                  className={cx(
                    'text-sm leading-5 [overflow-wrap:anywhere]',
                    isCurrent ? 'font-semibold text-fg' : 'text-fg-muted',
                    clickable && 'group-hover:text-fg group-hover:underline',
                  )}
                >
                  {step.label}
                  {stateText[state] && ' '}
                  {stateText[state] && <span className='sr-only'>{`(${stateText[state]})`}</span>}
                </span>
                {step.description && (
                  <span className='text-xs text-fg-muted'>{step.description}</span>
                )}
              </span>
            </>
          )
          const line = !last && (
            <span
              aria-hidden='true'
              className={cx(
                passed ? 'bg-primary' : 'bg-border',
                vertical ? 'my-1 ml-3.5 min-h-4 w-px flex-1' : 'mx-2 mt-3.5 h-px min-w-4 flex-1',
              )}
            />
          )
          const bodyClassName = 'flex min-w-0 items-start gap-2 rounded-control'
          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className={cx('flex min-w-0', vertical ? 'flex-col' : !last && 'flex-1')}
            >
              {onSelect ? (
                <button
                  type='button'
                  disabled={!clickable}
                  onClick={() => onSelect(step.id)}
                  className={cx(
                    bodyClassName,
                    'group border-0 bg-transparent p-0 focus-visible:ushell-focus',
                    clickable ? 'cursor-pointer' : 'cursor-default',
                  )}
                >
                  {body}
                </button>
              ) : (
                <span className={bodyClassName}>{body}</span>
              )}
              {line}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export default Stepper
