import React, { useRef, useState } from 'react'

const SearchBar: React.FC<{ onSearch: (searchText: string) => void }> = ({ onSearch }) => {
  const [searchText, setSearchText] = useState('')
  const lastSearchedText = useRef<string>('')

  function search(text: string, force: boolean) {
    // blur only searches when the text changed, Enter always (e.g. to refresh)
    if (!force && text === lastSearchedText.current) return
    lastSearchedText.current = text
    onSearch(text)
  }

  return (
    <div className='bg-content dark:bg-contentDark'>
      <input
        type='search'
        aria-label='Search'
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        onBlur={() => search(searchText, false)}
        onKeyUp={(e) => {
          if (e.key === 'Enter') search(searchText, true)
        }}
        placeholder='search'
        className='px-1 rounded-sm outline-none  p-1 bg-content dark:bg-contentDark
      w-56  focus:w-80 transition-all'
      ></input>
    </div>
  )
}

export default SearchBar
