import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SchemaRoot } from 'fusefx-modeldescription'
import { IDataSource, IDataSourceCapabilities, IDataSourceManagerWidget } from 'ushell-modulebase'
import { EntityLayout } from '../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntitySchemaService } from '../data/EntitySchemaService'
import confirmDialog from '../controls/confirmDialog'
import {
  FormSection,
  SchemaFieldOptions,
  SchemaFormField,
  fieldsFromSchema,
  propertyKeyOf,
  sectionsFromLayout,
  validateFieldValue,
} from './schemaFields'

/** a rule of a field: returns the error text, or null / undefined when the value is valid */
export type FieldRule<T = any> = (value: any, record: T) => string | null | undefined

export interface UseDataSourceFormOptions<T = any> extends SchemaFieldOptions {
  /** resolves referenced records (lookups) and the schema root */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** relations (lookups) and known value ranges; default: from `dataSourceManager` */
  schemaRoot?: SchemaRoot | null
  /** labels, help texts, units, limits and sections (partitions) */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** the key of the record to load (`getRecord`); with neither key nor record a new record is edited */
  recordKey?: unknown
  /** a record to edit (a copy is edited; no loading) */
  record?: T | null
  /** the given `record` is not saved yet (insert instead of update, setability "on creation") */
  isNew?: boolean
  /** values of a new record (e.g. the key of the parent record) - override the schema defaults */
  defaultValues?: Partial<T> | { [field: string]: unknown }
  /**
   * own fields: a list overrides / extends the generated ones by name (same name = override of
   * properties); a function gets the generated fields and returns the result
   */
  fields?: Partial<SchemaFormField>[] | ((generated: SchemaFormField[]) => SchemaFormField[])
  /** own rules per field, or one function for the whole record (returns errors by field name) */
  validate?:
    | { [fieldName: string]: FieldRule<T> }
    | ((record: T) => { [fieldName: string]: string | null | undefined } | null | undefined)
  /**
   * false: the field does not apply to these values (e.g. a work permit). It is hidden, not checked
   * and saved with the value it had before.
   */
  fieldApplies?: (fieldName: string, record: T) => boolean
  /** nothing can be changed */
  readOnly?: boolean
  /** after a successful save (the record contains values set by the server, e.g. a new key) */
  onSaved?: (record: T, wasNew: boolean) => void
  /** after the record was loaded */
  onLoaded?: (record: T) => void
  /** changing this value reloads the record */
  reloadKey?: unknown
}

export interface DataSourceFormState<T = any> {
  /** all fields (including hidden ones) */
  fields: SchemaFormField[]
  /** the fields that are shown (layout `hidden` removed) */
  visibleFields: SchemaFormField[]
  /** sections from the layout partitions */
  sections: FormSection[]
  /** the record with the current values */
  record: T
  /** the record as loaded / last saved */
  original: T
  isNew: boolean
  /** something was changed since loading / saving */
  dirty: boolean
  dirtyFields: string[]
  getValue: (fieldName: string) => any
  setValue: (fieldName: string, value: any) => void
  /** sets several values (field name -> value) */
  setValues: (values: { [fieldName: string]: unknown }) => void
  /** marks a field as visited (its error shows from now on) */
  touch: (fieldName: string) => void
  /** errors of all fields (also not yet shown) */
  errors: { [fieldName: string]: string }
  /** the error of a field as it should be shown (after the field was visited or a save was tried) */
  errorOf: (fieldName: string) => string | undefined
  /** an error that belongs to no field (server, connection) */
  formError: string | null
  setFormError: (error: string | null) => void
  /** the field belongs to the current values (option `fieldApplies`) */
  applies: (fieldName: string) => boolean
  /** the value of a field cannot be changed (setability, key, read only form) */
  isReadOnly: (fieldName: string) => boolean
  /** shows all errors; true when there are none */
  validate: () => boolean
  /** validates and saves (insert or update); true when saved */
  save: () => Promise<boolean>
  /** back to the loaded / last saved values */
  reset: () => void
  /** starts a new record (optionally with values) */
  newRecord: (values?: { [fieldName: string]: unknown }) => void
  /** loads a record by its key */
  load: (key: unknown) => void
  /** asks whether unsaved changes may be discarded (true without changes) */
  confirmDiscard: () => Promise<boolean>
  loading: boolean
  loadError: unknown
  saving: boolean
  /** a save was tried (all errors are shown) */
  submitted: boolean
  capabilities: IDataSourceCapabilities
  readOnly: boolean
}

function errorText(error: unknown): string {
  if (!error) return ''
  if (typeof error == 'string') return error
  const e: any = error
  return (
    e.message || e.Message || e.faultMessage || e.title || e.detail || JSON.stringify(e)
  )
}

/** field errors of a server answer: `errors` (ASP.NET validation problem) or `fieldErrors` */
export function fieldErrorsOf(
  error: unknown,
  fields: SchemaFormField[],
): { fieldErrors: { [field: string]: string }; message: string | null } {
  const result: { [field: string]: string } = {}
  const e: any = error
  const map: any = e && typeof e == 'object' ? (e.fieldErrors ?? e.errors ?? e.Errors) : undefined
  if (map && typeof map == 'object' && !Array.isArray(map)) {
    Object.keys(map).forEach((k) => {
      const field: SchemaFormField | undefined = fields.find(
        (f) => f.name.toLocaleLowerCase() == k.replace(/^\$\./, '').toLocaleLowerCase(),
      )
      const text: string = Array.isArray(map[k]) ? map[k].join(' ') : String(map[k])
      if (field) result[field.name] = text
    })
  }
  const message: string | null =
    Object.keys(result).length > 0 && (!e?.message || e?.title) ? (e?.title ?? null) : errorText(error) || null
  return { fieldErrors: result, message }
}

function safeSchemaRoot(m: IDataSourceManagerWidget | null | undefined): SchemaRoot | undefined {
  try {
    return m?.getSchemaRoot?.()
  } catch {
    return undefined
  }
}

function mergeFields(
  generated: SchemaFormField[],
  own: UseDataSourceFormOptions['fields'],
): SchemaFormField[] {
  if (!own) return generated
  if (typeof own == 'function') return own(generated)
  const result: SchemaFormField[] = generated.map((g) => {
    const o = own.find((f) => f.name && f.name.toLocaleLowerCase() == g.name.toLocaleLowerCase())
    return o ? ({ ...g, ...o, name: g.name } as SchemaFormField) : g
  })
  own
    .filter((o) => o.name && !generated.some((g) => g.name.toLocaleLowerCase() == o.name!.toLocaleLowerCase()))
    .forEach((o) =>
      result.push({
        label: o.name!,
        kind: 'text',
        fieldType: 'String',
        required: false,
        settableOnCreate: true,
        settableOnUpdate: true,
        isKey: false,
        dbGenerated: false,
        ...o,
      } as SchemaFormField),
    )
  return result
}

const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true
  // NaN: a text that is no number was typed - a change, although JSON turns it into null
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.isNaN(a) && Number.isNaN(b)
  const empty = (v: unknown) => v === null || v === undefined || v === ''
  if (empty(a) && empty(b)) return true
  try {
    return JSON.stringify(a) == JSON.stringify(b)
  } catch {
    return false
  }
}

/**
 * Binds a record of an `IDataSource` (FUSE-fx repository, local store, ...) to a form: fields from
 * the entity schema and the layout, loading by key, new records with defaults, change tracking,
 * validation (schema + own rules), insert / update and server errors at the field. Use
 * `DataSourceForm` for the complete form; use this hook for own layouts.
 *
 * @example
 * const form = useDataSourceForm(dataSource, { recordKey: 42, dataSourceManager })
 * <DataSourceForm form={form} dataSource={dataSource} />
 */
export function useDataSourceForm<T = any>(
  dataSource: IDataSource | null | undefined,
  options: UseDataSourceFormOptions<T> = {},
): DataSourceFormState<T> {
  const {
    dataSourceManager,
    layout,
    recordKey,
    record: givenRecord,
    isNew: givenIsNew = false,
    defaultValues,
    validate: rules,
    fieldApplies,
    readOnly = false,
    onSaved,
    onLoaded,
    reloadKey,
  } = options
  const schemaRoot: SchemaRoot | null | undefined =
    options.schemaRoot ?? safeSchemaRoot(dataSourceManager)
  const entitySchema = dataSource?.entitySchema

  // ---------------------------------------------------------------- fields
  const fields: SchemaFormField[] = useMemo(() => {
    if (!entitySchema) return []
    return mergeFields(
      fieldsFromSchema(entitySchema, {
        schemaRoot,
        layout,
        include: options.include,
        exclude: options.exclude,
        showSystemInternal: options.showSystemInternal,
        showDbGenerated: options.showDbGenerated,
        showParentKeys: options.showParentKeys,
      }),
      options.fields,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    entitySchema,
    schemaRoot,
    layout,
    JSON.stringify(options.include ?? null),
    JSON.stringify(options.exclude ?? null),
    options.showSystemInternal,
    options.showDbGenerated,
    options.showParentKeys,
    options.fields,
  ])
  const visibleFields: SchemaFormField[] = useMemo(() => fields.filter((f) => !f.hidden), [fields])
  const sections: FormSection[] = useMemo(
    () => sectionsFromLayout(fields, layout, entitySchema?.name),
    [fields, layout, entitySchema?.name],
  )

  // ---------------------------------------------------------------- state
  const [original, setOriginal] = useState<T>({} as T)
  const [record, setRecord] = useState<T>({} as T)
  const [isNew, setIsNew] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(false)
  const [loadError, setLoadError] = useState<unknown>(null)
  const [saving, setSaving] = useState<boolean>(false)
  const [submitted, setSubmitted] = useState<boolean>(false)
  const [touched, setTouched] = useState<{ [field: string]: boolean }>({})
  const [serverErrors, setServerErrors] = useState<{ [field: string]: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [capabilities, setCapabilities] = useState<IDataSourceCapabilities>({})
  const requestId = useRef(0)
  const fieldsRef = useRef(fields)
  fieldsRef.current = fields

  useEffect(() => {
    let active = true
    setCapabilities({})
    dataSource
      ?.getCapabilities?.()
      .then((c) => active && setCapabilities(c ?? {}))
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [dataSource])

  const startClean = useCallback((r: T, asNew: boolean) => {
    setOriginal(r)
    setRecord({ ...(r as any) })
    setIsNew(asNew)
    setTouched({})
    setSubmitted(false)
    setServerErrors({})
    setFormError(null)
  }, [])

  const createNew = useCallback(
    (values?: { [field: string]: unknown }): T => {
      let r: any = {}
      if (dataSource) {
        try {
          r = dataSource.entityFactoryMethod?.() ?? undefined
        } catch {
          r = undefined
        }
        if (!r && dataSource.entitySchema) {
          try {
            r = EntitySchemaService.createNewEntity(dataSource.entitySchema)
          } catch {
            r = {}
          }
        }
      }
      r = { ...(r ?? {}) }
      fieldsRef.current.forEach((f) => {
        const key: string = propertyKeyOf(r, f.name)
        if (f.defaultValue !== undefined) r[key] = f.defaultValue
        // the technical start value of a number references no record: nothing is selected yet
        else if (f.lookupEntityName && f.required && r[key] === 0) r[key] = null
      })
      const extra: any = { ...((defaultValues as any) ?? {}), ...(values ?? {}) }
      Object.keys(extra).forEach((k) => (r[propertyKeyOf(r, k)] = extra[k]))
      return r as T
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataSource, JSON.stringify(defaultValues ?? null)],
  )

  const load = useCallback(
    (key: unknown) => {
      if (!dataSource) return
      const id = ++requestId.current
      setLoading(true)
      setLoadError(null)
      // getRecord takes the key value itself for single key entities (FUSE-fx data sources build
      // `Id == <value>` from it), an object of the key fields for composite keys
      const pk: string[] = dataSource.entitySchema
        ? EntitySchemaService.getPrimaryKeyProps(dataSource.entitySchema)
        : []
      let identity: any = key
      if (pk.length == 1 && key && typeof key == 'object') {
        const own: string | undefined = Object.keys(key).find(
          (k) => k.toLocaleLowerCase() == pk[0].toLocaleLowerCase(),
        )
        if (own) identity = (key as any)[own]
      }
      Promise.resolve()
        .then(() => dataSource.getRecord(identity))
        .then((r: any) => {
          if (id != requestId.current) return
          if (!r) throw new Error('The record was not found.')
          startClean(r as T, false)
          onLoaded?.(r as T)
        })
        .catch((e) => {
          if (id != requestId.current) return
          setLoadError(e)
        })
        .finally(() => {
          if (id == requestId.current) setLoading(false)
        })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataSource, startClean],
  )

  // (re)start when the data source, the key or the given record changes
  const keyText: string = JSON.stringify(recordKey ?? null)
  useEffect(() => {
    if (!dataSource) return
    if (givenRecord) {
      requestId.current++
      setLoading(false)
      setLoadError(null)
      startClean({ ...(givenRecord as any) }, givenIsNew)
    } else if (recordKey !== undefined && recordKey !== null) {
      load(recordKey)
    } else {
      requestId.current++
      setLoading(false)
      setLoadError(null)
      startClean(createNew(), true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSource?.dataSourceUid, keyText, givenRecord, givenIsNew, reloadKey])

  // ---------------------------------------------------------------- values
  const getValue = useCallback(
    (fieldName: string) => {
      const r: any = record
      return r ? r[propertyKeyOf(r, fieldName)] : undefined
    },
    [record],
  )
  const setValues = useCallback((values: { [field: string]: unknown }) => {
    setRecord((r: any) => {
      const next: any = { ...r }
      Object.keys(values).forEach((k) => (next[propertyKeyOf(next, k)] = values[k]))
      return next
    })
    setServerErrors((e) => {
      const lowerNames: string[] = Object.keys(values).map((k) => k.toLocaleLowerCase())
      const next: { [f: string]: string } = {}
      Object.keys(e).forEach((k) => {
        if (!lowerNames.includes(k.toLocaleLowerCase())) next[k] = e[k]
      })
      return next
    })
    setTouched((t) => {
      const next = { ...t }
      Object.keys(values).forEach((k) => (next[k] = true))
      return next
    })
  }, [])
  const setValue = useCallback(
    (fieldName: string, value: any) => setValues({ [fieldName]: value }),
    [setValues],
  )
  const touch = useCallback(
    (fieldName: string) => setTouched((t) => (t[fieldName] ? t : { ...t, [fieldName]: true })),
    [],
  )

  const dirtyFields: string[] = useMemo(() => {
    const o: any = original
    const r: any = record
    if (!o || !r) return []
    const keys = new Set<string>([...Object.keys(o), ...Object.keys(r)])
    return [...keys].filter((k) => !same(o[k], r[k]))
  }, [original, record])
  const dirty: boolean = dirtyFields.length > 0

  const isReadOnly = useCallback(
    (fieldName: string) => {
      if (readOnly) return true
      const f: SchemaFormField | undefined = fields.find(
        (x) => x.name.toLocaleLowerCase() == fieldName.toLocaleLowerCase(),
      )
      if (!f) return false
      return isNew ? !f.settableOnCreate : !f.settableOnUpdate
    },
    [readOnly, fields, isNew],
  )

  const applies = useCallback(
    (fieldName: string) => !fieldApplies || fieldApplies(fieldName, record),
    [fieldApplies, record],
  )

  // ---------------------------------------------------------------- validation
  const errors: { [field: string]: string } = useMemo(() => {
    const result: { [field: string]: string } = {}
    const r: any = record
    visibleFields.forEach((f) => {
      if (!applies(f.name)) return
      // values the user cannot set are not his errors (except a missing required key of a new record)
      if (isReadOnly(f.name) && !(isNew && f.isKey && f.required && f.settableOnCreate)) return
      const value = r?.[propertyKeyOf(r, f.name)]
      const own: string | null | undefined =
        rules && typeof rules == 'object'
          ? Object.keys(rules)
              .filter((k) => k.toLocaleLowerCase() == f.name.toLocaleLowerCase())
              .map((k) => (rules as any)[k](value, record))
              .find((x: any) => !!x)
          : undefined
      const text: string | null | undefined = validateFieldValue(f, value, (n) => r?.[propertyKeyOf(r, n)]) ?? own
      if (text) result[f.name] = text
    })
    if (typeof rules == 'function') {
      const own = rules(record) ?? {}
      Object.keys(own).forEach((k) => {
        const f = visibleFields.find((x) => x.name.toLocaleLowerCase() == k.toLocaleLowerCase())
        const text = own[k]
        if (text && !result[f?.name ?? k] && applies(f?.name ?? k)) result[f?.name ?? k] = text
      })
    }
    Object.keys(serverErrors).forEach((k) => {
      if (!result[k]) result[k] = serverErrors[k]
    })
    return result
  }, [record, visibleFields, rules, serverErrors, isReadOnly, isNew, applies])

  const errorOf = useCallback(
    (fieldName: string) => {
      const f = fields.find((x) => x.name.toLocaleLowerCase() == fieldName.toLocaleLowerCase())
      const name: string = f?.name ?? fieldName
      if (serverErrors[name]) return serverErrors[name]
      if (!submitted && !touched[name] && !touched[fieldName]) return undefined
      return errors[name]
    },
    [fields, errors, serverErrors, submitted, touched],
  )

  const validate = useCallback(() => {
    setSubmitted(true)
    return Object.keys(errors).length == 0
  }, [errors])

  // ---------------------------------------------------------------- saving
  const save = useCallback(async (): Promise<boolean> => {
    if (!dataSource || readOnly) return false
    setSubmitted(true)
    if (Object.keys(errors).length > 0) {
      setFormError(null)
      return false
    }
    setSaving(true)
    setFormError(null)
    setServerErrors({})
    const toSave: any = { ...(record as any) }
    fields
      .filter((f) => !applies(f.name))
      .forEach((f) => {
        const key: string = propertyKeyOf(toSave, f.name)
        toSave[key] = (original as any)?.[key]
      })
    try {
      const result: any = isNew
        ? await dataSource.entityInsertMethod(toSave as any)
        : await dataSource.entityUpdateMethod(toSave as any)
      if (result === false) throw new Error('The record was not saved.')
      // values set by the server (new keys, time stamps)
      if (result && typeof result == 'object' && !Array.isArray(result)) {
        Object.keys(result).forEach((k) => (toSave[propertyKeyOf(toSave, k)] = result[k]))
      }
      const wasNew: boolean = isNew
      startClean(toSave as T, false)
      onSaved?.(toSave as T, wasNew)
      return true
    } catch (e) {
      const { fieldErrors, message } = fieldErrorsOf(e, fieldsRef.current)
      setServerErrors(fieldErrors)
      setFormError(message || (Object.keys(fieldErrors).length > 0 ? null : 'The record could not be saved.'))
      return false
    } finally {
      setSaving(false)
    }
  }, [dataSource, readOnly, errors, record, original, fields, applies, isNew, startClean, onSaved])

  const reset = useCallback(() => {
    setRecord({ ...(original as any) })
    setTouched({})
    setSubmitted(false)
    setServerErrors({})
    setFormError(null)
  }, [original])

  const newRecord = useCallback(
    (values?: { [field: string]: unknown }) => {
      requestId.current++
      setLoading(false)
      setLoadError(null)
      startClean(createNew(values), true)
    },
    [createNew, startClean],
  )

  const confirmDiscard = useCallback(async (): Promise<boolean> => {
    if (!dirty) return true
    return confirmDialog({
      title: 'Discard changes?',
      message: 'The changes of this record are not saved yet.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
      danger: true,
    })
  }, [dirty])

  return {
    fields,
    visibleFields,
    sections,
    record,
    original,
    isNew,
    dirty,
    dirtyFields,
    getValue,
    setValue,
    setValues,
    touch,
    errors,
    errorOf,
    formError,
    setFormError,
    applies,
    isReadOnly,
    validate,
    save,
    reset,
    newRecord,
    load,
    confirmDiscard,
    loading,
    loadError,
    saving,
    submitted,
    capabilities,
    readOnly,
  }
}

export default useDataSourceForm
