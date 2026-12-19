import { PagingParams } from 'fusefx-repositorycontract'

/**
 * 'limit' and 'skip' arguments of the FUSE-fx repository methods (GetEntities, GetEntityRefs, ...).
 * Without paging params nothing is sent, so the backend applies its default.
 */
export function getPagingArgs(pagingParams?: PagingParams): { limit?: number; skip?: number } {
  if (!pagingParams || !pagingParams.pageSize) return {}
  const pageNumber: number = pagingParams.pageNumber > 0 ? pagingParams.pageNumber : 1
  return {
    limit: pagingParams.pageSize,
    skip: (pageNumber - 1) * pagingParams.pageSize,
  }
}

function normalizeKey(key: any): any {
  if (key === null || key === undefined) return null
  if (typeof key === 'object') {
    const result: any = {}
    Object.keys(key).forEach((k) => (result[k.toLocaleLowerCase()] = normalizeKey(key[k])))
    return result
  }
  // keys of int64 fields may come back as string (or vice versa); guids case-insensitive
  return String(key).toLocaleLowerCase()
}

export function areKeysEqual(k1: any, k2: any): boolean {
  return JSON.stringify(normalizeKey(k1)) === JSON.stringify(normalizeKey(k2))
}

/**
 * Evaluates the UJMW answer of 'TryDeleteEntities' (returns the keys of the deleted entities):
 * throws on fault, true if all requested keys were deleted, else false.
 */
export function evaluateDeleteResult(response: any, requestedKeys: any[]): boolean {
  if (response && response.fault) {
    console.error('Delete failed', { keys: requestedKeys, fault: response.fault })
    throw response.fault
  }
  const deletedKeys: any = response ? response.return : null
  if (!Array.isArray(deletedKeys)) return false
  return requestedKeys.every((rk) => deletedKeys.some((dk: any) => areKeysEqual(rk, dk)))
}

/**
 * Filter argument for 'Count': FUSE-fx requires a tree there ('Value cannot be null (Parameter tree)'),
 * so a missing filter is sent as an empty expression (matches all).
 */
export function countFilter(filter: any): any {
  return filter ?? { matchAll: true, negate: false, predicates: [], subTree: [] }
}
