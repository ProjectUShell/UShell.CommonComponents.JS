import React from 'react'
import SearchInput from '../../../controls/SearchInput'

interface MenuSearchBarProps {
  filter: string
  setFilter: React.Dispatch<React.SetStateAction<string>>
}

/** filter field above the shell menu (Escape clears) */
const MenuSearchBar: React.FC<MenuSearchBarProps> = ({ filter, setFilter }) => (
  <div className='w-full border-b border-border bg-surface px-3 py-2'>
    <SearchInput
      size='small'
      placeholder='Filter...'
      aria-label='Filter menu'
      value={filter}
      onChange={(t) => setFilter(t)}
      debounceMs={0}
    ></SearchInput>
  </div>
)

export default MenuSearchBar
