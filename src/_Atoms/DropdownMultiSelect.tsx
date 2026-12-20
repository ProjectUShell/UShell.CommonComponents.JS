import React, { useEffect, useRef, useState } from 'react'
import { Option } from './MultiSelect'
import Select, { selectValueEquals } from '../controls/Select'

export type DropdownMultiSelectHandle = {
  setCurrentOptions: (options: Option[]) => void
  focus: () => void
}

/**
 * @deprecated use `Select` with `multiple` (value-based API: `value` / `onChange(values, options)`;
 * `copyPaste`, `valueSeparator`, `showSelectAll`, `showSelectedOnlyToggle`).
 * Kept as compatible shell over `Select`: same props, `handle` and behavior (uncontrolled with
 * `initialOptions`, `onOptionsSet` on changes only, copy / paste of value lists separated by
 * `valueSeparator`). Explicit `styleType`, `classNameBg` and `classNameInput` still override the
 * look; the hover colors, offsets and `closeOnScroll` are ignored (the list follows the theme and
 * the control).
 */
const DropdownMultiSelect: React.FC<{
  options: Option[]
  initialOptions?: Option[]
  onOptionsSet?: (o: Option[]) => void
  handle?: (handle: DropdownMultiSelectHandle) => void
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
  minWidth?: number
  required?: boolean
  /** @deprecated ignored (the list follows the control when scrolling) */
  closeOnScroll?: boolean
  showSelectAllButton?: boolean
  showOnlySelectedToggle?: boolean
  valueSeparator?: string
}> = ({
  options,
  initialOptions = [],
  onOptionsSet,
  handle,
  placeholder,
  noElementFoundText = 'No elements found',
  forceFocus,
  disabled = false,
  styleType,
  classNameInput,
  classNameBg,
  minWidth,
  required = false,
  showSelectAllButton = true,
  showOnlySelectedToggle = true,
  valueSeparator = ',',
}) => {
  // selected options as before: a value that is not in `options` keeps its own label
  const [current, setCurrent] = useState<Option[]>(() =>
    (initialOptions ?? []).map((io) => options.find((o) => o.value === io.value) ?? io),
  )
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    handle?.({
      setCurrentOptions: (o: Option[]) => setCurrent(o ?? []),
      focus: () => wrapperRef.current?.querySelector('input')?.focus(),
    })
  }, [handle])

  // a selected value that is not (yet) in the list still shows its label
  const allOptions: Option[] = [
    ...current.filter((c) => !options.some((o) => selectValueEquals(o.value, c.value))),
    ...options,
  ]

  return (
    <div ref={wrapperRef} className='w-full'>
      <Select
        multiple
        options={allOptions}
        value={current.map((c) => c.value)}
        onChange={(_values, selectedOptions) => {
          const next: Option[] = selectedOptions.map(
            (so) => allOptions.find((o) => selectValueEquals(o.value, so.value)) ?? so,
          )
          setCurrent(next)
          onOptionsSet?.(next)
        }}
        searchable
        clearable
        required={required}
        placeholder={placeholder}
        noOptionsText={noElementFoundText}
        autoFocus={forceFocus}
        disabled={disabled}
        minListWidth={minWidth}
        showSelectAll={showSelectAllButton}
        showSelectedOnlyToggle={showOnlySelectedToggle}
        copyPaste
        valueSeparator={valueSeparator}
        legacyStyleType={styleType}
        legacyBgClassName={classNameBg}
        className={classNameInput}
      ></Select>
    </div>
  )
}

export default DropdownMultiSelect
