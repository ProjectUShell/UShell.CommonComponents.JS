import React, { useEffect, useState } from 'react'
import { Option } from './MultiSelect'
import Select, { selectValueEquals } from '../controls/Select'

/**
 * @deprecated use `Select` (same features, value-based API: `value` / `onChange(value, option)`).
 * Kept as compatible shell over `Select`: same props and behavior (controlled via `isControlled` +
 * `value`, uncontrolled via `initialOption`, which may arrive later). Search now matches anywhere in
 * the label (was: start). Explicit `styleType`, `classNameBg` and `classNameInput` still override the
 * look; the dropdown color props and the offsets are ignored (the list follows the theme).
 */
const DropdownSelect: React.FC<{
  options: Option[]
  initialOption?: Option | null
  onOptionSet?: (o: Option | null) => void
  value?: any
  isControlled?: boolean
  /** false: the selection can be cleared */
  required?: boolean
  placeholder?: string
  noElementFoundText?: string
  forceFocus?: boolean
  disabled?: boolean
  /** @deprecated ignored */
  topOffset?: number
  /** @deprecated ignored */
  bottomOffset?: number
  /** @deprecated 0 underlined, 1 outlined - the look decides when not set */
  styleType?: number
  classNameInput?: string
  classNameBg?: string
  /** @deprecated ignored */
  classNameHoverBg?: string
  /** @deprecated ignored */
  classNameHoverBgDark?: string
  /** @deprecated ignored */
  classNameDropdownBg?: string
  /** @deprecated ignored */
  classNameDropdownHoverBg?: string
  /** shown below the options, e.g. a "Create new" button */
  additionalElements?: JSX.Element[]
  minWidth?: number
  /** @deprecated ignored (the list follows the control when scrolling) */
  closeOnScroll?: boolean
}> = ({
  options,
  initialOption,
  onOptionSet,
  value,
  isControlled = false,
  required = true,
  placeholder,
  noElementFoundText = 'No elements found',
  forceFocus,
  disabled = false,
  styleType,
  classNameInput,
  classNameBg,
  additionalElements,
  minWidth,
}) => {
  const [ownOption, setOwnOption] = useState<Option | null>(initialOption ?? null)

  // uncontrolled: the initial option often arrives later (e.g. after the options were loaded
  // asynchronously, as in LookUpSelect) - take it over whenever it changes
  const initialOptionValue = initialOption?.value
  const initialOptionLabel = initialOption?.label
  useEffect(() => {
    if (isControlled || !initialOption) return
    setOwnOption(initialOption)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isControlled, initialOptionValue, initialOptionLabel])

  let selected: Option | null
  if (isControlled) {
    selected =
      options.find((o) => o.value === value) ??
      options.find((o) => o.value?.toString() === value?.toString()) ??
      (initialOption && value === initialOption.value ? initialOption : null)
  } else {
    selected = ownOption
  }
  // a selected option that is not (yet) in the list still shows its label
  const allOptions: Option[] =
    selected && !options.some((o) => selectValueEquals(o.value, selected!.value))
      ? [selected, ...options]
      : options

  return (
    <Select
      options={allOptions}
      value={selected ? selected.value : null}
      onChange={(_v, option) => {
        const o: Option | null = option
          ? (allOptions.find((x) => selectValueEquals(x.value, option.value)) ?? option)
          : null
        if (!isControlled) setOwnOption(o)
        onOptionSet?.(o)
      }}
      searchable
      clearable={!required}
      placeholder={placeholder}
      noOptionsText={noElementFoundText}
      autoFocus={forceFocus}
      disabled={disabled}
      minListWidth={minWidth}
      footer={
        additionalElements && additionalElements.length > 0 ? <>{additionalElements}</> : undefined
      }
      legacyStyleType={styleType}
      legacyBgClassName={classNameBg}
      className={classNameInput}
    ></Select>
  )
}

export default DropdownSelect
