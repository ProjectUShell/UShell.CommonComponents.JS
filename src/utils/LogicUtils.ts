import { LogicalExpression, PagingParams, SortingField } from 'fusefx-repositorycontract'
import { FieldPredicate } from 'fusefx-repositorycontract/lib/FieldPredicate'
import { TableColumn } from '../components/guifad/_Organisms/Table'
import { EntitySchema, FieldSchema } from 'fusefx-modeldescription'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { FieldOperators, LegacyEqualOperator, isEqualOperator } from '../data/FieldOperators'

/** parses a 'valueSerialized'; values which are not valid JSON are returned as they are */
function tryParseJson(valueSerialized: string): any {
  if (valueSerialized === null || valueSerialized === undefined) return undefined
  try {
    return JSON.parse(valueSerialized)
  } catch (e) {
    return valueSerialized
  }
}

export function getSelectedValues(filter: LogicalExpression, fieldName: string): any[] {
  if (!filter || !filter.predicates || filter.predicates.length == 0) {
    return []
  }
  for (let p of filter.predicates) {
    if (p.fieldName == fieldName && p.operator == FieldOperators.In) {
      const values: any = tryParseJson(p.valueSerialized)
      if (Array.isArray(values)) return values
      return values === undefined || values === null || values === '' ? [] : [values]
    }
  }
  return []
}

export function getFirstEqualsFilterValue(filter: LogicalExpression, fieldName: string): string {
  if (!filter || !filter.predicates || filter.predicates.length == 0) {
    return ''
  }
  for (let p of filter.predicates) {
    if (p.fieldName == fieldName && isEqualOperator(p.operator)) {
      const value: any = tryParseJson(p.valueSerialized)
      return value === undefined ? '' : value
    }
  }
  return ''
}

export function buildEqualsFilter(fieldName: string, value: any): LogicalExpression {
  return {
    matchAll: true,
    negate: false,
    subTree: [],
    predicates: [
      {
        fieldName: fieldName,
        operator: FieldOperators.Equal,
        valueSerialized: JSON.stringify(value),
      },
    ],
  }
}

export function buildIsInFilter(fieldName: string, values: any[]): LogicalExpression {
  return {
    matchAll: true,
    negate: false,
    subTree: [],
    predicates: [
      {
        fieldName: fieldName,
        operator: FieldOperators.In,
        valueSerialized: JSON.stringify(values),
      },
    ],
  }
}

export function applyFilter(records: any[], filter: LogicalExpression, entitySchema: EntitySchema) {
  const result: any[] = []
  if (!records) return result
  for (let r of records) {
    if (satisfiesFilter(r, filter, entitySchema)) {
      result.push(r)
    }
  }
  return result
}

/** a date without time is the start of the day here, like a time without zone - `new Date` takes it as UTC */
function dateTimeOf(v: any): number {
  const local: any = typeof v == 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v + 'T00:00:00' : v
  return (local instanceof Date ? local : new Date(local)).getTime()
}

function sortValue(v: any, fieldType: string): any {
  if (v === null || v === undefined || v === '') return null
  const t: string = (fieldType || '').toLocaleLowerCase()
  if (EntitySchemaService.isNumber(t) || ['double', 'single', 'float', 'decimal'].includes(t)) {
    const n: number = Number(v)
    return Number.isNaN(n) ? String(v) : n
  }
  if (t.startsWith('date')) {
    const d: number = dateTimeOf(v)
    return Number.isNaN(d) ? String(v) : d
  }
  if (t.startsWith('bool')) return v === true || v === 'true' ? 1 : 0
  return typeof v === 'number' || typeof v === 'boolean' ? v : String(v)
}

export function compare1(
  a: any,
  b: any,
  sortingField: SortingField,
  column: { fieldType: string },
): number {
  // null/empty values sort first (ascending); numbers, dates and bools are not compared as text
  const av: any = sortValue(getValueCaseInsensitive(a, sortingField.fieldName), column?.fieldType)
  const bv: any = sortValue(getValueCaseInsensitive(b, sortingField.fieldName), column?.fieldType)
  let result: number
  if (av === null && bv === null) result = 0
  else if (av === null) result = -1
  else if (bv === null) result = 1
  else if (typeof av === 'string' || typeof bv === 'string')
    result = String(av).localeCompare(String(bv))
  else result = av < bv ? -1 : av > bv ? 1 : 0
  return sortingField.descending ? -result : result
}

export function compare(
  a: any,
  b: any,
  sortingFields: SortingField[],
  columns: { fieldType: string }[],
): number {
  let i: number = 0
  for (let c of columns) {
    const sf: SortingField = sortingFields[i]
    const innerResult: number = compare1(a, b, sf, c)
    if (innerResult != 0) return innerResult
    i++
  }
  return 0
}

export function applySorting(
  records: any[],
  sortingFields: SortingField[],
  columns: { fieldType: string }[],
) {
  if (!records) return []
  if (!sortingFields || sortingFields.length == 0) return records
  // sort a copy: the input is usually a prop or cached query data and must not be mutated
  return [...records].sort((a, b) => compare(a, b, sortingFields, columns))
}

export function applyPaging(records: any[], pagingParams: PagingParams) {
  if (!records) return []
  return records.slice(
    (pagingParams.pageNumber - 1) * pagingParams.pageSize,
    pagingParams.pageNumber * pagingParams.pageSize,
  )
}

function getValueCaseInsensitive(record: any, fieldName: string): any {
  if (!record) return undefined
  if (fieldName in record) return record[fieldName]
  const lower: string = fieldName.toLocaleLowerCase()
  const key: string | undefined = Object.keys(record).find((k) => k.toLocaleLowerCase() == lower)
  return key === undefined ? undefined : record[key]
}

function hasFieldCaseInsensitive(record: any, fieldName: string): boolean {
  if (!record) return false
  const lower: string = fieldName.toLocaleLowerCase()
  return Object.keys(record).some((k) => k.toLocaleLowerCase() == lower)
}

function asText(v: any): string {
  return v === null || v === undefined ? '' : String(v).toLocaleLowerCase()
}

export function satisfiesFilter(
  record: any,
  filter: LogicalExpression,
  entitySchema: EntitySchema,
): boolean {
  if (!filter) return true
  let matchesOne: boolean = false
  let machesAll: boolean = true
  for (let p of filter.predicates ?? []) {
    if (satisfiesPredicate(record, p, entitySchema)) {
      matchesOne = true
    } else {
      machesAll = false
    }
  }
  for (let f of filter.subTree ?? []) {
    if (satisfiesFilter(record, f, entitySchema)) {
      matchesOne = true
    } else {
      machesAll = false
    }
  }
  const isEmpty: boolean = (filter.predicates?.length ?? 0) + (filter.subTree?.length ?? 0) == 0
  const result: boolean = isEmpty || (filter.matchAll ? machesAll : matchesOne)
  return filter.negate ? !result : result
}

export function satisfiesPredicate(
  record: any,
  filter: FieldPredicate,
  entitySchema: EntitySchema,
): boolean {
  // unknown fields do not restrict (field names are compared case-insensitive, like the backend)
  if (!hasFieldCaseInsensitive(record, filter.fieldName)) return true
  const value: any = getValueCaseInsensitive(record, filter.fieldName)
  let filterValue: any
  try {
    filterValue = JSON.parse(filter.valueSerialized)
  } catch (e) {
    filterValue = filter.valueSerialized
  }
  const fieldSchema: FieldSchema | undefined = entitySchema?.fields?.find(
    (f) => f.name.toLocaleLowerCase() == filter.fieldName.toLocaleLowerCase(),
  )
  const isNumber: boolean = !!fieldSchema && EntitySchemaService.isNumber(fieldSchema.type)
  const fieldType: string = (fieldSchema?.type ?? '').toLocaleLowerCase()
  const isDate: boolean = fieldType == 'datetime' || fieldType == 'date' || fieldType == 'dateonly' || fieldType == 'datetimeoffset'
  /** numbers and dates are compared as numbers (dates by time); null if not comparable */
  const comparable = (v: any): number | null => {
    if (v === null || v === undefined || v === '') return null
    if (isDate) {
      const t: number = dateTimeOf(v)
      return isNaN(t) ? null : t
    }
    const n: number = Number(v)
    return isNaN(n) ? null : n
  }
  const compareOrdered = (test: (a: number, b: number) => boolean): boolean => {
    const a: number | null = comparable(value)
    const b: number | null = comparable(filterValue)
    return a !== null && b !== null && test(a, b)
  }
  switch (filter.operator) {
    case FieldOperators.Equal:
    case LegacyEqualOperator:
      return value == filterValue
    case FieldOperators.NotEqual:
      return value != filterValue
    case 'in':
      return Array.isArray(filterValue) && filterValue.includes(value)
    case 'contains':
    case '>=': {
      if (!fieldSchema) return false
      if (isNumber || isDate) return compareOrdered((a, b) => a >= b)
      return asText(value).includes(asText(filterValue))
    }
    case '<=': {
      if (!fieldSchema) return false
      if (isNumber || isDate) return compareOrdered((a, b) => a <= b)
      return asText(filterValue).includes(asText(value))
    }
    case '<': {
      if (isNumber || isDate) return compareOrdered((a, b) => a < b)
      return value !== null && value !== undefined && asText(value) < asText(filterValue)
    }
    case '>': {
      if (isNumber || isDate) return compareOrdered((a, b) => a > b)
      return value !== null && value !== undefined && asText(value) > asText(filterValue)
    }
    case 'startsWith':
    case 'starts with':
    case '|*': {
      return asText(value).startsWith(asText(filterValue))
    }
    case 'endsWith':
    case 'ends with':
    case '*|': {
      return asText(value).endsWith(asText(filterValue))
    }
  }
  return true
}
