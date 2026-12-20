import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LogicalExpression, PaginatedList } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import Select, { SelectOption, selectValueEquals } from '../controls/Select'
import Button from '../controls/Button'
import { ControlSize } from '../controls/controlStyles'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { buildIsInFilter } from '../utils/LogicUtils'
import { combineExpressions } from './columnFilters'
import { searchExpressionOf } from './schemaColumns'

interface LookupSelectBaseProps {
  /** the data source of the referenced entity (e.g. Country for Person.CountryId) */
  dataSource?: IDataSource | null
  /** alternative to dataSource: the manager and the name of the referenced entity */
  dataSourceManager?: IDataSourceManagerWidget | null
  entityName?: string
  /** fixed filter for the entries (e.g. only active ones); combined with the search */
  filter?: LogicalExpression
  /** entries per request (default 50); "Load more" loads the next ones */
  pageSize?: number
  /** sorts the loaded entries by label in the browser (default true) */
  sortByLabel?: boolean
  /** delay of the server search after typing in ms (default 250) */
  searchDelay?: number
  /**
   * shows "New ..." at the end of the list. Called when clicked; return the key of the created entry
   * (or a promise of it) to select it - undefined: just reload the list.
   */
  onCreateNew?: () => unknown | Promise<unknown>
  /** label of the create entry (default 'New ...') */
  createNewLabel?: string
  placeholder?: string
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  required?: boolean
  /** clear button; default: when not required */
  clearable?: boolean
  size?: ControlSize
  autoFocus?: boolean
  /** custom rendering of an entry in the list */
  renderOption?: (
    option: SelectOption<unknown>,
    state: { selected: boolean; active: boolean },
  ) => React.ReactNode
  'aria-label'?: string
  id?: string
  className?: string
  onBlur?: () => void
}

export interface SingleLookupSelectProps extends LookupSelectBaseProps {
  multiple?: false
  /** the selected key (controlled); null = nothing */
  value?: unknown
  onChange?: (value: unknown | null, option: SelectOption<unknown> | null) => void
}

export interface MultiLookupSelectProps extends LookupSelectBaseProps {
  multiple: true
  value?: unknown[]
  onChange?: (values: unknown[], options: SelectOption<unknown>[]) => void
  /** chips shown in the control before "+n" (default 3) */
  maxChips?: number
  /** "Select all" / "None" for the loaded entries */
  showSelectAll?: boolean
  /** paste a list of keys or labels to select them; "Copy" copies the selected keys */
  copyPaste?: boolean
}

export type LookupSelectProps = SingleLookupSelectProps | MultiLookupSelectProps

/** key as text for the label cache (keys from the server may be numbers or objects) */
function keyText(key: unknown): string {
  return typeof key == 'object' ? JSON.stringify(key) : String(key)
}

/**
 * Selects one or several entries of another entity (lookup / foreign key) from a data source, e.g.
 * a FUSE-fx repository: the entries are its `getEntityRefs` (key + label). Loads when the list
 * opens, searches on the server while typing (the search fields of the referenced entity), loads
 * more on demand and shows the labels of selected keys that are not loaded (yet).
 *
 * @example
 * <LookupSelect dataSourceManager={manager} entityName='Country' value={countryId}
 *   onChange={setCountryId} />
 */
function LookupSelect(props: LookupSelectProps): React.JSX.Element {
  const {
    dataSourceManager,
    entityName,
    filter,
    pageSize = 50,
    sortByLabel = true,
    searchDelay = 250,
    onCreateNew,
    createNewLabel = 'New ...',
    required,
    clearable,
  } = props
  const multiple: boolean = props.multiple === true
  const dataSource: IDataSource | null | undefined = useMemo(
    () =>
      props.dataSource ??
      (entityName ? (dataSourceManager?.tryGetDataSource(entityName) ?? null) : null),
    [props.dataSource, dataSourceManager, entityName],
  )

  const selectedKeys: unknown[] = multiple
    ? ((props.value as unknown[] | undefined) ?? [])
    : props.value === null || props.value === undefined || props.value === ''
      ? []
      : [props.value]

  // ---- loaded entries (the current search), labels of known keys
  const [entries, setEntries] = useState<SelectOption<unknown>[]>([])
  const [total, setTotal] = useState<number>(0)
  const [page, setPage] = useState<number>(1)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState<string>('')
  const [opened, setOpened] = useState<boolean>(false)
  const [reloadKey, setReloadKey] = useState<number>(0)
  const [labels, setLabels] = useState<Map<string, string>>(() => new Map())
  const requestId = useRef<number>(0)

  const filterKey: string = JSON.stringify(filter ?? null)

  const load = useCallback(
    (text: string, pageNumber: number) => {
      if (!dataSource) return
      const id: number = ++requestId.current
      setLoading(true)
      setError(null)
      const searchFilter: LogicalExpression | undefined =
        text && dataSource.entitySchema
          ? (searchExpressionOf(dataSource.entitySchema, text) ?? undefined)
          : undefined
      Promise.resolve()
        .then(() =>
          dataSource.getEntityRefs(combineExpressions([filter, searchFilter]), {
            pageNumber,
            pageSize,
          }),
        )
        .then((r: PaginatedList) => {
          if (id != requestId.current) return
          const loaded: SelectOption<unknown>[] = (r?.page ?? []).map((ref: any) => ({
            value: ref.key,
            label: String(ref.label ?? ref.key),
          }))
          if (sortByLabel) loaded.sort((a, b) => a.label.localeCompare(b.label))
          setEntries((old) => (pageNumber == 1 ? loaded : [...old, ...loaded]))
          setTotal(r?.total ?? loaded.length)
          setPage(pageNumber)
          setLabels((old) => {
            const next = new Map(old)
            loaded.forEach((o) => next.set(keyText(o.value), o.label))
            return next
          })
        })
        .catch((e: any) => {
          if (id == requestId.current) setError(String(e?.message ?? e))
        })
        .finally(() => {
          if (id == requestId.current) setLoading(false)
        })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataSource, filterKey, pageSize, sortByLabel],
  )

  // first page when the list opens (not before: big forms would load every lookup at once),
  // again after the search text changed (delayed) or the source / filter changed
  useEffect(() => {
    if (!opened) return
    const t = setTimeout(() => load(search, 1), search ? searchDelay : 0)
    return () => clearTimeout(t)
  }, [opened, search, load, searchDelay, reloadKey])

  // labels of selected keys that are not loaded: one request for the missing ones (single keys)
  const missingKeys: unknown[] = selectedKeys.filter((k) => !labels.has(keyText(k)))
  const missingSignature: string = JSON.stringify(missingKeys)
  useEffect(() => {
    if (!dataSource || missingKeys.length == 0) return
    const keyFields: string[] = dataSource.entitySchema
      ? EntitySchemaService.getPrimaryKeyProps(dataSource.entitySchema)
      : []
    if (keyFields.length != 1) return
    let cancelled = false
    Promise.resolve()
      .then(() =>
        dataSource.getEntityRefs(buildIsInFilter(keyFields[0], missingKeys), {
          pageNumber: 1,
          pageSize: missingKeys.length,
        }),
      )
      .then((r: PaginatedList) => {
        if (cancelled) return
        setLabels((old) => {
          const next = new Map(old)
          ;(r?.page ?? []).forEach((ref: any) =>
            next.set(keyText(ref.key), String(ref.label ?? ref.key)),
          )
          // unknown keys keep their raw value as label (no endless reloading)
          missingKeys.forEach((k) => {
            if (!next.has(keyText(k))) next.set(keyText(k), String(k))
          })
          return next
        })
      })
      .catch(() => {
        if (cancelled) return
        setLabels((old) => {
          const next = new Map(old)
          missingKeys.forEach((k) => next.set(keyText(k), String(k)))
          return next
        })
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSource, missingSignature])

  // the options: the loaded entries + selected ones that are not among them (with their label)
  const options: SelectOption<unknown>[] = useMemo(() => {
    const extra: SelectOption<unknown>[] = selectedKeys
      .filter((k) => !entries.some((e) => selectValueEquals(e.value, k)))
      .map((k) => ({ value: k, label: labels.get(keyText(k)) ?? '…' }))
    return [...extra, ...entries]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, labels, JSON.stringify(selectedKeys)])

  async function createNew() {
    if (!onCreateNew) return
    try {
      const key: unknown = await onCreateNew()
      setReloadKey((r) => r + 1)
      if (key === undefined || key === null) return
      if (multiple) {
        ;(props as MultiLookupSelectProps).onChange?.(
          [...selectedKeys, key],
          [...selectedKeys, key].map(
            (k) => options.find((o) => selectValueEquals(o.value, k)) ?? { value: k, label: '' },
          ),
        )
      } else {
        ;(props as SingleLookupSelectProps).onChange?.(key, { value: key, label: '' })
      }
    } catch (e: any) {
      setError(String(e?.message ?? e))
    }
  }

  const footer: React.ReactNode =
    error || entries.length < total || onCreateNew ? (
      <div className='flex flex-col gap-1'>
        {error && (
          <div role='alert' className='px-2 py-1 text-xs text-danger'>
            {error}
          </div>
        )}
        {!error && entries.length < total && (
          <Button
            size='small'
            variant='subtle'
            fullWidth
            loading={loading && page >= 1 && entries.length > 0}
            onClick={() => load(search, page + 1)}
          >
            Load more ({entries.length} of {total})
          </Button>
        )}
        {onCreateNew && (
          <Button size='small' variant='subtle' fullWidth onClick={() => createNew()}>
            {createNewLabel}
          </Button>
        )}
      </div>
    ) : undefined

  const common = {
    options,
    placeholder: props.placeholder,
    disabled: props.disabled || !dataSource,
    readOnly: props.readOnly,
    invalid: props.invalid,
    required,
    clearable: clearable ?? !required,
    size: props.size,
    autoFocus: props.autoFocus,
    renderOption: props.renderOption,
    'aria-label': props['aria-label'],
    id: props.id,
    className: props.className,
    onBlur: props.onBlur,
    searchable: true,
    filterLocally: false,
    loading: loading && entries.length == 0,
    noOptionsText: loading ? 'Loading…' : search ? 'No matches' : 'No entries',
    footer,
    onSearchChange: (text: string) => setSearch(text),
    onOpenChange: (o: boolean) => {
      if (o) setOpened(true)
      else setSearch('')
    },
  }

  if (multiple) {
    const p = props as MultiLookupSelectProps
    return (
      <Select<unknown>
        {...common}
        multiple
        value={selectedKeys}
        onChange={(values, selected) => p.onChange?.(values, selected)}
        maxChips={p.maxChips}
        showSelectAll={p.showSelectAll}
        copyPaste={p.copyPaste}
      ></Select>
    )
  }
  const p = props as SingleLookupSelectProps
  return (
    <Select<unknown>
      {...common}
      value={selectedKeys.length > 0 ? selectedKeys[0] : null}
      onChange={(value, option) => p.onChange?.(value, option)}
    ></Select>
  )
}

export default LookupSelect
