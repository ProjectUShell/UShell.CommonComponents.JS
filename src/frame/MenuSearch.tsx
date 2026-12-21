import React, { useId, useRef, useState } from 'react'
import { cx } from '../controls/controlStyles'
import { NavMenuItem } from '../controls/NavMenu'
import Icon from '../icons/Icon'
import { labelText, MenuPage, pagesOf } from './menuModel'

const maxHits = 12

/**
 * Finds a page of the menu: type, arrow keys, Enter. For frames without a visible menu.
 */
const MenuSearch: React.FC<{
  menu: NavMenuItem[]
  onSelect: (id: string, item: NavMenuItem) => void
  placeholder?: string
  className?: string
}> = ({ menu, onSelect, placeholder = 'Find a page...', className }) => {
  const id: string = useId()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const search: string = text.trim().toLowerCase()
  const hits: MenuPage[] = search
    ? pagesOf(menu)
        .filter((p) => [...p.folders, labelText(p.item)].join(' ').toLowerCase().includes(search))
        // names that start with the text first
        .sort((a, b) => rank(a, search) - rank(b, search))
        .slice(0, maxHits)
    : []
  const isOpen: boolean = open && search != ''

  const choose = (hit: MenuPage | undefined) => {
    if (!hit) return
    setText('')
    setOpen(false)
    onSelect(hit.item.id, hit.item)
  }

  return (
    <div
      className={cx('relative', className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <Icon
        name='search'
        size='small'
        className='pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-subtle'
      />
      <input
        ref={input}
        type='text'
        role='combobox'
        aria-label='Find a page'
        aria-expanded={isOpen}
        aria-controls={id}
        aria-autocomplete='list'
        aria-activedescendant={isOpen && hits[active] ? `${id}-${active}` : undefined}
        placeholder={placeholder}
        value={text}
        className='ushell-input h-control w-full pl-7 text-sm'
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key == 'ArrowDown' || e.key == 'ArrowUp') {
            e.preventDefault()
            if (hits.length > 0)
              setActive((a) => (a + (e.key == 'ArrowDown' ? 1 : hits.length - 1)) % hits.length)
          } else if (e.key == 'Enter') {
            e.preventDefault()
            choose(hits[active])
          } else if (e.key == 'Escape') {
            setText('')
            setOpen(false)
          }
        }}
      />
      {isOpen && (
        <ul
          id={id}
          role='listbox'
          // a scope: inside a colored top bar the list keeps the normal colors
          data-ushell-scope=''
          aria-label='Pages'
          className='absolute top-full right-0 z-40 m-0 mt-1 max-h-96 w-72 list-none overflow-auto rounded-panel border border-border bg-surface-raised p-1 text-fg shadow-overlay'
        >
          {hits.map((hit, i) => (
            <li
              key={hit.item.id}
              id={`${id}-${i}`}
              role='option'
              aria-selected={i == active}
              // the field keeps the focus
              onMouseDown={(e) => e.preventDefault()}
              onMouseMove={() => setActive(i)}
              onClick={() => choose(hit)}
              className={cx(
                'flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5 text-sm',
                i == active && 'bg-hover',
              )}
            >
              {hit.item.icon && (
                <span className='flex h-4 w-4 shrink-0 items-center'>{hit.item.icon}</span>
              )}
              <span className='min-w-0 grow'>
                <span className='block truncate'>{hit.item.label}</span>
                {hit.folders.length > 0 && (
                  <span className='block truncate text-xs text-fg-subtle'>
                    {hit.folders.join(' / ')}
                  </span>
                )}
              </span>
            </li>
          ))}
          {hits.length == 0 && (
            <li role='presentation' className='px-2 py-1.5 text-sm text-fg-muted'>
              No page found
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

function rank(hit: MenuPage, search: string): number {
  const label: string = labelText(hit.item).toLowerCase()
  return label.startsWith(search) ? 0 : label.includes(search) ? 1 : 2
}

export default MenuSearch
