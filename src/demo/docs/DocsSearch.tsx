import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Dialog } from '../../index'
import { cx } from '../../controls/controlStyles'
import { SearchPage, SearchResult, searchDocs } from './docsIndex'

const kindLabels: { [k in SearchResult['kind']]: string } = {
  page: 'Page',
  section: 'Section',
  example: 'Example',
  prop: 'Prop',
}

/** Search over all pages, examples and props; opens with Ctrl+K or '/'. */
const DocsSearch: React.FC<{ pages: SearchPage[] }> = ({ pages }) => {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const listId: string = useId()
  const results: SearchResult[] = useMemo(() => searchDocs(pages, query), [pages, query])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing: boolean = !!(e.target as HTMLElement).closest?.(
        'input,textarea,select,[contenteditable]',
      )
      const ctrlK: boolean = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() == 'k'
      if (!ctrlK && !(e.key == '/' && !typing)) return
      e.preventDefault()
      setOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView?.({ block: 'nearest' })
  }, [active])

  function close() {
    setOpen(false)
    setQuery('')
    setActive(0)
  }
  function onKeyDown(e: React.KeyboardEvent) {
    const count: number = results.length
    if (e.key == 'ArrowDown' && count) setActive((a) => (a + 1) % count)
    else if (e.key == 'ArrowUp' && count) setActive((a) => (a + count - 1) % count)
    else if (e.key == 'Enter' && results[active]) {
      window.location.hash = results[active].href
      close()
    } else return
    e.preventDefault()
  }

  return (
    <>
      <button
        type='button'
        aria-keyshortcuts='Control+K'
        onClick={() => setOpen(true)}
        className='flex h-control items-center gap-6 rounded-control border border-border bg-surface-sunken px-control-x text-sm text-fg-muted hover:border-border-strong hover:text-fg focus-visible:ushell-focus'
      >
        Search
        <kbd className='font-sans text-xs text-fg-subtle'>Ctrl K</kbd>
      </button>
      <Dialog
        open={open}
        onClose={close}
        title='Search the documentation'
        initialFocusRef={input}
        width='40rem'
        top='10vh'
      >
        <div className='flex flex-col gap-3 pt-1'>
          <input
            ref={input}
            type='text'
            role='combobox'
            aria-label='Search pages, examples and props'
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete='list'
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            autoComplete='off'
            placeholder='Component, example or prop, e.g. maxRecords'
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            className='ushell-input h-control w-full px-control-x text-control outline-none focus:ushell-focus'
          />
          <ul
            ref={list}
            id={listId}
            role='listbox'
            aria-label='Results'
            className='m-0 h-[50vh] list-none overflow-y-auto p-0'
          >
            {results.map((r, i) => (
              <li
                key={r.key}
                id={`${listId}-${i}`}
                role='option'
                aria-selected={i == active}
                onMouseMove={() => setActive(i)}
              >
                <a
                  href={r.href}
                  tabIndex={-1}
                  onClick={close}
                  className={cx(
                    'flex items-baseline gap-3 rounded-control px-3 py-2 text-fg no-underline',
                    i == active && 'bg-primary-subtle',
                  )}
                >
                  <span className='flex min-w-0 flex-1 flex-col'>
                    <span className={cx('text-sm font-medium', r.kind == 'prop' && 'font-mono')}>
                      {r.title}
                    </span>
                    <span className='truncate text-xs text-fg-muted'>{r.text}</span>
                  </span>
                  <span className='shrink-0 text-xs text-fg-subtle'>{kindLabels[r.kind]}</span>
                </a>
              </li>
            ))}
            {results.length == 0 && (
              <li role='presentation' className='px-3 py-2 text-sm text-fg-muted'>
                {query.trim()
                  ? `Nothing found for "${query.trim()}".`
                  : 'Searches all areas. ↑ ↓ select, Enter opens.'}
              </li>
            )}
          </ul>
        </div>
      </Dialog>
    </>
  )
}

export default DocsSearch
