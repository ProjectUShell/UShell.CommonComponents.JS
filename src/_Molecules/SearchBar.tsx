import React from 'react'
import SearchInput from '../controls/SearchInput'

/**
 * @deprecated use `SearchInput` (debounced onSearch, clear button, Escape clears).
 * Shell with the former behaviour: searches on Enter and when leaving the field.
 */
const SearchBar: React.FC<{ onSearch: (searchText: string) => void }> = ({ onSearch }) => (
  <SearchInput
    className='w-56 transition-all focus-within:w-80'
    debounceMs={0}
    onSearch={onSearch}
    searchOnBlur
  ></SearchInput>
)

export default SearchBar
