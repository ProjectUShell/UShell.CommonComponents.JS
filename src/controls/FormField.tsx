import React, { createContext, useContext, useId } from 'react'
import { cx, messageClassName } from './controlStyles'

export interface FormFieldContextValue {
  /** id for the control (label htmlFor) */
  id: string
  /** ids of description and error text (aria-describedby) */
  describedBy?: string
  invalid: boolean
  required: boolean
  disabled: boolean
}

const FormFieldContext = createContext<FormFieldContextValue | null>(null)

/** for controls: label/description/error wiring of the surrounding FormField (null outside) */
export function useFormFieldContext(): FormFieldContextValue | null {
  return useContext(FormFieldContext)
}

/** id, aria-describedby, aria-invalid and required for a control, from its own props or the FormField */
export function useControlA11y(props: {
  id?: string
  invalid?: boolean
  required?: boolean
  disabled?: boolean
  'aria-describedby'?: string
}): { id: string; invalid: boolean; required: boolean; disabled: boolean; describedBy?: string } {
  const field: FormFieldContextValue | null = useFormFieldContext()
  const ownId: string = useId()
  return {
    id: props.id ?? field?.id ?? ownId,
    invalid: props.invalid ?? field?.invalid ?? false,
    required: props.required ?? field?.required ?? false,
    disabled: props.disabled ?? field?.disabled ?? false,
    describedBy:
      [props['aria-describedby'], field?.describedBy].filter(Boolean).join(' ') || undefined,
  }
}

export interface FormFieldProps {
  label?: React.ReactNode
  /** help text below the control */
  description?: React.ReactNode
  /** error message; also marks the control as invalid. `true` marks it without a message */
  error?: React.ReactNode | boolean
  /** shows the required marker and passes `required` to the control */
  required?: boolean
  disabled?: boolean
  /** label above (default) or beside the control */
  orientation?: 'vertical' | 'horizontal'
  /** id for the control; generated if not set */
  id?: string
  className?: string
  children: React.ReactNode
}

/**
 * Frame of one form entry: label, control, help text and error message - with the accessibility
 * wiring (label for, aria-describedby, aria-invalid) done for the U-Shell controls inside.
 *
 * @example
 * <FormField label='IBAN' description='Without spaces' error={ibanError} required>
 *   <TextInput value={iban} onChange={setIban} />
 * </FormField>
 */
const FormField: React.FC<FormFieldProps> = ({
  label,
  description,
  error,
  required = false,
  disabled = false,
  orientation = 'vertical',
  id,
  className,
  children,
}) => {
  const generatedId: string = useId()
  const controlId: string = id ?? generatedId
  const invalid: boolean = !!error
  const descriptionId: string | undefined = description ? controlId + '-description' : undefined
  const errorId: string | undefined = error && error !== true ? controlId + '-error' : undefined
  const describedBy: string | undefined =
    [descriptionId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <FormFieldContext.Provider value={{ id: controlId, describedBy, invalid, required, disabled }}>
      <div
        className={cx(
          'flex min-w-0',
          orientation == 'horizontal' ? 'flex-row items-start gap-3' : 'flex-col gap-1',
          className,
        )}
      >
        {label !== undefined && label !== null && (
          <label
            htmlFor={controlId}
            className={cx(
              'text-sm font-medium text-fg',
              orientation == 'horizontal' && 'min-h-control flex w-40 shrink-0 items-center',
              disabled && 'opacity-60',
            )}
          >
            {label}
            {required && (
              <span className='ml-0.5 text-danger' aria-hidden='true'>
                *
              </span>
            )}
          </label>
        )}
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
          {children}
          {errorId && (
            <span id={errorId} className={messageClassName(true)}>
              {error}
            </span>
          )}
          {descriptionId && (
            <span id={descriptionId} className={messageClassName(false)}>
              {description}
            </span>
          )}
        </div>
      </div>
    </FormFieldContext.Provider>
  )
}

export default FormField
