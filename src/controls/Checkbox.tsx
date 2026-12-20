import React, { forwardRef, useEffect, useRef } from 'react'
import { useMergeRefs } from '@floating-ui/react'
import { cx } from './controlStyles'
import { useControlA11y } from './FormField'

export interface CheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'type' | 'checked' | 'defaultChecked'
> {
  checked?: boolean
  defaultChecked?: boolean
  /** shows a dash: "some of the children are selected" (e.g. select-all in a table head) */
  indeterminate?: boolean
  onChange?: (checked: boolean, event?: React.ChangeEvent<HTMLInputElement>) => void
  /** text beside the box; clicking it toggles the box */
  label?: React.ReactNode
  /** smaller text below the label */
  description?: React.ReactNode
  invalid?: boolean
  className?: string
}

/** shared visual of checkbox and radio: a native input styled from the tokens */
export const choiceInputClassName: string = cx(
  'peer relative m-0 shrink-0 cursor-pointer appearance-none border border-input-border bg-input transition-colors',
  'checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary',
  'hover:border-border-strong focus-visible:ushell-focus',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'aria-invalid:border-danger',
)

/**
 * Checkbox with optional label and description.
 *
 * @example
 * <Checkbox label='Active' checked={active} onChange={setActive} />
 */
const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    checked,
    defaultChecked,
    indeterminate = false,
    onChange,
    label,
    description,
    invalid,
    className,
    id,
    required,
    disabled,
    ...rest
  },
  ref,
) {
  const a11y = useControlA11y({
    id,
    invalid,
    required,
    disabled,
    'aria-describedby': rest['aria-describedby'],
  })
  const innerRef = useRef<HTMLInputElement>(null)
  const mergedRef = useMergeRefs([ref, innerRef])
  useEffect(() => {
    if (innerRef.current) innerRef.current.indeterminate = indeterminate
  }, [indeterminate])
  const descriptionId: string | undefined = description ? a11y.id + '-cbdesc' : undefined
  return (
    <div className={cx('inline-flex items-start gap-2', className)}>
      <span className='relative mt-0.5 flex h-4 w-4 shrink-0'>
        <input
          ref={mergedRef}
          type='checkbox'
          id={a11y.id}
          checked={checked}
          defaultChecked={defaultChecked}
          required={a11y.required}
          disabled={a11y.disabled}
          aria-invalid={a11y.invalid || undefined}
          className={cx(
            choiceInputClassName,
            'h-4 w-4 rounded-[min(var(--us-radius-control),4px)]',
          )}
          onChange={(e) => onChange?.(e.target.checked, e)}
          {...rest}
          aria-describedby={
            [a11y.describedBy, descriptionId].filter(Boolean).join(' ') || undefined
          }
        ></input>
        <svg
          viewBox='0 0 16 16'
          className='pointer-events-none absolute inset-0 hidden h-4 w-4 text-primary-fg peer-checked:block peer-indeterminate:hidden'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          aria-hidden='true'
        >
          <path d='M4 8.5l2.5 2.5L12 5.5' strokeLinecap='round' strokeLinejoin='round'></path>
        </svg>
        <svg
          viewBox='0 0 16 16'
          className='pointer-events-none absolute inset-0 hidden h-4 w-4 text-primary-fg peer-indeterminate:block'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          aria-hidden='true'
        >
          <path d='M4.5 8h7' strokeLinecap='round'></path>
        </svg>
      </span>
      {(label || description) && (
        <span className='flex flex-col'>
          {label && (
            <label
              htmlFor={a11y.id}
              className={cx(
                'cursor-pointer text-sm text-fg',
                a11y.disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              {label}
            </label>
          )}
          {description && (
            <span id={descriptionId} className='text-xs text-fg-muted'>
              {description}
            </span>
          )}
        </span>
      )}
    </div>
  )
})

export default Checkbox
