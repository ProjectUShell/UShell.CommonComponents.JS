/*
 * Column filters of a data table as FUSE-fx expressions.
 *
 * The operators follow the operator table of FUSE-fx.RepositoryContract (doc/query-operators.md):
 * for strings `>=` means "contains", `|*` "starts with", `*|` "ends with"; for numbers and dates
 * `>=` / `<=` compare. Values are serialized as JSON (`FieldPredicate.ValueSerialized`). Several
 * column filters are combined with AND - a filter is never dropped silently.
 */
import { LogicalExpression } from 'fusefx-repositorycontract'

/** one predicate of a LogicalExpression */
type FieldPredicate = LogicalExpression['predicates'][number]
import { FieldOperators } from '../data/FieldOperators'

/** what a filter editor offers for a column */
export type ColumnFilterKind =
  'text' | 'number' | 'date' | 'datetime' | 'boolean' | 'choice' | 'lookup' | 'guid'

export type TextFilterOperator = 'contains' | 'startsWith' | 'endsWith' | 'equals' | 'notEquals'

/** the filter of one column (as the user set it) */
export type ColumnFilterValue =
  | { kind: 'text'; operator: TextFilterOperator; value: string }
  /** numbers, dates: inclusive bounds (dates as 'yyyy-mm-dd', datetimes as ISO string); one bound may be missing */
  | { kind: 'range'; from?: number | string | null; to?: number | string | null }
  /** booleans, known values, lookups: one of the values (null = empty) */
  | { kind: 'choice'; values: unknown[] }
  | { kind: 'empty' }
  | { kind: 'notEmpty' }

function predicate(fieldName: string, operator: string, value: unknown): FieldPredicate {
  return {
    fieldName,
    operator,
    valueSerialized: JSON.stringify(value === undefined ? null : value),
  }
}

function expression(
  predicates: FieldPredicate[],
  matchAll: boolean = true,
  subTree: LogicalExpression[] = [],
): LogicalExpression {
  return { matchAll, negate: false, predicates, subTree }
}

const textOperators: { [o in TextFilterOperator]: string } = {
  contains: FieldOperators.Contains,
  startsWith: FieldOperators.StartsWith,
  endsWith: FieldOperators.EndsWith,
  equals: FieldOperators.Equal,
  notEquals: FieldOperators.NotEqual,
}

/** the next day of a 'yyyy-mm-dd' date (for an inclusive "to" of date-only filters) */
function nextDay(date: string): string | null {
  const m: RegExpMatchArray | null = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!m) return null
  const d: Date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1))
  return d.toISOString().substring(0, 10)
}

function isSet(v: unknown): boolean {
  return v !== undefined && v !== null && v !== ''
}

/** true if the filter restricts nothing (e.g. an empty text) */
export function isEmptyColumnFilter(filter: ColumnFilterValue | null | undefined): boolean {
  if (!filter) return true
  switch (filter.kind) {
    case 'text':
      return filter.value === undefined || filter.value === null || filter.value === ''
    case 'range':
      return !isSet(filter.from) && !isSet(filter.to)
    case 'choice':
      return !filter.values || filter.values.length == 0
    default:
      return false
  }
}

/**
 * The FUSE-fx expression of a column filter, or null if it restricts nothing.
 * `fieldKind` decides the meaning of ranges ('date': "to" includes the whole day).
 */
export function columnFilterToExpression(
  fieldName: string,
  filter: ColumnFilterValue | null | undefined,
  fieldKind?: ColumnFilterKind,
): LogicalExpression | null {
  if (!filter || isEmptyColumnFilter(filter)) return null
  switch (filter.kind) {
    case 'text':
      return expression([predicate(fieldName, textOperators[filter.operator], filter.value)])
    case 'range': {
      const predicates: FieldPredicate[] = []
      if (isSet(filter.from))
        predicates.push(predicate(fieldName, FieldOperators.GreaterOrEqual, filter.from))
      if (isSet(filter.to)) {
        const end: string | null =
          fieldKind == 'date' && typeof filter.to == 'string' ? nextDay(filter.to) : null
        predicates.push(
          end
            ? predicate(fieldName, FieldOperators.Less, end)
            : predicate(fieldName, FieldOperators.LessOrEqual, filter.to),
        )
      }
      return expression(predicates)
    }
    case 'choice': {
      const values: unknown[] = filter.values.filter((v) => v !== null && v !== undefined)
      const withEmpty: boolean = values.length != filter.values.length
      const valuePredicate: FieldPredicate | null =
        values.length == 0
          ? null
          : values.length == 1
            ? predicate(fieldName, FieldOperators.Equal, values[0])
            : predicate(fieldName, FieldOperators.In, values)
      if (!withEmpty) return expression([valuePredicate!])
      // "one of the values OR empty": explicit OR node (FUSE never ORs implicitly)
      const predicates: FieldPredicate[] = [predicate(fieldName, FieldOperators.Equal, null)]
      if (valuePredicate) predicates.unshift(valuePredicate)
      return expression(predicates, false)
    }
    case 'empty':
      return expression([predicate(fieldName, FieldOperators.Equal, null)])
    case 'notEmpty':
      return expression([predicate(fieldName, FieldOperators.NotEqual, null)])
  }
}

/**
 * Combines expressions with AND (each one as sub tree, so its own AND/OR stays intact).
 * Returns undefined if there is nothing to combine.
 */
export function combineExpressions(
  parts: (LogicalExpression | null | undefined)[],
): LogicalExpression | undefined {
  const used: LogicalExpression[] = parts.filter(
    (p): p is LogicalExpression => !!p && !isEmptyExpression(p),
  )
  if (used.length == 0) return undefined
  if (used.length == 1) return used[0]
  return expression([], true, used)
}

/** true if the expression has no predicates in its whole tree (matches everything) */
export function isEmptyExpression(e: LogicalExpression | null | undefined): boolean {
  if (!e) return true
  if (e.predicates && e.predicates.length > 0) return false
  return (e.subTree ?? []).every((s) => isEmptyExpression(s))
}

/** the expression of all column filters (AND), undefined if none is set */
export function columnFiltersToExpression(
  filters: { [columnKey: string]: ColumnFilterValue | null | undefined },
  columns: { key: string; fieldName: string; filterKind?: ColumnFilterKind }[],
): LogicalExpression | undefined {
  return combineExpressions(
    Object.keys(filters).map((key) => {
      const column = columns.find((c) => c.key == key)
      return column
        ? columnFilterToExpression(column.fieldName, filters[key], column.filterKind)
        : null
    }),
  )
}

const textOperatorLabels: { [o in TextFilterOperator]: string } = {
  contains: 'contains',
  startsWith: 'starts with',
  endsWith: 'ends with',
  equals: '=',
  notEquals: '≠',
}

/** short text of a filter for chips, e.g. "contains 'Berlin'", "≥ 100", "Yes, No" */
export function describeColumnFilter(
  filter: ColumnFilterValue,
  formatValue: (value: unknown) => string = (v) => String(v),
): string {
  switch (filter.kind) {
    case 'text':
      return `${textOperatorLabels[filter.operator]} '${filter.value}'`
    case 'range':
      if (isSet(filter.from) && isSet(filter.to))
        return `${formatValue(filter.from)} – ${formatValue(filter.to)}`
      if (isSet(filter.from)) return `≥ ${formatValue(filter.from)}`
      return `≤ ${formatValue(filter.to)}`
    case 'choice':
      return filter.values
        .map((v) => (v === null || v === undefined ? '(empty)' : formatValue(v)))
        .join(', ')
    case 'empty':
      return 'is empty'
    case 'notEmpty':
      return 'is not empty'
  }
}
