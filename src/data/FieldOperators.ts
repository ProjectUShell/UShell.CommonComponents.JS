/**
 * Operators for `FieldPredicate.operator`, identical to `FieldOperators` of FUSE-fx.RepositoryContract
 * (the backend contract). Always use these constants when building a filter that is sent to a backend.
 */
export const FieldOperators = {
  /** valid for all data types */
  Equal: '==',
  /** valid for all data types */
  NotEqual: '!=',
  /** numbers and dates */
  Less: '<',
  /** numbers and dates; for strings: 'substring of' */
  LessOrEqual: '<=',
  /** numbers and dates */
  Greater: '>',
  /** numbers and dates; for strings: 'contains' */
  GreaterOrEqual: '>=',
  /** strings only */
  StartsWith: '|*',
  /** strings only */
  EndsWith: '*|',
  /** strings: same value as LessOrEqual */
  SubstringOf: '<=',
  /** strings: same value as GreaterOrEqual */
  Contains: '>=',
  /** value is a serialized array */
  In: 'in',
} as const

/**
 * Legacy spelling of the equals operator, which older versions of the components wrote into filters.
 * It is NOT understood by FUSE backends; only accepted when evaluating filters on the client side
 * (e.g. filters persisted in a UnitOfWork).
 */
export const LegacyEqualOperator = '='

export function isEqualOperator(operator: string): boolean {
  return operator === FieldOperators.Equal || operator === LegacyEqualOperator
}
