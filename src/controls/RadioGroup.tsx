import React, { useId, useState } from 'react'
import { choiceInputClassName } from './Checkbox'
import { cx } from './controlStyles'
import { useControlA11y } from './FormField'

export interface RadioOption<T = any> {
  value: T
  label: React.ReactNode
  description?: React.ReactNode
  disabled?: boolean
}

export interface RadioGroupProps<T = any> {
  options: RadioOption<T>[]
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
  /** accessible name of the group (if there is no FormField label) */
  label?: string
  orientation?: 'vertical' | 'horizontal'
  /** html name of the radios (generated if not set) */
  name?: string
  disabled?: boolean
  invalid?: boolean
  required?: boolean
  id?: string
  className?: string
}

/**
 * One choice out of a few visible options (for more than ~5 options use Select).
 * Keyboard: arrow keys move the selection, Tab leaves the group.
 *
 * @example
 * <RadioGroup options={[{ value: 'm', label: 'Monthly' }, { value: 'y', label: 'Yearly' }]}
 *   value={interval} onChange={setInterval} orientation='horizontal' />
 */
function RadioGroup<T = any>({
  options,
  value,
  defaultValue,
  onChange,
  label,
  orientation = 'vertical',
  name,
  disabled,
  invalid,
  required,
  id,
  className,
}: RadioGroupProps<T>) {
  const a11y = useControlA11y({ id, invalid, required, disabled })
  const generatedName: string = useId()
  const [own, setOwn] = useState<T | undefined>(defaultValue)
  const current: T | undefined = value !== undefined ? value : own
  return (
    <div
      role='radiogroup'
      id={a11y.id}
      aria-label={label}
      aria-describedby={a11y.describedBy}
      aria-invalid={a11y.invalid || undefined}
      aria-required={a11y.required || undefined}
      className={cx(
        'flex',
        orientation == 'horizontal' ? 'flex-row flex-wrap gap-x-4 gap-y-1' : 'flex-col gap-1.5',
        className,
      )}
    >
      {options.map((o, index) => {
        const optionId: string = `${a11y.id}-${index}`
        const optionDisabled: boolean = a11y.disabled || !!o.disabled
        return (
          <div key={index} className='inline-flex items-start gap-2'>
            <span className='relative mt-0.5 flex h-4 w-4 shrink-0'>
              <input
                type='radio'
                id={optionId}
                name={name ?? generatedName}
                checked={current === o.value}
                disabled={optionDisabled}
                aria-invalid={a11y.invalid || undefined}
                className={cx(choiceInputClassName, 'h-4 w-4 rounded-full')}
                onChange={() => {
                  if (value === undefined) setOwn(o.value)
                  onChange?.(o.value)
                }}
              ></input>
              <span className='pointer-events-none absolute left-[5px] top-[5px] hidden h-1.5 w-1.5 rounded-full bg-primary-fg peer-checked:block'></span>
            </span>
            <span className='flex flex-col'>
              <label
                htmlFor={optionId}
                className={cx(
                  'cursor-pointer text-sm text-fg',
                  optionDisabled && 'cursor-not-allowed opacity-60',
                )}
              >
                {o.label}
              </label>
              {o.description && <span className='text-xs text-fg-muted'>{o.description}</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export default RadioGroup
