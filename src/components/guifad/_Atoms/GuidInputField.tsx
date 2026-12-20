import React from 'react'
import { newGuid } from '../../../utils/Guid'
import TextInput from '../../../controls/TextInput'
import Button from '../../../controls/Button'

/**
 * @deprecated building block of the legacy `InputField` (guid fields); new code: `TextInput` (and a
 * `Button` that calls `newGuid()`). Same props as before, rendered with the design system controls;
 * explicit `styleType` / `classNameBg` still override the look, the hover classes are ignored.
 */
const GuidInputField: React.FC<{
  className?: string
  initialValue: any
  currentValue: any
  setCurrentValue: (cv: any) => void
  onValueChange: (newValue: any) => void
  disabled: boolean
  classNameBg?: string
  /** @deprecated ignored */
  classNameHoverBg?: string
  /** @deprecated ignored */
  classNameHoverBgDark?: string
  styleType?: number
  hasErrors: boolean
  placeholder?: string
}> = ({
  className,
  currentValue,
  setCurrentValue,
  onValueChange,
  disabled,
  classNameBg,
  styleType,
  hasErrors,
  placeholder,
}) => {
  function generateGuid() {
    const guid = newGuid()
    onValueChange(guid)
    setCurrentValue(guid)
  }

  return (
    <div className={'flex gap-1 ' + (className ?? '')}>
      <TextInput
        value={currentValue ?? ''}
        disabled={disabled}
        invalid={hasErrors}
        placeholder={placeholder}
        spellCheck={false}
        className='font-mono'
        legacyStyleType={styleType}
        legacyBgClassName={classNameBg}
        onChange={(v) => {
          setCurrentValue(v)
          onValueChange(v)
        }}
      ></TextInput>
      {!disabled && (
        <Button variant='secondary' onClick={() => generateGuid()}>
          Generate
        </Button>
      )}
    </div>
  )
}

export default GuidInputField
