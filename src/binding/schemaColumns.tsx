/*
 * Columns of a DataTable from a FUSE-fx entity schema (FUSE-fx.ModelDescription) and an optional
 * entity layout: types, labels, order, known values, lookups (referenced entities) and the filter
 * kind of each column.
 */
import React from 'react'
import { EntitySchema, FieldSchema, RelationSchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { DataTableColumn, DataTableColumnType } from '../controls/dataTableModel'
import { EntityLayout } from '../[Move2LayoutDescription]/EntityLayout'
import { FieldLayout } from '../[Move2LayoutDescription]/FieldLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { beautifyPascalCase, getValue } from '../utils/StringUtils'
import { FieldOperators } from '../data/FieldOperators'
import { ColumnFilterKind } from './columnFilters'
import { formatValue, usableValueFormat } from './valueFormats'
import type { FormFieldKind } from './schemaFields'

/** a column built from a field of the schema */
export interface SchemaColumn<T = any> extends DataTableColumn<T> {
  /** name of the field in the backend (sorting and filtering) */
  fieldName: string
  fieldSchema?: FieldSchema
  /** which filter editor fits (undefined: the column cannot be filtered) */
  filterKind?: ColumnFilterKind
  /** fixed choices of the filter (known values, static dropdown entries, yes/no) */
  choices?: { value: unknown; label: string }[]
  /** the field references this entity (foreign key of a lookup relation) */
  lookupEntityName?: string
}

export interface SchemaColumnOptions {
  /** relations (lookups) and known value ranges */
  schemaRoot?: SchemaRoot | null
  /** labels, order (`tableFields`) and static dropdown entries */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** only these fields, in this order (overrides `tableFields` of the layout) */
  include?: string[]
  /** without these fields */
  exclude?: string[]
  /** shows fields marked `systemInternal` (default false) */
  showSystemInternal?: boolean
  /** label of a referenced record by entity name and key (the data hook resolves them) */
  lookupLabel?: (entityName: string, key: unknown) => string | undefined
}

/** the DataTable column type of a FUSE field type ('String', 'Int32', 'DateTime', ...) */
export function columnTypeOfField(fieldType: string | undefined): DataTableColumnType {
  switch ((fieldType ?? '').toLocaleLowerCase()) {
    case 'int':
    case 'int16':
    case 'int32':
    case 'int64':
    case 'uint16':
    case 'uint32':
    case 'uint64':
    case 'integer':
    case 'long':
    case 'short':
    case 'byte':
    case 'sbyte':
    case 'ushort':
    case 'uint':
    case 'ulong':
    case 'bigint':
      return 'integer'
    case 'decimal':
    case 'money':
      return 'decimal'
    case 'double':
    case 'float':
    case 'single':
    case 'half':
    case 'number':
      return 'number'
    case 'datetime':
    case 'datetimeoffset':
      return 'datetime'
    case 'date':
    case 'dateonly':
      return 'date'
    case 'time':
    case 'timeonly':
      return 'time'
    case 'bool':
    case 'boolean':
      return 'boolean'
    case 'guid':
    case 'uuid':
      return 'guid'
    default:
      return 'text'
  }
}

function filterKindOf(type: DataTableColumnType): ColumnFilterKind {
  switch (type) {
    case 'integer':
    case 'decimal':
    case 'number':
    case 'currency':
    case 'percent':
      return 'number'
    case 'date':
      return 'date'
    case 'datetime':
      return 'datetime'
    case 'boolean':
      return 'boolean'
    case 'guid':
      return 'guid'
    case 'time':
      return 'text'
    default:
      return 'text'
  }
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

/** the relation in which this field is the foreign key (single-field keys) */
export function lookupRelationOf(
  schemaRoot: SchemaRoot | null | undefined,
  entitySchema: EntitySchema,
  fieldName: string,
): RelationSchema | undefined {
  if (!schemaRoot?.relations) return undefined
  return schemaRoot.relations.find((r) => {
    if (r.foreignEntityName != entitySchema.name) return false
    if (r.foreignKeyIndexName == fieldName) return true
    const index = entitySchema.indices?.find((i) => i.name == r.foreignKeyIndexName)
    return !!index && index.memberFieldNames.length == 1 && index.memberFieldNames[0] == fieldName
  })
}

/**
 * The columns of an entity: one per field (without `systemInternal` fields), labels from the layout or
 * the field name ("FirstName" -> "First Name"), the identity label first, then the schema order -
 * or the order of `include` / `tableFields`. Known values and static dropdown entries show their
 * labels; foreign keys of lookup relations show the label of the referenced record (`lookupLabel`).
 *
 * @example
 * const columns = columnsFromSchema(dataSource.entitySchema!, { schemaRoot, layout })
 */
export function columnsFromSchema<T = any>(
  entitySchema: EntitySchema,
  options: SchemaColumnOptions = {},
): SchemaColumn<T>[] {
  const { schemaRoot, include, exclude, showSystemInternal = false, lookupLabel } = options
  const entityLayout: EntityLayout | undefined = findEntityLayout(options.layout, entitySchema.name)
  const order: string[] | undefined =
    include && include.length > 0
      ? include
      : entityLayout?.tableFields && entityLayout.tableFields.length > 0
        ? entityLayout.tableFields
        : undefined
  const primaryKey: string[] = safePrimaryKeyProps(entitySchema)
  const lower = (s: string) => s.toLocaleLowerCase()

  let fields: FieldSchema[] = entitySchema.fields.filter(
    (f) =>
      (showSystemInternal || !f.systemInternal || order?.some((o) => lower(o) == lower(f.name))) &&
      !(exclude ?? []).some((e) => lower(e) == lower(f.name)),
  )
  if (order) {
    fields = order
      .map((name) => fields.find((f) => lower(f.name) == lower(name)))
      .filter((f): f is FieldSchema => !!f)
  } else {
    // the human readable identity first
    fields = [...fields.filter((f) => f.identityLabel), ...fields.filter((f) => !f.identityLabel)]
  }

  return fields.map((f) => {
    const fieldLayout: FieldLayout | undefined = entityLayout?.fieldLayouts?.find(
      (fl) => lower(fl.fieldName) == lower(f.name),
    )
    let type: DataTableColumnType = columnTypeOfField(f.type)
    // the field layout may restrict a date time to its date (showTimePortion false) or time portion
    if (type == 'datetime' && fieldLayout) {
      if (fieldLayout.showDatePortion === false && fieldLayout.showTimePortion) type = 'time'
      else if (fieldLayout.showTimePortion === false) type = 'date'
    }
    const relation: RelationSchema | undefined = lookupRelationOf(schemaRoot, entitySchema, f.name)
    const header: string =
      fieldLayout?.displayLabel ||
      (relation
        ? relation.foreignNavigationName || beautifyPascalCase(relation.primaryEntityName)
        : '') ||
      beautifyPascalCase(f.name)

    // known values (enum-like ranges) and static dropdown entries: value -> label
    let choices: { value: unknown; label: string }[] | undefined = undefined
    if (
      fieldLayout?.dropdownStaticEntries &&
      Object.keys(fieldLayout.dropdownStaticEntries).length > 0
    ) {
      choices = Object.keys(fieldLayout.dropdownStaticEntries).map((k) => ({
        value: type == 'integer' || type == 'number' ? Number(k) : k,
        label: fieldLayout.dropdownStaticEntries![k],
      }))
    } else if (schemaRoot && f.knownValueRangeName) {
      try {
        choices = EntitySchemaService.getKnownValues(f, schemaRoot)
      } catch {
        choices = undefined
      }
    }
    if (!choices && type == 'boolean')
      choices = [
        { value: true, label: 'Yes' },
        { value: false, label: 'No' },
      ]
    const labelOf: Map<string, string> | undefined =
      choices && type != 'boolean'
        ? new Map(choices.map((c) => [String(c.value), c.label]))
        : undefined

    const column: SchemaColumn<T> = {
      key: f.name,
      fieldName: f.name,
      fieldSchema: f,
      header,
      headerText: header,
      description: fieldLayout?.summary || f.summary || undefined,
      // FUSE delivers camelCase properties for PascalCase fields: getValue finds both
      value: (record: T) => getValue(record as any, f.name),
      type: relation || labelOf ? 'text' : type,
      filterKind: relation ? 'lookup' : choices ? 'choice' : filterKindOf(type),
      choices: type == 'boolean' ? choices : labelOf ? choices : undefined,
      lookupEntityName: relation?.primaryEntityName,
      // primary keys that are guids are technical noise: available in the column chooser
      defaultHidden: type == 'guid' && primaryKey.length == 1 && primaryKey[0] == f.name,
    }
    // keys and identities are numbers, not amounts: no thousands separator (2002, not 2.002)
    if (
      type == 'integer' &&
      (primaryKey.some((k) => lower(k) == lower(f.name)) || f.dbGeneratedIdentity)
    ) {
      column.formatOptions = { useGrouping: false }
    }
    if (relation) {
      const entityName: string = relation.primaryEntityName
      column.render = (value: unknown) =>
        value === null || value === undefined
          ? ''
          : (lookupLabel?.(entityName, value) ?? String(value))
      column.sortable = true // sorts by the key on the server (the labels are not known there)
    } else if (labelOf) {
      column.render = (value: unknown) =>
        value === null || value === undefined ? '' : (labelOf.get(String(value)) ?? String(value))
    } else if (fieldLayout?.valueFormat) {
      const format = usableValueFormat(
        fieldLayout.valueFormat,
        type == 'decimal' ? 'number' : (type as FormFieldKind),
      )
      if (format && format != 'period')
        column.render = (value: unknown, record: T) =>
          formatValue(format, value, {
            currency:
              (fieldLayout.currencyField &&
                (getValue(record as any, fieldLayout.currencyField) as string)) ||
              fieldLayout.currency,
            decimals: fieldLayout.numberDecimals || undefined,
          })
    }
    return column
  })
}

function safePrimaryKeyProps(entitySchema: EntitySchema): string[] {
  try {
    return EntitySchemaService.getPrimaryKeyProps(entitySchema)
  } catch {
    return []
  }
}

/**
 * Fields of the free text search: strings marked as substring-filterable (`filterable == 2`), the
 * identity label and string fields of indices; if there are none, all visible string fields.
 */
export function searchFieldsOf(entitySchema: EntitySchema): string[] {
  const strings: FieldSchema[] = entitySchema.fields.filter(
    (f) =>
      columnTypeOfField(f.type) == 'text' &&
      !f.systemInternal &&
      (f.type ?? '').toLocaleLowerCase() == 'string',
  )
  const inIndex = (f: FieldSchema) =>
    (entitySchema.indices ?? []).some((i) => i.memberFieldNames.includes(f.name))
  const preferred: string[] = strings
    .filter((f) => f.filterable == 2 || f.identityLabel || inIndex(f))
    .map((f) => f.name)
  return preferred.length > 0 ? preferred : strings.map((f) => f.name)
}

/** the free text search as filter: any of the search fields contains the text (OR) */
export function searchExpressionOf(
  entitySchema: EntitySchema,
  text: string,
): LogicalExpression | null {
  const trimmed: string = (text ?? '').trim()
  if (!trimmed) return null
  const fields: string[] = searchFieldsOf(entitySchema)
  if (fields.length == 0) return null
  return {
    matchAll: false,
    negate: false,
    subTree: [],
    predicates: fields.map((f) => ({
      fieldName: f,
      operator: FieldOperators.Contains,
      valueSerialized: JSON.stringify(trimmed),
    })),
  }
}

/** label text of a column header for chips and menus */
export function columnLabel(column: {
  headerText?: string
  header: React.ReactNode
  key: string
}): string {
  return column.headerText ?? (typeof column.header == 'string' ? column.header : column.key)
}
