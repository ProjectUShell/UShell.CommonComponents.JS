import React, { forwardRef } from 'react'
import ParsedInput, { ParsedInputBaseProps } from './ParsedInput'
import { formatTaxId, normalizeCode, TaxIdKind, validateTaxId } from './businessValues'

export interface TaxIdInputProps extends ParsedInputBaseProps {
  /** the number without spaces; null = empty */
  value?: string | null
  defaultValue?: string | null
  /** without spaces, in capitals - also while the number is incomplete or wrong (`validateTaxId`) */
  onChange?: (value: string | null) => void
  /** 'taxId' (default): German tax ID with 11 digits; 'vatId': VAT ID of an EU country */
  kind?: TaxIdKind
}

/**
 * German tax identification number (with check digit) or VAT identification number of the EU (country
 * and format).
 *
 * @example
 * <TaxIdInput value={vatId} onChange={setVatId} kind='vatId' />
 */
const TaxIdInput = forwardRef<HTMLInputElement, TaxIdInputProps>(function TaxIdInput(
  { kind = 'taxId', ...rest },
  ref,
) {
  return (
    <ParsedInput<string>
      ref={ref}
      spellCheck={false}
      inputMode={kind == 'taxId' ? 'numeric' : undefined}
      autoCapitalize='characters'
      {...rest}
      format={(v) => formatTaxId(v, kind)}
      parse={(t) => normalizeCode(t) || null}
      check={(v) => validateTaxId(v, kind)}
    />
  )
})

export default TaxIdInput
