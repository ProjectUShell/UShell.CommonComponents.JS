import React, { useState } from 'react'
import Checkbox from './Checkbox'
import { cx } from './controlStyles'
import { useControlA11y } from './FormField'
import { selectValueEquals } from './Select'

export interface CheckboxOption<T = any> {
  value: T
  label: React.ReactNode
  description?: React.ReactNode
  disabled?: boolean
}

export interface CheckboxGroupProps<T = any> {
  options: CheckboxOption<T>[]
  /** the checked values (controlled) */
  value?: T[]
  defaultValue?: T[]
  /** called with the checked values in the order of the options */
  onChange?: (values: T[]) => void
  /** accessible name of the group (if there is no FormField label) */
  label?: string
  orientation?: 'vertical' | 'horizontal'
  /** "Select all" / "None" above the options */
  showSelectAll?: boolean
  /** maximal height in px; the options scroll inside */
  maxHeight?: number
  disabled?: boolean
  invalid?: boolean
  required?: boolean
  id?: string
  className?: string
}

/**
 * Several choices out of a few visible options (for more than ~7 options use `Select` with
 * `multiple`). Each option is a `Checkbox`: Tab moves between them, Space toggles.
 *
 * @example
 * <CheckboxGroup options={channels} value={selected} onChange={setSelected} />
 */
function CheckboxGroup<T = any>({
  options,
  value,
  defaultValue,
  onChange,
  label,
  orientation = 'vertical',
  showSelectAll = false,
  maxHeight,
  disabled,
  invalid,
  required,
  id,
  className,
}: CheckboxGroupProps<T>) {
  const a11y = useControlA11y({ id, invalid, required, disabled })
  const [own, setOwn] = useState<T[]>(defaultValue ?? [])
  const current: T[] = value !== undefined ? value : own
  const isChecked = (v: T): boolean => current.some((c) => selectValueEquals(c, v))

  function emit(next: T[]) {
    // the order of the options, not of the clicks
    const ordered: T[] = [
      ...options.filter((o) => next.some((n) => selectValueEquals(n, o.value))).map((o) => o.value),
      ...next.filter((n) => !options.some((o) => selectValueEquals(n, o.value))),
    ]
    if (value === undefined) setOwn(ordered)
    onChange?.(ordered)
  }

  const enabled: CheckboxOption<T>[] = options.filter((o) => !o.disabled)
  return (
    <div className={cx('flex flex-col gap-1', className)}>
      {showSelectAll && (
        <div className='flex gap-3 text-xs'>
          <button
            type='button'
            disabled={a11y.disabled}
            className='text-primary-text hover:underline disabled:opacity-50'
            onClick={() => emit([...current, ...enabled.map((o) => o.value)])}
          >
            Select all
          </button>
          <button
            type='button'
            disabled={a11y.disabled}
            className='text-primary-text hover:underline disabled:opacity-50'
            onClick={() =>
              emit(current.filter((c) => !enabled.some((o) => selectValueEquals(o.value, c))))
            }
          >
            None
          </button>
          <span className='ml-auto text-fg-muted'>{current.length} selected</span>
        </div>
      )}
      <div
        role='group'
        id={a11y.id}
        aria-label={label}
        aria-describedby={a11y.describedBy}
        aria-invalid={a11y.invalid || undefined}
        aria-required={a11y.required || undefined}
        style={maxHeight ? { maxHeight } : undefined}
        className={cx(
          'flex',
          !!maxHeight && 'overflow-auto',
          orientation == 'horizontal' ? 'flex-row flex-wrap gap-x-4 gap-y-1' : 'flex-col gap-1.5',
        )}
      >
        {options.map((o, index) => (
          <Checkbox
            key={index}
            id={`${a11y.id}-${index}`}
            label={o.label}
            description={o.description}
            checked={isChecked(o.value)}
            disabled={a11y.disabled || o.disabled}
            invalid={a11y.invalid}
            onChange={(checked) =>
              emit(
                checked
                  ? [...current, o.value]
                  : current.filter((c) => !selectValueEquals(c, o.value)),
              )
            }
          ></Checkbox>
        ))}
      </div>
    </div>
  )
}

export default CheckboxGroup
