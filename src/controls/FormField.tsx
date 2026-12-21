import React, { createContext, useContext, useEffect, useId, useState } from 'react'
import { cx, messageClassName } from './controlStyles'

export interface FormFieldContextValue {
  /** id for the control (label htmlFor) */
  id: string
  /** ids of description and error text (aria-describedby) */
  describedBy?: string
  invalid: boolean
  required: boolean
  disabled: boolean
  /** a control tells its own problem (e.g. a wrong IBAN), see `useFieldReport` */
  report?: (report: FieldReport | null) => void
}

/** a problem a control found itself */
export interface FieldReport {
  message: string
  level: 'error' | 'warning'
}

const FormFieldContext = createContext<FormFieldContextValue | null>(null)

/** for controls: label/description/error wiring of the surrounding FormField (null outside) */
export function useFormFieldContext(): FormFieldContextValue | null {
  return useContext(FormFieldContext)
}

/**
 * For controls that check their value themselves: shows the text in the surrounding FormField, as
 * long as the FormField has no `error` of its own. Without FormField nothing happens.
 */
export function useFieldReport(message: string | null, level: 'error' | 'warning' = 'error') {
  const report = useFormFieldContext()?.report
  useEffect(() => {
    if (!report || !message) return
    report({ message, level })
    return () => report(null)
  }, [report, message, level])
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
  /**
   * error message; also marks the control as invalid. `true` marks it without a message. Controls that
   * check their value themselves (IBAN, period, ...) show their text here when there is no `error`
   */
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
 *   <IbanInput value={iban} onChange={setIban} />
 * </FormField>
 */
const FormField: React.FC<FormFieldProps> = ({
  label,
  description,
  error: givenError,
  required = false,
  disabled = false,
  orientation = 'vertical',
  id,
  className,
  children,
}) => {
  const [reported, setReported] = useState<FieldReport | null>(null)
  const error = givenError || (reported?.level == 'error' ? reported.message : undefined)
  const warning: string | undefined =
    !error && reported?.level == 'warning' ? reported.message : undefined
  const generatedId: string = useId()
  const controlId: string = id ?? generatedId
  const invalid: boolean = !!error
  const descriptionId: string | undefined = description ? controlId + '-description' : undefined
  const errorId: string | undefined = error && error !== true ? controlId + '-error' : undefined
  const warningId: string | undefined = warning ? controlId + '-warning' : undefined
  const describedBy: string | undefined =
    [descriptionId, errorId, warningId].filter(Boolean).join(' ') || undefined
  return (
    <FormFieldContext.Provider
      value={{ id: controlId, describedBy, invalid, required, disabled, report: setReported }}
    >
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
          {warningId && (
            <span id={warningId} className='text-xs text-warning'>
              {warning}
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
