/*
 * Fields of a form from a FUSE-fx entity schema (FUSE-fx.ModelDescription) and an optional entity
 * layout: control kind, label, help text, required, setability, limits, units, known values,
 * lookups (referenced entities) and the sections of the layout (partitions).
 */
import { EntitySchema, FieldSchema, RelationSchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSource } from 'ushell-modulebase'
import { EntityLayout, LayoutPartition } from '../[Move2LayoutDescription]/EntityLayout'
import { FieldLayout, FieldValueFormat } from '../[Move2LayoutDescription]/FieldLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { beautifyPascalCase } from '../utils/StringUtils'
import { columnTypeOfField, lookupRelationOf } from './schemaColumns'
import { formatValue, usableValueFormat, validateValueFormat } from './valueFormats'

/** which control a form field gets */
export type FormFieldKind =
  | 'text'
  | 'multiline'
  | 'integer'
  | 'number'
  | 'date'
  | 'datetime'
  | 'time'
  | 'boolean'
  | 'guid'
  | 'choice'
  | 'lookup'

/** a field of a form, built from the schema and the layout (all properties can be overridden) */
export interface SchemaFormField {
  /** name of the field in the schema (PascalCase) */
  name: string
  label: string
  /** help text below the control (layout `summary` or schema `summary`) */
  description?: string
  kind: FormFieldKind
  /** FUSE field type ('String', 'Int32', ...) */
  fieldType: string
  fieldSchema?: FieldSchema
  /** an empty value is an error */
  required: boolean
  /** the value can be set when a record is created (setability flag 1) */
  settableOnCreate: boolean
  /** the value can be changed in an existing record (setability flag 2; keys never) */
  settableOnUpdate: boolean
  /** the value can be set for several records at once (setability flag 4; keys never) */
  settableOnBatchUpdate?: boolean
  /** part of the primary key */
  isKey: boolean
  /** filled by the database (identity) - not shown by default */
  dbGenerated: boolean
  /** maximal length of a text */
  maxLength?: number
  /** a text must match this regular expression */
  pattern?: string
  min?: number
  max?: number
  /** decimals of a number (layout `numberDecimals`) */
  decimals?: number
  /** unit shown after a number ('EUR', 'kg') */
  unit?: string
  /** fixed choices (known values, static dropdown entries) */
  choices?: { value: unknown; label: string }[]
  /** a 'boolean' field rendered as Select ('Yes' / 'No' / empty) instead of a Switch */
  booleanAsSelect?: boolean
  /** the field is the foreign key of a lookup relation to this entity */
  lookupEntityName?: string
  relation?: RelationSchema
  /** "New ..." in the lookup (layout `allowCrudForLookUp`) */
  allowCreate?: boolean
  /** default value of a new record (schema / layout `defaultValue`) */
  defaultValue?: unknown
  /** the layout groups fields by concern (e.g. 'Finance') - for detail levels */
  contentConcern?: string
  /** not shown (layout `hidden`) - still part of the record */
  hidden?: boolean
  /** business meaning of the value (amount, IBAN, period, ...): decides input, check and display */
  valueFormat?: FieldValueFormat
  /** a wrong value: 'error' (default) prevents saving, 'warn' only shows the text */
  valueFormatCheck?: 'error' | 'warn'
  /** valueFormat 'currency': fixed ISO code */
  currency?: string
  /** valueFormat 'currency': name of the field with the ISO code */
  currencyField?: string
  /** valueFormat 'currency': the currencies to choose from (with `currencyField`) */
  currencies?: string[]
  /** valueFormat 'period': the field with the last day; it is edited together with this one */
  periodEnd?: SchemaFormField
}

export interface SchemaFieldOptions {
  /** relations (lookups) and known value ranges */
  schemaRoot?: SchemaRoot | null
  /** labels, help texts, units, limits, partitions */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** only these fields, in this order */
  include?: string[]
  /** without these fields */
  exclude?: string[]
  /** shows fields marked `systemInternal` (default false) */
  showSystemInternal?: boolean
  /** shows fields filled by the database (identities, default false) */
  showDbGenerated?: boolean
  /**
   * shows foreign keys of non-lookup relations (the parent of a child record, default false - the
   * parent is set by the context, e.g. the master record of a detail form)
   */
  showParentKeys?: boolean
  /**
   * one input for the two fields of a period and for amount and currency (default true); false for
   * editors that change single fields (mass edit)
   */
  combineFields?: boolean
}

function findEntityLayout(
  layout: EntityLayout | LayoutDescriptionRoot | null | undefined,
  entityName: string,
): EntityLayout | undefined {
  if (!layout) return undefined
  if ((layout as LayoutDescriptionRoot).entityLayouts)
    return (layout as LayoutDescriptionRoot).entityLayouts.find(
      (l) => l.entityName.toLocaleLowerCase() == entityName.toLocaleLowerCase(),
    )
  return layout as EntityLayout
}

/** the entity layout of an entity in a layout root (or the layout itself) */
export function entityLayoutOf(
  layout: EntityLayout | LayoutDescriptionRoot | null | undefined,
  entityName: string,
): EntityLayout | undefined {
  return findEntityLayout(layout, entityName)
}

function kindOf(f: FieldSchema, fieldLayout: FieldLayout | undefined): FormFieldKind {
  switch (columnTypeOfField(f.type)) {
    case 'integer':
      return 'integer'
    case 'decimal':
    case 'number':
      return 'number'
    case 'date':
      return 'date'
    case 'datetime':
      if (fieldLayout?.showDatePortion === false && fieldLayout?.showTimePortion) return 'time'
      if (fieldLayout?.showTimePortion === false) return 'date'
      return 'datetime'
    case 'time':
      return 'time'
    case 'boolean':
      return 'boolean'
    case 'guid':
      return 'guid'
    default:
      if (fieldLayout?.textIsMultiLine) return 'multiline'
      // long texts (more than 500 characters allowed) get several lines unless the layout says no
      if (f.maxLength > 500 && fieldLayout?.textIsMultiLine !== false) return 'multiline'
      return 'text'
  }
}

function finite(n: number | undefined): number | undefined {
  if (n === undefined || n === null || !Number.isFinite(n)) return undefined
  // the class defaults of FieldLayout are Number.MIN_VALUE / MAX_VALUE: no limit
  if (n == Number.MAX_VALUE || n == Number.MIN_VALUE || n == -Number.MAX_VALUE) return undefined
  return n
}

function safePrimaryKey(entitySchema: EntitySchema): string[] {
  try {
    return EntitySchemaService.getPrimaryKeyProps(entitySchema)
  } catch {
    return []
  }
}

/**
 * The form fields of an entity: one per field (without `systemInternal` fields, identities filled by
 * the database and foreign keys of parent relations), the identity label first, then the schema
 * order - or the order of `include`. Lookup foreign keys become 'lookup' fields, known values and
 * static dropdown entries 'choice' fields. The layout adds labels, help texts, units, limits,
 * multi line texts and the date / time portion.
 *
 * @example
 * const fields = fieldsFromSchema(dataSource.entitySchema!, { schemaRoot, layout })
 */
export function fieldsFromSchema(
  entitySchema: EntitySchema,
  options: SchemaFieldOptions = {},
): SchemaFormField[] {
  const {
    schemaRoot,
    include,
    exclude,
    showSystemInternal = false,
    showDbGenerated = false,
    showParentKeys = false,
  } = options
  const entityLayout: EntityLayout | undefined = findEntityLayout(options.layout, entitySchema.name)
  const lower = (s: string) => (s ?? '').toLocaleLowerCase()
  const primaryKey: string[] = safePrimaryKey(entitySchema).map(lower)
  const included = (name: string) => !!include?.some((i) => lower(i) == lower(name))

  // foreign keys of non-lookup relations: this record is the child, the parent is the context
  const parentKeyFields: string[] = []
  ;(schemaRoot?.relations ?? [])
    .filter((r) => r.foreignEntityName == entitySchema.name && !r.isLookupRelation)
    .forEach((r) => {
      const index = entitySchema.indices?.find((i) => i.name == r.foreignKeyIndexName)
      if (index) index.memberFieldNames.forEach((m) => parentKeyFields.push(lower(m)))
      else parentKeyFields.push(lower(r.foreignKeyIndexName))
    })

  let fields: FieldSchema[] = entitySchema.fields.filter((f) => {
    if ((exclude ?? []).some((e) => lower(e) == lower(f.name))) return false
    if (included(f.name)) return true
    if (include && include.length > 0) return false
    if (f.systemInternal && !showSystemInternal) return false
    if (f.dbGeneratedIdentity && !showDbGenerated) return false
    if (!showParentKeys && parentKeyFields.includes(lower(f.name))) return false
    return true
  })
  if (include && include.length > 0) {
    fields = include
      .map((name) => fields.find((f) => lower(f.name) == lower(name)))
      .filter((f): f is FieldSchema => !!f)
  } else {
    fields = [...fields.filter((f) => f.identityLabel), ...fields.filter((f) => !f.identityLabel)]
  }

  const result: SchemaFormField[] = fields.map((f) => {
    const fieldLayout: FieldLayout | undefined = entityLayout?.fieldLayouts?.find(
      (fl) => lower(fl.fieldName) == lower(f.name),
    )
    const relation: RelationSchema | undefined = lookupRelationOf(schemaRoot, entitySchema, f.name)
    let kind: FormFieldKind = kindOf(f, fieldLayout)
    const numeric: boolean = kind == 'integer' || kind == 'number'

    let choices: { value: unknown; label: string }[] | undefined = undefined
    if (fieldLayout?.dropdownStaticEntries && Object.keys(fieldLayout.dropdownStaticEntries).length) {
      choices = Object.keys(fieldLayout.dropdownStaticEntries).map((k) => ({
        value: numeric ? Number(k) : k,
        label: fieldLayout.dropdownStaticEntries![k],
      }))
    } else if (schemaRoot && f.knownValueRangeName) {
      try {
        choices = EntitySchemaService.getKnownValues(f, schemaRoot)
      } catch {
        choices = undefined
      }
    }
    if (relation) kind = 'lookup'
    else if (choices && choices.length > 0) kind = 'choice'

    const flags: number = fieldLayout?.setabilityFlags ?? f.setabilityFlags ?? 7
    const isKey: boolean = primaryKey.includes(lower(f.name))
    const label: string =
      fieldLayout?.displayLabel ||
      (relation
        ? relation.foreignNavigationName
          ? beautifyPascalCase(relation.foreignNavigationName)
          : beautifyPascalCase(relation.primaryEntityName)
        : '') ||
      beautifyPascalCase(f.name)
    const rawDefault: unknown = fieldLayout?.defaultValue ?? f.defaultValue ?? undefined
    let defaultValue: unknown = undefined
    if (rawDefault !== undefined && rawDefault !== null && rawDefault !== '') {
      try {
        defaultValue = EntitySchemaService.parseToFieldType(f.type, rawDefault)
      } catch {
        defaultValue = rawDefault
      }
    }

    const field: SchemaFormField = {
      name: f.name,
      label,
      description: fieldLayout?.summary || f.summary || undefined,
      kind,
      fieldType: f.type,
      fieldSchema: f,
      // the layout can only tighten what the schema says (a non-nullable field stays required)
      required: !!f.required || fieldLayout?.required === true,
      settableOnCreate: (flags & 1) != 0,
      settableOnUpdate: (flags & 2) != 0 && !isKey,
      settableOnBatchUpdate: (flags & 4) != 0 && !isKey,
      isKey,
      dbGenerated: !!f.dbGeneratedIdentity,
      maxLength:
        kind == 'text' || kind == 'multiline'
          ? (f.maxLength > 0 ? f.maxLength : undefined) ??
            (fieldLayout?.textMaxLength && fieldLayout.textMaxLength != 1000
              ? fieldLayout.textMaxLength
              : undefined)
          : undefined,
      pattern: fieldLayout?.textValidationRegex || undefined,
      min: numeric ? finite(fieldLayout?.numberMin) : undefined,
      max: numeric ? finite(fieldLayout?.numberMax) : undefined,
      decimals:
        kind == 'number' && fieldLayout?.numberDecimals ? fieldLayout.numberDecimals : undefined,
      unit: fieldLayout?.unit || undefined,
      choices: kind == 'choice' ? choices : undefined,
      booleanAsSelect:
        kind == 'boolean' && (!f.required || !!fieldLayout?.controlPreference?.displayBooleansAsDropdown),
      lookupEntityName: relation?.primaryEntityName,
      relation,
      allowCreate: relation ? !!fieldLayout?.allowCrudForLookUp : undefined,
      defaultValue,
      contentConcern: fieldLayout?.contentConcern || f.contentConcern || undefined,
      hidden: !!fieldLayout?.hidden,
      valueFormat: usableValueFormat(fieldLayout?.valueFormat, kind),
      valueFormatCheck: fieldLayout?.valueFormatCheck,
      currency: fieldLayout?.currency || undefined,
      currencyField: fieldLayout?.currencyField || undefined,
      currencies: fieldLayout?.currencies,
    }
    return field
  })
  if (options.combineFields ?? true) combine(result, entityLayout)
  return result
}

/**
 * Amount + currency and start + end of a period become one input; the second field is hidden. Only
 * when both can be changed at the same time - otherwise they stay two fields.
 */
function combine(fields: SchemaFormField[], entityLayout: EntityLayout | undefined) {
  const lower = (s: string) => s.toLocaleLowerCase()
  const partner = (f: SchemaFormField, name: string | undefined): SchemaFormField | undefined => {
    const p = name ? fields.find((x) => lower(x.name) == lower(name)) : undefined
    return p &&
      p != f &&
      p.settableOnCreate == f.settableOnCreate &&
      p.settableOnUpdate == f.settableOnUpdate
      ? p
      : undefined
  }
  fields.forEach((f) => {
    if (f.valueFormat == 'period') {
      const end = partner(
        f,
        entityLayout?.fieldLayouts?.find((l) => lower(l.fieldName) == lower(f.name))
          ?.periodEndField,
      )
      if (end && (end.kind == 'date' || end.kind == 'datetime')) {
        f.periodEnd = end
        end.hidden = true
      }
    }
    if (f.valueFormat == 'currency' && f.currencies && f.currencies.length > 0) {
      const code = partner(f, f.currencyField)
      if (code) code.hidden = true
      else f.currencies = undefined
    }
  })
}

/** a section of a form: a titled group of fields, optionally with columns side by side */
export interface FormSection {
  id: string
  title?: string
  /** field names of the section (when there are no columns) */
  fields: string[]
  /** columns side by side (layout partitions of type 'column') */
  columns?: FormSection[]
  /** nested groups */
  children?: FormSection[]
}

/**
 * The sections of a form from the partitions of the entity layout: each 'group' partition is a
 * section, 'column' partitions are placed side by side; fields that no partition covers form a last
 * section ("General") unless the layout says `dislpayRemainingFields: false`. Without partitions:
 * one section with all fields.
 */
export function sectionsFromLayout(
  fields: SchemaFormField[],
  layout?: EntityLayout | LayoutDescriptionRoot | null,
  entityName?: string,
  remainingTitle: string = 'General',
): FormSection[] {
  const entityLayout: EntityLayout | undefined =
    layout && entityName ? findEntityLayout(layout, entityName) : (layout as EntityLayout | undefined)
  const visible: SchemaFormField[] = fields.filter((f) => !f.hidden)
  const partitions: LayoutPartition[] = entityLayout?.partitions ?? []
  if (partitions.length == 0) return [{ id: 'all', fields: visible.map((f) => f.name) }]

  const lower = (s: string) => (s ?? '').toLocaleLowerCase()
  const covered = new Set<string>()
  const namesOf = (p: LayoutPartition): string[] =>
    (p.fields ?? [])
      .map((n) => visible.find((f) => lower(f.name) == lower(n))?.name)
      .filter((n): n is string => !!n)

  let counter = 0
  const toSection = (p: LayoutPartition): FormSection => {
    const names: string[] = namesOf(p)
    names.forEach((n) => covered.add(lower(n)))
    const children: LayoutPartition[] = p.children ?? []
    const columns: FormSection[] = children.filter((c) => c.type == 'column').map(toSection)
    const groups: FormSection[] = children.filter((c) => c.type != 'column').map(toSection)
    return {
      id: `section-${counter++}`,
      title: p.name || undefined,
      fields: names,
      columns: columns.length > 0 ? columns : undefined,
      children: groups.length > 0 ? groups : undefined,
    }
  }

  const result: FormSection[] = []
  const groups: LayoutPartition[] = partitions.filter((p) => p.type != 'column')
  const columns: LayoutPartition[] = partitions.filter((p) => p.type == 'column')
  groups.forEach((p) => result.push(toSection(p)))
  if (columns.length > 0)
    result.push({ id: `section-${counter++}`, fields: [], columns: columns.map(toSection) })

  if (entityLayout?.dislpayRemainingFields !== false) {
    const remaining: string[] = visible.map((f) => f.name).filter((n) => !covered.has(lower(n)))
    if (remaining.length > 0)
      result.push({ id: 'remaining', title: result.length > 0 ? remainingTitle : undefined, fields: remaining })
  }
  return result
}

const int16 = [-32768, 32767]
const int32 = [-2147483648, 2147483647]

/**
 * The error text of a value (null: valid): required, integer and ranges of the FUSE type, length,
 * pattern, min / max, guid format, known choices.
 */
export function validateFieldValue(
  field: SchemaFormField,
  value: unknown,
  /** values of the other fields - only for formats that use two fields (period) */
  otherValue?: (fieldName: string) => unknown,
): string | null {
  const empty: boolean =
    value === null ||
    value === undefined ||
    (typeof value == 'string' && value.trim() == '') ||
    (Array.isArray(value) && value.length == 0)
  if (empty) {
    if (field.required) return 'Required'
    // a period with an end but without a start
    if (!field.periodEnd?.required || !otherValue) return null
    const end: unknown = otherValue(field.periodEnd.name)
    return end === null || end === undefined || end === '' ? 'Enter the end' : null
  }

  if (field.valueFormat) {
    // unreadable numbers cannot be saved, a wrong IBAN or tax ID can (with 'warn')
    const text: string | null = validateValueFormat(field, value, otherValue)
    const onlyWarn: boolean =
      field.valueFormatCheck == 'warn' && ['iban', 'taxId', 'vatId'].includes(field.valueFormat)
    if (text && !onlyWarn) return text
  }

  switch (field.kind) {
    case 'integer': {
      const t: string = (field.fieldType ?? '').toLocaleLowerCase()
      const text: string = String(value).trim()
      if (!/^[-+]?\d+$/.test(text)) return 'Enter a whole number'
      const n: number = Number(text)
      const range: number[] | undefined =
        t == 'int16' || t == 'short' ? int16 : t == 'int32' || t == 'int' || t == 'integer' ? int32 : undefined
      if (range && (n < range[0] || n > range[1]))
        return `Enter a number between ${range[0].toLocaleString()} and ${range[1].toLocaleString()}`
      if (t.startsWith('u') && n < 0) return 'Enter a positive number'
      break
    }
    case 'number': {
      const n: number = typeof value == 'number' ? value : Number(String(value).replace(',', '.'))
      if (Number.isNaN(n)) return 'Enter a number'
      break
    }
    case 'guid':
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value)))
        return 'Enter a GUID (xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)'
      break
    case 'date':
    case 'datetime': {
      const d: Date = value instanceof Date ? value : new Date(String(value))
      if (Number.isNaN(d.getTime())) return 'Enter a valid date'
      break
    }
  }
  if ((field.kind == 'integer' || field.kind == 'number') && (field.min !== undefined || field.max !== undefined)) {
    const n: number = Number(value)
    const text = (x: number): string =>
      formatValue(field.valueFormat, x, { currency: field.currency }) ?? x.toLocaleString()
    if (field.min !== undefined && n < field.min) return `Enter at least ${text(field.min)}`
    if (field.max !== undefined && n > field.max) return `Enter at most ${text(field.max)}`
  }
  if (typeof value == 'string') {
    if (field.maxLength && value.length > field.maxLength)
      return `At most ${field.maxLength} characters (now ${value.length})`
    if (field.pattern) {
      try {
        if (!new RegExp(field.pattern).test(value)) return 'Invalid format'
      } catch {
        // an invalid expression in the layout does not block the form
      }
    }
  }
  return null
}

/** a new record with the start values of the data source, the fields and `values` (field name -> value) */
export function createRecordOf(
  dataSource: IDataSource | null | undefined,
  fields: Partial<SchemaFormField>[],
  values: { [field: string]: unknown } = {},
): any {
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
  fields.forEach((f) => {
    const key: string = propertyKeyOf(r, f.name!)
    if (f.defaultValue !== undefined) r[key] = f.defaultValue
    // the technical start value of a number references no record: nothing is selected yet
    else if (f.lookupEntityName && f.required && r[key] === 0) r[key] = null
  })
  Object.keys(values).forEach((k) => (r[propertyKeyOf(r, k)] = values[k]))
  return r
}

/** the name of the property of a record for a field ('FirstName' or 'firstName' - FUSE delivers camelCase) */
export function propertyKeyOf(record: any, fieldName: string): string {
  if (!record || typeof record != 'object') return fieldName
  if (fieldName in record) return fieldName
  const lowerName: string = fieldName.toLocaleLowerCase()
  const found: string | undefined = Object.keys(record).find((k) => k.toLocaleLowerCase() == lowerName)
  if (found) return found
  // follow the casing of the record
  const keys: string[] = Object.keys(record)
  if (keys.length > 0 && keys.every((k) => k[0] == k[0].toLocaleLowerCase()))
    return fieldName[0].toLocaleLowerCase() + fieldName.substring(1)
  return fieldName
}
