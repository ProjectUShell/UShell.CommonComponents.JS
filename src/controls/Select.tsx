import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  size as sizeMiddleware,
  useDismiss,
  useFloating,
  useInteractions,
} from '@floating-ui/react'
import {
  ControlSize,
  cx,
  innerInputClassName,
  inputFrameClassName,
  withOwnWidth,
} from './controlStyles'
import { useControlA11y } from './FormField'
import Spinner from './Spinner'
import { copyToClipboard, splitValueList } from './clipboard'

export interface SelectOption<T = any> {
  value: T
  label: string
  /** second line in the list */
  description?: string
  disabled?: boolean
  /** options with the same group are listed under a group header (keep them adjacent) */
  group?: string
  /** element before the label, e.g. an icon or a color dot */
  icon?: React.ReactNode
}

interface SelectBaseProps<T> {
  options: SelectOption<T>[]
  placeholder?: string
  /** text input to filter the options; default: on when there are more than 7 options */
  searchable?: boolean
  /** shows a clear button when something is selected */
  clearable?: boolean
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  required?: boolean
  size?: ControlSize
  /** shown when no option matches the search text */
  noOptionsText?: string
  /** called with the search text, e.g. for searching on the server (see filterLocally) */
  onSearchChange?: (text: string) => void
  /** filter the options by the search text in the browser (default true; false for server search) */
  filterLocally?: boolean
  /** shows a spinner in the list (e.g. while searching on the server) */
  loading?: boolean
  /** extra content at the end of the list, e.g. a "New ..." button */
  footer?: React.ReactNode
  /** maximal height of the list in px (default 320) */
  maxListHeight?: number
  /** minimal width of the list in px (default: the width of the control) */
  minListWidth?: number
  autoFocus?: boolean
  /** opens the list when the control gets the focus */
  openOnFocus?: boolean
  /** custom rendering of an option in the list */
  renderOption?: (
    option: SelectOption<T>,
    state: { selected: boolean; active: boolean },
  ) => React.ReactNode
  /** accessible name (if there is no FormField label) */
  'aria-label'?: string
  id?: string
  className?: string
  /** called when the list opens or closes */
  onOpenChange?: (open: boolean) => void
  onBlur?: () => void
  /** @deprecated legacy override for the shells of old components: 0 underlined, 1 outlined */
  legacyStyleType?: number
  /** @deprecated legacy override for the shells of old components: background classes */
  legacyBgClassName?: string
}

export interface SingleSelectProps<T = any> extends SelectBaseProps<T> {
  multiple?: false
  /** the selected value (controlled); null = nothing */
  value?: T | null
  defaultValue?: T | null
  onChange?: (value: T | null, option: SelectOption<T> | null) => void
}

export interface MultiSelectProps<T = any> extends SelectBaseProps<T> {
  multiple: true
  value?: T[]
  defaultValue?: T[]
  onChange?: (values: T[], options: SelectOption<T>[]) => void
  /** chips shown in the control before "+n" (default 3) */
  maxChips?: number
  /** "Select all" / "None" in the list */
  showSelectAll?: boolean
  /**
   * lists of values: pasting text with several values (separated by `valueSeparator`, new lines or
   * tabs - e.g. a column copied from Excel) into the search field selects the matching options (by
   * value or label); "Copy" in the list copies the selected values
   */
  copyPaste?: boolean
  /** separator for copyPaste (default ',') */
  valueSeparator?: string
  /** "Selected only" toggle in the list: shows only the selected options */
  showSelectedOnlyToggle?: boolean
}

export type SelectProps<T = any> = SingleSelectProps<T> | MultiSelectProps<T>

/** value equality: identity, or same JSON for objects (values from a server are new objects) */
export function selectValueEquals(a: any, b: any): boolean {
  if (a === b) return true
  if (a && b && typeof a == 'object' && typeof b == 'object') {
    try {
      return JSON.stringify(a) == JSON.stringify(b)
    } catch {
      return false
    }
  }
  return false
}

const chevron = (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4 shrink-0'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.5'
    aria-hidden='true'
  >
    <path d='M4 6l4 4 4-4' strokeLinecap='round' strokeLinejoin='round'></path>
  </svg>
)
const cross = (
  <svg
    viewBox='0 0 16 16'
    className='h-3.5 w-3.5'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.75'
    aria-hidden='true'
  >
    <path d='M4 4l8 8M12 4l-8 8' strokeLinecap='round'></path>
  </svg>
)
const check = (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4 shrink-0'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    aria-hidden='true'
  >
    <path d='M4 8.5l2.5 2.5L12 5.5' strokeLinecap='round' strokeLinejoin='round'></path>
  </svg>
)

/**
 * Selection of one value (default) or several values (`multiple`) from a list: a combobox with
 * search, keyboard navigation (arrows, Home/End, Enter, Escape, Backspace removes the last chip),
 * groups, descriptions and an optional footer. The list is positioned with @floating-ui and
 * rendered in a portal (not clipped by scroll containers).
 *
 * @example
 * <Select options={countries} value={country} onChange={setCountry} placeholder='Country' clearable />
 * <Select multiple options={roles} value={roles} onChange={setRoles} showSelectAll />
 */
function Select<T = any>(props: MultiSelectProps<T>): React.JSX.Element
function Select<T = any>(props: SingleSelectProps<T>): React.JSX.Element
function Select<T = any>(props: SelectProps<T>): React.JSX.Element {
  const {
    options,
    placeholder,
    searchable = options.length > 7,
    clearable = false,
    readOnly = false,
    size = 'medium',
    noOptionsText = 'No matches',
    onSearchChange,
    filterLocally = true,
    loading = false,
    footer,
    maxListHeight = 320,
    minListWidth,
    autoFocus,
    openOnFocus = false,
    renderOption,
    id,
    className,
    onOpenChange,
    onBlur,
    legacyStyleType,
    legacyBgClassName,
  } = props
  const multiple: boolean = props.multiple === true
  const a11y = useControlA11y({
    id,
    invalid: props.invalid,
    required: props.required,
    disabled: props.disabled,
  })
  const listId: string = useId()

  // ---- value (controlled or own)
  const [ownValues, setOwnValues] = useState<T[]>(() =>
    multiple
      ? [...(((props as MultiSelectProps<T>).defaultValue as T[]) ?? [])]
      : (props as SingleSelectProps<T>).defaultValue != null
        ? [(props as SingleSelectProps<T>).defaultValue as T]
        : [],
  )
  const controlled: boolean = props.value !== undefined
  const values: T[] = controlled
    ? multiple
      ? ((props.value as T[]) ?? [])
      : props.value === null || props.value === undefined
        ? []
        : [props.value as T]
    : ownValues
  const isSelected = (v: T): boolean => values.some((x) => selectValueEquals(x, v))
  const selectedOptions: SelectOption<T>[] = values.map(
    (v) =>
      options.find((o) => selectValueEquals(o.value, v)) ?? { value: v, label: String(v ?? '') },
  )

  function emit(newValues: T[]) {
    if (!controlled) setOwnValues(newValues)
    const newOptions: SelectOption<T>[] = newValues.map(
      (v) =>
        options.find((o) => selectValueEquals(o.value, v)) ?? { value: v, label: String(v ?? '') },
    )
    if (multiple) (props as MultiSelectProps<T>).onChange?.(newValues, newOptions)
    else (props as SingleSelectProps<T>).onChange?.(newValues[0] ?? null, newOptions[0] ?? null)
  }

  // ---- list state
  const multiProps: MultiSelectProps<T> | null = multiple ? (props as MultiSelectProps<T>) : null
  const valueSeparator: string = multiProps?.valueSeparator ?? ','
  const [selectedOnly, setSelectedOnly] = useState<boolean>(false)
  /** short status in the list header (paste / copy result), announced by screen readers */
  const [listInfo, setListInfo] = useState<string>('')
  const [open, setOpenState] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState<number>(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const interactive: boolean = !a11y.disabled && !readOnly

  function setOpen(o: boolean) {
    if (o && !interactive) return
    setOpenState(o)
    onOpenChange?.(o)
    if (!o) {
      setQuery('')
      onSearchChange?.('')
      setListInfo('')
    }
  }

  /** pasted list of values -> select the matching options; false: no list (normal paste) */
  function pasteValues(text: string): boolean {
    const parts: string[] = splitValueList(text, valueSeparator)
    if (parts.length < 2) return false
    const all: T[] = [...values]
    let found: number = 0
    parts.forEach((part) => {
      const lower: string = part.toLowerCase()
      const option: SelectOption<T> | undefined =
        options.find((o) => !o.disabled && String(o.value) == part) ??
        options.find((o) => !o.disabled && o.label.toLowerCase() == lower)
      if (!option) return
      found++
      if (!all.some((v) => selectValueEquals(v, option.value))) all.push(option.value)
    })
    emit(all)
    setListInfo(`${found} of ${parts.length} pasted values found`)
    if (!open) setOpen(true)
    return true
  }

  const filtered: SelectOption<T>[] = useMemo(() => {
    const q: string = query.trim().toLowerCase()
    const base: SelectOption<T>[] = selectedOnly && multiple ? selectedOptions : options
    if (!q || !filterLocally) return base
    return base.filter(
      (o) => o.label.toLowerCase().includes(q) || (o.description ?? '').toLowerCase().includes(q),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options, query, filterLocally, selectedOnly, multiple, JSON.stringify(values)])

  // active option: the selected one (or the first enabled) when the list opens / the filter changes
  useEffect(() => {
    if (!open) return
    const selectedIndex: number = filtered.findIndex((o) => isSelected(o.value) && !o.disabled)
    setActiveIndex(
      selectedIndex >= 0 && !query ? selectedIndex : filtered.findIndex((o) => !o.disabled),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, filtered])

  useEffect(() => {
    if (!open || activeIndex < 0) return
    const el: Element | null | undefined = listRef.current?.querySelector(
      `[data-index="${activeIndex}"]`,
    )
    el?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIndex, open])

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: 'bottom-start',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(4),
      flip({ padding: 8 }),
      sizeMiddleware({
        padding: 8,
        apply({ rects, availableHeight, elements }) {
          Object.assign(elements.floating.style, {
            minWidth: Math.max(rects.reference.width, minListWidth ?? 0) + 'px',
            maxHeight: Math.max(120, Math.min(availableHeight, maxListHeight)) + 'px',
          })
        },
      }),
    ],
  })
  const dismiss = useDismiss(context)
  const { getReferenceProps, getFloatingProps } = useInteractions([dismiss])

  function move(delta: number) {
    if (filtered.length == 0) return
    let i: number = activeIndex
    for (let n = 0; n < filtered.length; n++) {
      i = (i + delta + filtered.length) % filtered.length
      if (!filtered[i].disabled) break
    }
    setActiveIndex(i)
  }

  function choose(option: SelectOption<T>) {
    if (option.disabled) return
    if (multiple) {
      emit(
        isSelected(option.value)
          ? values.filter((v) => !selectValueEquals(v, option.value))
          : [...values, option.value],
      )
      setQuery('')
      onSearchChange?.('')
      inputRef.current?.focus()
    } else {
      emit([option.value])
      setOpen(false)
      inputRef.current?.focus()
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!interactive) return
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!open) setOpen(true)
        else move(1)
        break
      case 'ArrowUp':
        e.preventDefault()
        if (!open) setOpen(true)
        else move(-1)
        break
      case 'Home':
        if (open) {
          e.preventDefault()
          setActiveIndex(filtered.findIndex((o) => !o.disabled))
        }
        break
      case 'End':
        if (open) {
          e.preventDefault()
          for (let i = filtered.length - 1; i >= 0; i--)
            if (!filtered[i].disabled) {
              setActiveIndex(i)
              break
            }
        }
        break
      case 'Enter':
        if (open && activeIndex >= 0 && filtered[activeIndex]) {
          e.preventDefault()
          choose(filtered[activeIndex])
        } else if (!open) {
          e.preventDefault()
          setOpen(true)
        }
        break
      case ' ':
        if (!searchable) {
          e.preventDefault()
          if (!open) setOpen(true)
          else if (activeIndex >= 0 && filtered[activeIndex]) choose(filtered[activeIndex])
        }
        break
      case 'Escape':
        if (open) {
          e.preventDefault()
          e.stopPropagation()
          setOpen(false)
        }
        break
      case 'Tab':
        if (open) setOpen(false)
        break
      case 'Backspace':
        if (multiple && query == '' && values.length > 0) emit(values.slice(0, -1))
        break
    }
  }

  const maxChips: number = (props as MultiSelectProps<T>).maxChips ?? 3
  const singleLabel: string = !multiple && selectedOptions[0] ? selectedOptions[0].label : ''
  const inputText: string = open && searchable ? query : multiple ? query : singleLabel
  const showClear: boolean = clearable && interactive && values.length > 0
  const activeId: string | undefined =
    open && activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined

  let lastGroup: string | undefined = undefined
  return (
    <>
      <div
        ref={refs.setReference}
        className={withOwnWidth(
          cx(
            inputFrameClassName({
              invalid: a11y.invalid,
              disabled: a11y.disabled,
              readOnly,
              size,
              styleType: legacyStyleType,
              bgClassName: legacyBgClassName,
            }),
            multiple && 'h-auto! min-h-control flex-wrap py-[3px]',
            interactive && 'cursor-pointer',
            className,
          ),
          className,
        )}
        {...getReferenceProps({
          onMouseDown: (e: React.MouseEvent) => {
            if (
              !interactive ||
              (e.target as HTMLElement).closest('[data-select-chip-remove],[data-select-clear]')
            )
              return
            e.preventDefault()
            inputRef.current?.focus()
            setOpen(!open)
          },
        })}
      >
        {!multiple && selectedOptions[0]?.icon && !(open && searchable && query) && (
          <span className='flex shrink-0 items-center'>{selectedOptions[0].icon}</span>
        )}
        {multiple &&
          selectedOptions.slice(0, maxChips).map((o, i) => (
            <span
              key={i}
              className='inline-flex max-w-[12rem] items-center gap-0.5 rounded-control bg-selected py-px pl-1.5 pr-0.5 text-xs text-fg'
            >
              <span className='truncate'>{o.label}</span>
              {interactive && (
                <button
                  type='button'
                  tabIndex={-1}
                  data-select-chip-remove=''
                  aria-label={`Remove ${o.label}`}
                  className='rounded-control p-0.5 text-fg-muted hover:bg-hover hover:text-fg'
                  onClick={() => emit(values.filter((v) => !selectValueEquals(v, o.value)))}
                >
                  {cross}
                </button>
              )}
            </span>
          ))}
        {multiple && selectedOptions.length > maxChips && (
          <span
            className='text-xs text-fg-muted'
            title={selectedOptions
              .slice(maxChips)
              .map((o) => o.label)
              .join(', ')}
          >
            +{selectedOptions.length - maxChips}
          </span>
        )}
        <input
          ref={inputRef}
          id={a11y.id}
          role='combobox'
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-haspopup='listbox'
          aria-autocomplete={searchable ? 'list' : 'none'}
          aria-activedescendant={activeId}
          aria-invalid={a11y.invalid || undefined}
          aria-required={a11y.required || undefined}
          aria-describedby={a11y.describedBy}
          aria-label={props['aria-label']}
          autoComplete='off'
          autoFocus={autoFocus}
          disabled={a11y.disabled}
          readOnly={!searchable || readOnly}
          placeholder={
            open && searchable && !multiple
              ? singleLabel || placeholder
              : values.length == 0
                ? placeholder
                : undefined
          }
          value={inputText}
          className={cx(
            innerInputClassName,
            multiple ? 'h-5' : 'h-full',
            // closed: no second line only for the empty input
            multiple && (open || values.length == 0) && 'min-w-[4rem]',
            (!searchable || readOnly) && 'cursor-pointer caret-transparent',
            !multiple && !open && 'truncate',
          )}
          onChange={(e) => {
            setQuery(e.target.value)
            onSearchChange?.(e.target.value)
            if (!open) setOpen(true)
          }}
          onFocus={() => {
            if (openOnFocus && !open) setOpen(true)
          }}
          onBlur={() => onBlur?.()}
          onKeyDown={onKeyDown}
          onPaste={
            multiProps?.copyPaste && interactive
              ? (e) => {
                  if (pasteValues(e.clipboardData.getData('text'))) e.preventDefault()
                }
              : undefined
          }
        ></input>
        {loading && !open && <Spinner size='small' className='text-fg-muted'></Spinner>}
        {showClear && (
          <button
            type='button'
            tabIndex={-1}
            data-select-clear=''
            aria-label='Clear selection'
            className='flex shrink-0 items-center rounded-control p-0.5 text-fg-subtle hover:bg-hover hover:text-fg'
            onClick={() => {
              emit([])
              inputRef.current?.focus()
            }}
          >
            {cross}
          </button>
        )}
        {!readOnly && (
          <span
            className={cx(
              'text-fg-muted transition-transform',
              open && 'rotate-180',
              multiple && 'ml-auto',
            )}
          >
            {chevron}
          </span>
        )}
      </div>
      {open && (
        <FloatingPortal>
          <div
            ref={(el) => {
              refs.setFloating(el)
              ;(listRef as React.MutableRefObject<HTMLDivElement | null>).current = el
            }}
            style={floatingStyles}
            className='z-[10000] flex flex-col overflow-hidden rounded-control border border-border bg-surface-raised text-control text-fg shadow-overlay'
            {...getFloatingProps()}
          >
            {multiProps &&
              (multiProps.showSelectAll ||
                multiProps.copyPaste ||
                multiProps.showSelectedOnlyToggle) && (
                <div className='flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-2 py-1 text-xs'>
                  {multiProps.showSelectAll && (
                    <>
                      <button
                        type='button'
                        tabIndex={-1}
                        className='text-primary-text hover:underline'
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          const all: T[] = [...values]
                          filtered.forEach((o) => {
                            if (!o.disabled && !all.some((v) => selectValueEquals(v, o.value)))
                              all.push(o.value)
                          })
                          emit(all)
                        }}
                      >
                        Select all
                      </button>
                      <button
                        type='button'
                        tabIndex={-1}
                        className='text-primary-text hover:underline'
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => emit([])}
                      >
                        None
                      </button>
                    </>
                  )}
                  {multiProps.showSelectedOnlyToggle && (
                    <button
                      type='button'
                      tabIndex={-1}
                      aria-pressed={selectedOnly}
                      className={cx(
                        'hover:underline',
                        selectedOnly ? 'font-semibold text-primary-text' : 'text-primary-text',
                      )}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setSelectedOnly((x) => !x)}
                    >
                      {selectedOnly ? 'Show all' : 'Selected only'}
                    </button>
                  )}
                  {multiProps.copyPaste && (
                    <button
                      type='button'
                      tabIndex={-1}
                      disabled={values.length == 0}
                      title={`Copy the selected values (separated by '${valueSeparator}'); paste a list into the search field to select values`}
                      className='text-primary-text hover:underline disabled:cursor-not-allowed disabled:opacity-50'
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={async () => {
                        const ok: boolean = await copyToClipboard(
                          values.map((v) => String(v)).join(valueSeparator),
                        )
                        setListInfo(ok ? `${values.length} values copied` : 'Copying failed')
                      }}
                    >
                      Copy
                    </button>
                  )}
                  <span role='status' aria-live='polite' className='ml-auto text-fg-muted'>
                    {listInfo || `${values.length} selected`}
                  </span>
                </div>
              )}
            <div
              id={listId}
              role='listbox'
              aria-multiselectable={multiple || undefined}
              className='min-h-0 flex-1 overflow-y-auto py-1'
            >
              {loading && (
                <div className='flex items-center gap-2 px-3 py-1.5 text-fg-muted'>
                  <Spinner size='small'></Spinner> Loading…
                </div>
              )}
              {!loading && filtered.length == 0 && (
                <div className='px-3 py-1.5 text-fg-muted'>{noOptionsText}</div>
              )}
              {filtered.map((o, index) => {
                const selected: boolean = isSelected(o.value)
                const active: boolean = index == activeIndex
                const header: React.ReactNode =
                  o.group !== undefined && o.group !== lastGroup ? (
                    <div
                      role='presentation'
                      className='px-3 pb-0.5 pt-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle'
                    >
                      {o.group}
                    </div>
                  ) : null
                lastGroup = o.group
                return (
                  <React.Fragment key={index}>
                    {header}
                    <div
                      id={`${listId}-opt-${index}`}
                      data-index={index}
                      role='option'
                      aria-selected={selected}
                      aria-disabled={o.disabled || undefined}
                      className={cx(
                        'mx-1 flex cursor-pointer items-center gap-2 rounded-control px-2 py-1.5',
                        active && 'bg-hover',
                        selected && !multiple && 'text-primary-text font-medium',
                        o.disabled && 'cursor-not-allowed opacity-50',
                      )}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseMove={() =>
                        !o.disabled && activeIndex != index && setActiveIndex(index)
                      }
                      onClick={() => choose(o)}
                    >
                      {renderOption ? (
                        renderOption(o, { selected, active })
                      ) : (
                        <>
                          {multiple && (
                            <span
                              className={cx(
                                'flex h-4 w-4 shrink-0 items-center justify-center rounded-[min(var(--us-radius-control),4px)] border',
                                selected
                                  ? 'border-primary bg-primary text-primary-fg'
                                  : 'border-input-border bg-input',
                              )}
                            >
                              {selected && check}
                            </span>
                          )}
                          {o.icon && <span className='flex shrink-0 items-center'>{o.icon}</span>}
                          <span className='flex min-w-0 flex-1 flex-col'>
                            <span className='truncate'>{o.label}</span>
                            {o.description && (
                              <span className='truncate text-xs text-fg-muted'>
                                {o.description}
                              </span>
                            )}
                          </span>
                          {!multiple && selected && (
                            <span className='text-primary-text'>{check}</span>
                          )}
                        </>
                      )}
                    </div>
                  </React.Fragment>
                )
              })}
            </div>
            {footer && (
              <div
                className='shrink-0 border-t border-border p-1'
                onMouseDown={(e) => e.preventDefault()}
              >
                {footer}
              </div>
            )}
          </div>
        </FloatingPortal>
      )}
    </>
  )
}

export default Select
