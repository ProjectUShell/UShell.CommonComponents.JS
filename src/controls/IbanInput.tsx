import React, { forwardRef } from 'react'
import ParsedInput, { ParsedInputBaseProps } from './ParsedInput'
import { formatIban, normalizeCode, validateIban } from './businessValues'

export interface IbanInputProps extends ParsedInputBaseProps {
  /** the IBAN without spaces; null = empty */
  value?: string | null
  defaultValue?: string | null
  /** without spaces, in capitals - also while the IBAN is incomplete or wrong (`validateIban`) */
  onChange?: (value: string | null) => void
}

/**
 * IBAN in groups of four, stored without spaces. Checks country, length and check digits when the
 * input is left. Pasted text may contain spaces.
 *
 * @example
 * <FormField label='IBAN'>
 *   <IbanInput value={iban} onChange={setIban} />
 * </FormField>
 */
const IbanInput = forwardRef<HTMLInputElement, IbanInputProps>(function IbanInput(props, ref) {
  return (
    <ParsedInput<string>
      ref={ref}
      spellCheck={false}
      autoCapitalize='characters'
      {...props}
      format={formatIban}
      parse={(t) => normalizeCode(t) || null}
      check={validateIban}
    />
  )
})

export default IbanInput
