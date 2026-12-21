import { useEffect, useMemo, useRef, useState } from 'react'
import { SchemaRoot } from 'fusefx-modeldescription'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import { formatCellValue } from '../controls/dataTableModel'
import { showToast } from '../controls/Toast'
import { SchemaColumn } from './schemaColumns'

/**
 * Changed records are shown at once and saved in the background, one after the other. When saving fails, the
 * stored state is shown again and a message.
 */
export function useOptimisticUpdates<T>(
  dataSource: IDataSource | null | undefined,
  options: {
    records: T[]
    idOf: (record: T) => string | number
    reload: () => void
    /** title of the message, e.g. "The card could not be moved" */
    failureTitle: string
  },
): {
  /** the loaded records with the changes that are being saved */
  records: T[]
  save: (changed: T[], onSaved?: () => void) => void
} {
  const { records, reload, failureTitle } = options
  const idOf = (r: T): string => String(options.idOf(r))
  const [changed, setChanged] = useState<Map<string, T>>(new Map())
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const pending = useRef(0)
  const mounted = useRef(true)
  const reloadNow = useRef(reload)
  reloadNow.current = reload
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  // the loaded records contain the saved changes
  useEffect(() => {
    if (pending.current == 0) setChanged((c) => (c.size == 0 ? c : new Map()))
  }, [records])
  const merged: T[] = useMemo(
    () => (changed.size == 0 ? records : records.map((r) => changed.get(idOf(r)) ?? r)),
    [records, changed],
  )

  function save(list: T[], onSaved?: () => void): void {
    if (!dataSource) return
    setChanged((c) => {
      const next = new Map(c)
      list.forEach((r) => next.set(idOf(r), r))
      return next
    })
    pending.current++
    // one after the other: a later change must not be overtaken by an earlier one
    queue.current = queue.current.then(async () => {
      let failure: unknown = null
      try {
        for (const record of list) {
          const ok: unknown = await dataSource.entityUpdateMethod(record as any)
          if (ok === false) throw new Error('The data source did not accept the change.')
        }
      } catch (e) {
        failure = e ?? new Error('unknown error')
      }
      pending.current--
      if (!mounted.current) return
      if (failure) {
        console.error(failureTitle, failure)
        const text: string = String((failure as any)?.message ?? failure)
        showToast({ level: 'danger', title: failureTitle, message: text })
      } else {
        onSaved?.()
      }
      // the stored state, also of other users; after a failure without the refused change
      if (pending.current == 0) {
        if (failure) setChanged(new Map())
        reloadNow.current()
      }
    })
  }
  return { records: merged, save }
}

/** the text of a field as in a table: labels of lookups and known values, formats of the schema */
export function recordText<T>(
  columns: SchemaColumn<T>[],
  record: T,
  fieldName: string | undefined,
  locale?: string,
): string {
  const c: SchemaColumn<T> | undefined = columnOf(columns, fieldName)
  if (!c) return ''
  const value: unknown = c.value!(record)
  if (c.type == 'boolean') return c.choices?.find((x) => x.value === value)?.label ?? ''
  return c.render && (c.lookupEntityName || c.choices)
    ? String(c.render(value as any, record, undefined as any))
    : formatCellValue(value, c.type, { locale, formatOptions: c.formatOptions })
}

export function columnOf<T>(
  columns: SchemaColumn<T>[],
  fieldName: string | undefined,
): SchemaColumn<T> | undefined {
  return columns.find((c) => c.fieldName.toLocaleLowerCase() == fieldName?.toLocaleLowerCase())
}

/** the given schema root, otherwise the one of the manager */
export function safeRoot(
  root: SchemaRoot | null | undefined,
  manager: IDataSourceManagerWidget | null | undefined,
): SchemaRoot | null | undefined {
  if (root) return root
  try {
    return manager?.getSchemaRoot?.()
  } catch {
    return undefined
  }
}
