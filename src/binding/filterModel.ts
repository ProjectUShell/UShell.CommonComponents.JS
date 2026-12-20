/*
 * The model of the FilterBuilder: fields, operators per field kind, the editable condition tree and
 * its conversion from and to FUSE-fx LogicalExpressions.
 */
import { LogicalExpression } from 'fusefx-repositorycontract'
import { ColumnFilterKind } from './columnFilters'
import { SchemaColumn, columnLabel } from './schemaColumns'
import { newGuid } from '../utils/Guid'

type FieldPredicate = LogicalExpression['predicates'][number]

/** a field that can be filtered */
export interface FilterField {
  /** field name in the backend */
  name: string
  label: string
  kind: ColumnFilterKind
  /** known values (choice / boolean) */
  choices?: { value: unknown; label: string }[]
  /** the referenced entity (lookup) */
  lookupEntityName?: string
  /** required fields offer no "is empty" */
  required?: boolean
}

/** the operators of the builder (FUSE operators plus "empty" / "not empty") */
export type FilterOperator =
  | '=='
  | '!='
  | '<'
  | '<='
  | '>'
  | '>='
  | 'contains'
  | 'startsWith'
  | 'endsWith'
  | 'in'
  | 'isEmpty'
  | 'isNotEmpty'

export interface FilterOperatorInfo {
  value: FilterOperator
  label: string
}

/** the operators that fit a field kind, the first is the default */
export function operatorsOf(
  kind: ColumnFilterKind,
  required: boolean = false,
): FilterOperatorInfo[] {
  let result: FilterOperatorInfo[]
  switch (kind) {
    case 'number':
      result = [
        { value: '==', label: '=' },
        { value: '!=', label: '≠' },
        { value: '>', label: '>' },
        { value: '>=', label: '≥' },
        { value: '<', label: '<' },
        { value: '<=', label: '≤' },
      ]
      break
    case 'date':
    case 'datetime':
      result = [
        { value: '==', label: 'is' },
        { value: '!=', label: 'is not' },
        { value: '>', label: 'after' },
        { value: '>=', label: 'on or after' },
        { value: '<', label: 'before' },
        { value: '<=', label: 'on or before' },
      ]
      break
    case 'boolean':
      result = [{ value: '==', label: 'is' }]
      break
    case 'choice':
    case 'lookup':
      result = [
        { value: 'in', label: 'is one of' },
        { value: '==', label: 'is' },
        { value: '!=', label: 'is not' },
      ]
      break
    case 'guid':
      result = [
        { value: '==', label: '=' },
        { value: '!=', label: '≠' },
      ]
      break
    default:
      result = [
        { value: 'contains', label: 'contains' },
        { value: 'startsWith', label: 'starts with' },
        { value: 'endsWith', label: 'ends with' },
        { value: '==', label: 'equals' },
        { value: '!=', label: 'does not equal' },
      ]
  }
  if (!required)
    result = [
      ...result,
      { value: 'isEmpty', label: 'is empty' },
      { value: 'isNotEmpty', label: 'is not empty' },
    ]
  return result
}

/** the operator needs no value */
export function isValuelessOperator(operator: FilterOperator | undefined): boolean {
  return operator == 'isEmpty' || operator == 'isNotEmpty'
}

// ------------------------------------------------------------------ the editable tree

/** one condition: field, operator, value (may be incomplete while editing) */
export interface FilterCondition {
  type: 'condition'
  id: string
  field?: string
  operator?: FilterOperator
  /** a string, number, boolean, date string - or an array for 'in' */
  value?: unknown
}

/** a group: its items combined with AND (matchAll) or OR, optionally negated */
export interface FilterGroup {
  type: 'group'
  id: string
  matchAll: boolean
  negate: boolean
  items: (FilterCondition | FilterGroup)[]
}

export function newCondition(field?: FilterField): FilterCondition {
  return {
    type: 'condition',
    id: newGuid(),
    field: field?.name,
    operator: field ? operatorsOf(field.kind, field.required)[0].value : undefined,
  }
}

export function newGroup(
  matchAll: boolean = true,
  items?: (FilterCondition | FilterGroup)[],
): FilterGroup {
  return { type: 'group', id: newGuid(), matchAll, negate: false, items: items ?? [] }
}

function hasValue(v: unknown): boolean {
  if (v === undefined || v === null || v === '') return false
  if (Array.isArray(v)) return v.length > 0
  return true
}

/** the condition can be sent (field, operator and - if needed - a value) */
export function isCompleteCondition(c: FilterCondition): boolean {
  if (!c.field || !c.operator) return false
  return isValuelessOperator(c.operator) || hasValue(c.value)
}

/** number of incomplete conditions in a tree */
export function countIncomplete(group: FilterGroup): number {
  return group.items.reduce(
    (n, item) =>
      n + (item.type == 'group' ? countIncomplete(item) : isCompleteCondition(item) ? 0 : 1),
    0,
  )
}

/** number of complete conditions in a tree */
export function countConditions(group: FilterGroup): number {
  return group.items.reduce(
    (n, item) =>
      n + (item.type == 'group' ? countConditions(item) : isCompleteCondition(item) ? 1 : 0),
    0,
  )
}

// ------------------------------------------------------------------ to / from LogicalExpression

const serialize = (v: unknown): string => JSON.stringify(v === undefined ? null : v)

function conditionToPredicates(c: FilterCondition): {
  predicates: FieldPredicate[]
  subTree: LogicalExpression[]
} {
  const field: string = c.field!
  const p = (operator: string, value: unknown): FieldPredicate => ({
    fieldName: field,
    operator,
    valueSerialized: serialize(value),
  })
  switch (c.operator) {
    case 'contains':
      return { predicates: [p('>=', c.value)], subTree: [] }
    case 'startsWith':
      return { predicates: [p('|*', c.value)], subTree: [] }
    case 'endsWith':
      return { predicates: [p('*|', c.value)], subTree: [] }
    case 'isEmpty':
      return { predicates: [p('==', null)], subTree: [] }
    case 'isNotEmpty':
      return { predicates: [p('!=', null)], subTree: [] }
    case 'in': {
      const values: unknown[] = Array.isArray(c.value) ? c.value : [c.value]
      return {
        predicates: [values.length == 1 ? p('==', values[0]) : p('in', values)],
        subTree: [],
      }
    }
    case '==':
    case '!=':
      if (Array.isArray(c.value)) {
        // several values for '==' / '!=': one of them / none of them
        const values: unknown[] = c.value
        if (c.operator == '==') return { predicates: [p('in', values)], subTree: [] }
        return {
          predicates: [],
          subTree: [
            {
              matchAll: true,
              negate: false,
              subTree: [],
              predicates: values.map((v) => p('!=', v)),
            },
          ],
        }
      }
      return { predicates: [p(c.operator, c.value)], subTree: [] }
    default:
      return { predicates: [p(c.operator!, c.value)], subTree: [] }
  }
}

/**
 * The FUSE expression of a tree. Incomplete conditions and empty groups are left out;
 * null when nothing is left.
 */
export function filterGroupToExpression(group: FilterGroup): LogicalExpression | null {
  const predicates: FieldPredicate[] = []
  const subTree: LogicalExpression[] = []
  group.items.forEach((item) => {
    if (item.type == 'group') {
      const e: LogicalExpression | null = filterGroupToExpression(item)
      if (!e) return
      // a single condition of a group with the same combination needs no own level
      if (!e.negate && e.subTree.length == 0 && e.predicates.length == 1)
        predicates.push(e.predicates[0])
      else subTree.push(e)
    } else if (isCompleteCondition(item)) {
      const r = conditionToPredicates(item)
      predicates.push(...r.predicates)
      subTree.push(...r.subTree)
    }
  })
  if (predicates.length == 0 && subTree.length == 0) return null
  return { matchAll: group.matchAll, negate: group.negate, predicates, subTree }
}

function parseValue(valueSerialized: string | null | undefined): unknown {
  if (valueSerialized === null || valueSerialized === undefined) return null
  try {
    return JSON.parse(valueSerialized)
  } catch {
    // raw strings are tolerated (older filters)
    return valueSerialized
  }
}

function predicateToCondition(p: FieldPredicate, fields: FilterField[]): FilterCondition {
  const field: FilterField | undefined = fields.find(
    (f) => f.name.toLocaleLowerCase() == (p.fieldName ?? '').toLocaleLowerCase(),
  )
  const value: unknown = parseValue(p.valueSerialized)
  const kind: ColumnFilterKind | undefined = field?.kind
  let operator: FilterOperator
  switch (p.operator) {
    case '|*':
      operator = 'startsWith'
      break
    case '*|':
      operator = 'endsWith'
      break
    case '>=':
      operator = kind == 'text' || kind == undefined ? 'contains' : '>='
      break
    case 'in':
      operator = 'in'
      break
    case '==':
    case '=':
      operator = value === null ? 'isEmpty' : '=='
      break
    case '!=':
      operator = value === null ? 'isNotEmpty' : '!='
      break
    default:
      operator = (p.operator as FilterOperator) ?? '=='
  }
  let v: unknown = value
  if (operator == 'in' && !Array.isArray(v)) v = [v]
  // choices and lookups are edited as lists
  if ((kind == 'choice' || kind == 'lookup') && operator == '==' && v !== null) {
    operator = 'in'
    v = [v]
  }
  if ((kind == 'date' || kind == 'datetime') && typeof v == 'string')
    v = kind == 'date' ? v.slice(0, 10) : v.slice(0, 16)
  return {
    type: 'condition',
    id: newGuid(),
    field: field?.name ?? p.fieldName,
    operator,
    value: isValuelessOperator(operator) ? undefined : v,
  }
}

/** the editable tree of an expression (null: an empty AND group) */
export function expressionToFilterGroup(
  expression: LogicalExpression | null | undefined,
  fields: FilterField[],
): FilterGroup {
  if (!expression) return newGroup(true)
  return {
    type: 'group',
    id: newGuid(),
    matchAll: expression.matchAll !== false,
    negate: !!expression.negate,
    items: [
      ...(expression.predicates ?? []).map((p) => predicateToCondition(p, fields)),
      ...(expression.subTree ?? []).map((e) => expressionToFilterGroup(e, fields)),
    ],
  }
}

// ------------------------------------------------------------------ fields and descriptions

/** the filterable fields of schema columns (DataSourceTable / columnsFromSchema) */
const BOOLEAN_CHOICES = [
  { value: true, label: 'Yes' },
  { value: false, label: 'No' },
]

export function filterFieldsOf(columns: SchemaColumn[]): FilterField[] {
  return columns
    .filter((c) => !!c.filterKind && !!c.fieldName)
    .map((c) => ({
      name: c.fieldName,
      label: columnLabel(c),
      // yes/no columns carry Yes/No as choices, but are compared with "is" only
      kind: c.type == 'boolean' ? 'boolean' : c.filterKind!,
      choices: c.type == 'boolean' ? (c.choices ?? BOOLEAN_CHOICES) : c.choices,
      lookupEntityName: c.lookupEntityName,
      required: !!c.fieldSchema?.required,
    }))
}

/**
 * A readable text of an expression, e.g. "Segment is Enterprise and (Revenue ≥ 1000 or Active is Yes)".
 * `formatValue` turns values into text (lookup labels, dates); the default is the value itself.
 */
export function describeExpression(
  expression: LogicalExpression | null | undefined,
  fields: FilterField[],
  formatValue?: (value: unknown, field: FilterField | undefined) => string,
): string {
  if (!expression) return ''
  const text = (v: unknown, field?: FilterField): string => {
    if (formatValue) return formatValue(v, field)
    const choice = field?.choices?.find((c) => c.value === v || String(c.value) == String(v))
    if (choice) return choice.label
    if (typeof v == 'string') return `'${v}'`
    return String(v)
  }
  const describeGroup = (e: LogicalExpression, nested: boolean): string => {
    const group: FilterGroup = expressionToFilterGroup({ ...e, subTree: [] }, fields)
    const parts: string[] = group.items.map((item) => {
      const c = item as FilterCondition
      const field: FilterField | undefined = fields.find((f) => f.name == c.field)
      const label: string = field?.label ?? c.field ?? ''
      const op: string =
        operatorsOf(field?.kind ?? 'text').find((o) => o.value == c.operator)?.label ??
        (c.operator == 'in' ? 'is one of' : String(c.operator))
      if (isValuelessOperator(c.operator)) return `${label} ${op}`
      if (Array.isArray(c.value)) {
        const values: string[] = c.value.map((v) => text(v, field))
        return values.length == 1
          ? `${label} is ${values[0]}`
          : `${label} is one of ${values.join(', ')}`
      }
      return `${label} ${op} ${text(c.value, field)}`
    })
    ;(e.subTree ?? []).forEach((s) => parts.push(describeGroup(s, true)))
    const joined: string = parts.join(e.matchAll === false ? ' or ' : ' and ')
    const result: string = nested && parts.length > 1 ? `(${joined})` : joined
    return e.negate ? `not ${parts.length > 1 && !nested ? `(${result})` : result}` : result
  }
  return describeGroup(expression, false)
}
