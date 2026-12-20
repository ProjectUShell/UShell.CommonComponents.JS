import React, { useEffect, useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import Button from '../controls/Button'
import IconButton from '../controls/IconButton'
import MenuButton from '../controls/MenuButton'
import TextInput from '../controls/TextInput'
import { ControlSize } from '../controls/controlStyles'
import { loadJson, saveJson } from '../_Utilities/SafeStorage'

/**
 * Saved filters per entity in the browser storage. The format is the one of the former guifad
 * QueryLibrary ('QueryLib_<entity>': { name: LogicalExpression[] }), so saved queries stay available.
 */
export type SavedFilterMap = { [name: string]: LogicalExpression[] }

export function savedFiltersKey(entityName: string): string {
  return 'QueryLib_' + entityName
}

export function loadSavedFilters(entityName: string): SavedFilterMap {
  const parsed: any = loadJson<any>(savedFiltersKey(entityName), {})
  return parsed && typeof parsed == 'object' && !Array.isArray(parsed) ? parsed : {}
}

export function storeSavedFilters(entityName: string, filters: SavedFilterMap): void {
  saveJson(savedFiltersKey(entityName), filters)
}

export interface SavedFiltersProps {
  /** the filters are saved per entity */
  entityName: string
  /** the filters that "Save" stores together (empty: nothing to save) */
  current: LogicalExpression[] | LogicalExpression | null | undefined
  /** a saved filter was chosen: its parts (combine them with AND, or show one chip each) */
  onApply: (expressions: LogicalExpression[], name: string) => void
  size?: ControlSize
  label?: string
  disabled?: boolean
}

const BookmarkIcon = () => (
  <svg
    viewBox='0 0 16 16'
    className='h-3.5 w-3.5'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.6'
    aria-hidden='true'
  >
    <path d='M4 2.5h8v11l-4-2.8-4 2.8z' strokeLinejoin='round' />
  </svg>
)
const RemoveIcon = () => (
  <svg
    viewBox='0 0 16 16'
    className='h-3.5 w-3.5'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.8'
    aria-hidden='true'
  >
    <path d='M4 4l8 8M12 4l-8 8' strokeLinecap='round' />
  </svg>
)

/**
 * A menu of the filters the user saved for an entity: apply, save the current filter under a name,
 * delete. Works with `FilterBuilder` / `DataSourceTable` (`savedFilters`).
 */
const SavedFilters: React.FC<SavedFiltersProps> = ({
  entityName,
  current,
  onApply,
  size = 'small',
  label = 'Saved filters',
  disabled,
}) => {
  const [filters, setFilters] = useState<SavedFilterMap>(() => loadSavedFilters(entityName))
  const [name, setName] = useState('')
  useEffect(() => setFilters(loadSavedFilters(entityName)), [entityName])

  const update = (next: SavedFilterMap) => {
    setFilters(next)
    storeSavedFilters(entityName, next)
  }
  const names: string[] = Object.keys(filters).sort((a, b) => a.localeCompare(b))
  const trimmed: string = name.trim()
  const parts: LogicalExpression[] = (Array.isArray(current) ? current : [current]).filter(
    (e): e is LogicalExpression => !!e,
  )
  const hasCurrent: boolean = parts.length > 0
  const save = () => {
    if (!trimmed || !hasCurrent) return
    update({ ...filters, [trimmed]: parts })
    setName('')
  }

  return (
    <MenuButton
      label={label}
      icon={<BookmarkIcon />}
      size={size}
      variant='subtle'
      disabled={disabled}
    >
      {(close) => (
        <div className='flex w-72 flex-col gap-2 p-2' onKeyDown={(e) => e.stopPropagation()}>
          {names.length == 0 ? (
            <div className='px-1 text-sm text-fg-muted'>No saved filters yet.</div>
          ) : (
            <ul
              className='m-0 flex max-h-60 list-none flex-col overflow-auto p-0'
              aria-label={label}
            >
              {names.map((n) => (
                <li key={n} className='flex items-center gap-1'>
                  <button
                    type='button'
                    className='min-w-0 flex-1 truncate rounded-control px-2 py-1 text-left text-sm text-fg outline-none hover:bg-hover focus-visible:ushell-focus'
                    onClick={() => {
                      onApply((filters[n] ?? []).filter((e) => !!e), n)
                      close()
                    }}
                  >
                    {n}
                  </button>
                  <IconButton
                    size='small'
                    variant='subtle'
                    label={`Delete saved filter ${n}`}
                    icon={<RemoveIcon />}
                    onClick={() => {
                      const next: SavedFilterMap = { ...filters }
                      delete next[n]
                      update(next)
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
          <div className='flex items-center gap-2 border-t border-border pt-2'>
            <TextInput
              aria-label='Name of the filter'
              placeholder={hasCurrent ? 'Save current filter as …' : 'Set a filter to save it'}
              size='small'
              disabled={!hasCurrent}
              value={name}
              onChange={(v) => setName(v)}
              onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key == 'Enter') {
                  e.preventDefault()
                  save()
                }
              }}
              className='min-w-0 flex-1'
            />
            <Button size='small' variant='primary' disabled={!hasCurrent || !trimmed} onClick={save}>
              Save
            </Button>
          </div>
          {trimmed && filters[trimmed] && (
            <div className='px-1 text-xs text-fg-muted'>Replaces the saved filter '{trimmed}'.</div>
          )}
        </div>
      )}
    </MenuButton>
  )
}

export default SavedFilters
