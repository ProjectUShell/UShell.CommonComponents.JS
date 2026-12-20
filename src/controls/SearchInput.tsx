import React, { forwardRef, useEffect, useRef, useState } from 'react'
import TextInput, { TextInputProps } from './TextInput'

export interface SearchInputProps extends Omit<TextInputProps, 'prefix' | 'type' | 'onChange'> {
  /** called with the search text: after a pause while typing (debounceMs), on Enter, on clear */
  onSearch?: (text: string) => void
  /** called on every change (for controlled use) */
  onChange?: (text: string) => void
  /** pause after typing before onSearch; 0 = only on Enter; default 300 */
  debounceMs?: number
  /** also searches when the field loses the focus (only if the text changed) */
  searchOnBlur?: boolean
}

const SearchIcon = () => (
  <svg
    viewBox='0 0 16 16'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.6'
    className='h-4 w-4'
    aria-hidden='true'
  >
    <circle cx='7' cy='7' r='4.5'></circle>
    <path d='M10.5 10.5L14 14' strokeLinecap='round'></path>
  </svg>
)

/**
 * Search field with icon, clear button and debounced search. Escape clears the text.
 *
 * @example
 * <SearchInput placeholder='Search employees' onSearch={setFilter} />
 */
const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  {
    value,
    defaultValue,
    onSearch,
    onChange,
    debounceMs = 300,
    placeholder = 'Search',
    'aria-label': ariaLabel,
    onKeyDown,
    onBlur,
    searchOnBlur = false,
    inputClassName,
    ...rest
  },
  ref,
) {
  const [ownText, setOwnText] = useState<string>(defaultValue ?? '')
  const text: string = value ?? ownText
  const lastSearched = useRef<string>(text)
  const timer = useRef<number | undefined>(undefined)
  const onSearchRef = useRef(onSearch)
  onSearchRef.current = onSearch

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const search = (t: string, force = false) => {
    window.clearTimeout(timer.current)
    if (!force && t === lastSearched.current) return
    lastSearched.current = t
    onSearchRef.current?.(t)
  }

  const change = (t: string) => {
    if (value === undefined) setOwnText(t)
    onChange?.(t)
    window.clearTimeout(timer.current)
    if (t == '') search('', true)
    else if (debounceMs > 0) timer.current = window.setTimeout(() => search(t), debounceMs)
  }

  return (
    <TextInput
      ref={ref}
      type='search'
      role='searchbox'
      aria-label={ariaLabel ?? (typeof placeholder == 'string' ? placeholder : 'Search')}
      placeholder={placeholder}
      prefix={<SearchIcon></SearchIcon>}
      clearable
      // the browser's own clear button would duplicate ours
      inputClassName={`[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none ${inputClassName ?? ''}`}
      value={text}
      onChange={(t) => change(t)}
      onKeyDown={(e) => {
        if (e.key == 'Enter') search(text, true)
        if (e.key == 'Escape' && text != '') {
          e.preventDefault()
          change('')
        }
        onKeyDown?.(e)
      }}
      onBlur={(e) => {
        if (searchOnBlur) search(text)
        onBlur?.(e)
      }}
      {...rest}
    ></TextInput>
  )
})

export default SearchInput
