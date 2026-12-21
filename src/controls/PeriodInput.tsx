import React, { useRef, useState } from 'react'
import Icon from '../icons/Icon'
import {
  ControlSize,
  cx,
  innerInputClassName,
  inputFrameClassName,
  withOwnWidth,
} from './controlStyles'
import { defaultPeriodPresets, Period, PeriodPreset, validatePeriod } from './businessValues'
import { toDateInputValue } from './DateInput'
import { useControlA11y, useFieldReport } from './FormField'
import { MenuList } from './MenuButton'
import Popover from './Popover'

type DateValue = string | Date | null | undefined

export interface PeriodInputProps {
  /** both days belong to the period; null = open */
  value?: { from?: DateValue; to?: DateValue } | null
  defaultValue?: { from?: DateValue; to?: DateValue } | null
  /** both as 'YYYY-MM-DD' or null */
  onChange?: (value: Period) => void
  /** the start may be empty while the end is set (default false) */
  openStart?: boolean
  /** the end may be empty while the start is set: until further notice (default true) */
  openEnd?: boolean
  /** first / last selectable day 'YYYY-MM-DD' */
  min?: string
  max?: string
  /** quick selection: true (default) = this / last month, quarter, year; own list; false = none */
  presets?: boolean | PeriodPreset[]
  size?: ControlSize
  invalid?: boolean
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  /** called when the focus leaves the whole input */
  onBlur?: () => void
  id?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
}

/**
 * Period with first and last day, open end and a quick selection.
 *
 * @example
 * <PeriodInput value={period} onChange={setPeriod} openEnd={false} />
 */
const PeriodInput: React.FC<PeriodInputProps> = (props) => {
  const {
    value,
    defaultValue,
    onChange,
    openStart = false,
    openEnd = true,
    min,
    max,
    presets = true,
    size = 'medium',
    readOnly = false,
    onBlur,
    className,
  } = props
  const [own, setOwn] = useState(defaultValue ?? null)
  const given = value !== undefined ? value : own
  const current: Period = {
    from: toDateInputValue(given?.from) ?? null,
    to: toDateInputValue(given?.to) ?? null,
  }
  const [showProblem, setShowProblem] = useState(true)
  const problem: string | null = readOnly ? null : validatePeriod(current, { openStart, openEnd })
  const shown: string | null = showProblem ? problem : null
  useFieldReport(shown, 'error')
  const a11y = useControlA11y({
    id: props.id,
    invalid: props.invalid ?? (shown ? true : undefined),
    required: props.required,
    disabled: props.disabled,
    'aria-describedby': props['aria-describedby'],
  })
  const rootRef = useRef<HTMLDivElement>(null)

  const change = (p: Period) => {
    if (value === undefined) setOwn(p)
    onChange?.(p)
  }

  const input = (key: 'from' | 'to') => (
    <input
      type='date'
      id={key == 'from' ? a11y.id : undefined}
      aria-label={key == 'from' ? 'From' : 'To'}
      value={current[key] ?? ''}
      min={min}
      max={max}
      disabled={a11y.disabled}
      readOnly={readOnly}
      required={a11y.required && !(key == 'from' ? openStart : openEnd)}
      aria-invalid={a11y.invalid || undefined}
      aria-describedby={a11y.describedBy}
      className={cx(innerInputClassName, 'h-full [color-scheme:inherit] dark:[color-scheme:dark]')}
      onChange={(e) => {
        // a new error appears when the input is left, not while typing
        if (!problem) setShowProblem(false)
        change({ ...current, [key]: e.target.value || null })
      }}
    />
  )
  const list: PeriodPreset[] =
    presets === true ? defaultPeriodPresets() : Array.isArray(presets) ? presets : []

  return (
    <div
      ref={rootRef}
      role='group'
      aria-label={props['aria-label']}
      className={withOwnWidth(
        cx(
          inputFrameClassName({ invalid: a11y.invalid, disabled: a11y.disabled, readOnly, size }),
          className,
        ),
        className,
      )}
      onBlur={(e) => {
        if (rootRef.current?.contains(e.relatedTarget as Node | null)) return
        setShowProblem(true)
        onBlur?.()
      }}
    >
      {input('from')}
      <span aria-hidden='true' className='shrink-0 text-fg-muted'>
        –
      </span>
      {input('to')}
      {list.length > 0 && !readOnly && !a11y.disabled && (
        <Popover
          placement='bottom-end'
          role='menu'
          unstyled
          className='rounded-control border border-border bg-surface-raised shadow-overlay'
          content={(close) => (
            <MenuList
              close={close}
              items={list.map((p) => ({
                label: p.label,
                onClick: () => change(typeof p.period == 'function' ? p.period() : { ...p.period }),
              }))}
            />
          )}
        >
          <button
            type='button'
            aria-label='Quick selection'
            className='flex shrink-0 items-center rounded-control p-0.5 text-fg-muted outline-none hover:bg-hover hover:text-fg focus-visible:ushell-focus'
          >
            <Icon name='chevron-down' size='small' />
          </button>
        </Popover>
      )}
    </div>
  )
}

export default PeriodInput
