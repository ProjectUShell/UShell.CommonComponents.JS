import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import { searchExpressionOf } from './schemaColumns'

export interface LookupOption {
  value: unknown
  label: string
}

/**
 * Loads the options of a lookup (the records of the referenced entity as key + label) for a search
 * text: `getEntityRefs` with the search filter of the referenced entity, first 50.
 */
export function lookupOptionsLoader(
  manager: IDataSourceManagerWidget | null | undefined,
  entityName: string,
  pageSize: number = 50,
): (search: string) => Promise<LookupOption[]> {
  return (text: string) => {
    const ds: IDataSource | null | undefined = manager?.tryGetDataSource(entityName)
    if (!ds) return Promise.resolve([])
    const filter: LogicalExpression | undefined =
      text && ds.entitySchema ? (searchExpressionOf(ds.entitySchema, text) ?? undefined) : undefined
    return ds.getEntityRefs(filter, { pageNumber: 1, pageSize }).then((r) =>
      (r?.page ?? []).map((ref: any) => ({
        value: ref.key,
        label: String(ref.label ?? ref.key),
      })),
    )
  }
}
