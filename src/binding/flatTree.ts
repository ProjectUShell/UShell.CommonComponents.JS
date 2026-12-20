/**
 * A tree of a flat list (e.g. a page of records with a ParentId): `isParent(child, parent)` decides.
 * Records without a parent in the list are roots. The records are not changed.
 */
export interface FlatTree<T = any> {
  roots: T[]
  /** children of a record (empty for leaves) */
  getChildren: (record: T) => T[]
  /** the records that have children */
  parents: T[]
}

export function flatTree<T = any>(records: T[], isParent: (child: T, parent: T) => boolean): FlatTree<T> {
  const children: Map<T, T[]> = new Map()
  const hasParent: Set<T> = new Set()
  records.forEach((c) => {
    const parent: T | undefined = records.find((p) => p !== c && isParent(c, p))
    if (parent === undefined) return
    hasParent.add(c)
    children.set(parent, [...(children.get(parent) ?? []), c])
  })
  return {
    roots: records.filter((r) => !hasParent.has(r)),
    getChildren: (r: T) => children.get(r) ?? [],
    parents: Array.from(children.keys()),
  }
}
