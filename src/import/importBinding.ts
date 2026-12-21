/* Data source side of the import: referenced and existing records. */
import { EntitySchema } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import { searchExpressionOf, searchFieldsOf } from '../binding/schemaColumns'
import { SchemaFormField, propertyKeyOf } from '../binding/schemaFields'
import { FieldOperators } from '../data/FieldOperators'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { buildIsInFilter } from '../utils/LogicUtils'
import { ImportMatch, keyText, plainText } from './importModel'

const parallel = 4
/** a referenced entity with fewer records is loaded once */
const loadAllLimit = 1000

async function inParallel<T>(items: T[], work: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  const worker = async () => {
    while (next < items.length) await work(items[next++])
  }
  await Promise.all(Array.from({ length: Math.min(parallel, items.length) }, worker))
}

/**
 * Finds the records a text means: by its label, otherwise by the key, otherwise by any other text field
 * (e.g. a number or a code). Only complete matches count.
 */
export function matchRecords(schema: EntitySchema, records: any[], text: string): ImportMatch[] {
  const wanted: string = plainText(text)
  const same = (v: unknown): boolean =>
    String(v ?? '')
      .trim()
      .toLowerCase() == text.trim().toLowerCase()
  const keyOf = (r: any): unknown => EntitySchemaService.getPrimaryKey(schema, r)
  const labelOf = (r: any): string =>
    String(EntitySchemaService.getLabelByEntitySchema(schema, r) ?? '')
  const texts: string[] = searchFieldsOf(schema)
  const tests: ((r: any) => boolean)[] = [
    (r) => same(labelOf(r)),
    (r) => wanted != '' && plainText(labelOf(r)) == wanted,
    (r) => same(keyOf(r)),
    (r) => texts.some((f) => same(r[propertyKeyOf(r, f)])),
  ]
  for (const test of tests) {
    const hits: any[] = records.filter(test)
    if (hits.length > 0) return hits.map((r) => ({ value: keyOf(r), label: labelOf(r) }))
  }
  return []
}

/** `resolve` of a lookup field: the keys of the records the texts of a file mean */
export function lookupResolver(manager: IDataSourceManagerWidget, entityName: string) {
  let all: Promise<any[] | null> | null = null
  return async (texts: string[], signal?: AbortSignal): Promise<Map<string, ImportMatch[]>> => {
    const ds: IDataSource | null = manager.tryGetDataSource(entityName)
    if (!ds?.entitySchema) throw new Error(`The data source "${entityName}" was not found.`)
    const schema: EntitySchema = ds.entitySchema
    all ??= ds
      .getRecords(undefined, { pageNumber: 1, pageSize: loadAllLimit })
      .then((r) => ((r?.page?.length ?? 0) < loadAllLimit ? (r?.page ?? []) : null))
    let records: any[] | null
    try {
      records = await all
    } catch (e) {
      all = null
      throw e
    }
    const result = new Map<string, ImportMatch[]>()
    if (records) {
      const list: any[] = records
      texts.forEach((t) => result.set(t, matchRecords(schema, list, t)))
      return result
    }
    await inParallel(texts, async (t) => {
      signal?.throwIfAborted()
      const filter: LogicalExpression | null = searchExpressionOf(schema, t)
      const found: any[] = filter
        ? ((await ds.getRecords(filter, { pageNumber: 1, pageSize: 500 }))?.page ?? [])
        : []
      result.set(t, matchRecords(schema, found, t))
    })
    return result
  }
}

/** the records with the same key fields, in the order of `keys` */
export async function findByKeys(
  ds: IDataSource,
  fields: SchemaFormField[],
  keys: { [field: string]: unknown }[],
  signal?: AbortSignal,
): Promise<any[][]> {
  if (keys.length == 0) return []
  const names: string[] = Object.keys(keys[0])
  const used: SchemaFormField[] = names.map((n) => fields.find((f) => f.name == n)!)
  const keyOf = (read: (name: string) => unknown): string | null => keyText(names.map(read), used)
  const filterOf = (chunk: { [field: string]: unknown }[]): LogicalExpression =>
    names.length == 1
      ? buildIsInFilter(
          names[0],
          chunk.map((k) => k[names[0]]),
        )
      : {
          matchAll: false,
          negate: false,
          predicates: [],
          subTree: chunk.map((k) => ({
            matchAll: true,
            negate: false,
            subTree: [],
            predicates: names.map((n) => ({
              fieldName: n,
              operator: FieldOperators.Equal,
              valueSerialized: JSON.stringify(k[n]),
            })),
          })),
        }
  const size: number = names.length == 1 ? 200 : 25
  const chunks: { [field: string]: unknown }[][] = []
  for (let i = 0; i < keys.length; i += size) chunks.push(keys.slice(i, i + size))
  const found = new Map<string, any[]>()
  const pageSize = 500
  await inParallel(chunks, async (chunk) => {
    const filter: LogicalExpression = filterOf(chunk)
    for (let pageNumber = 1; ; pageNumber++) {
      signal?.throwIfAborted()
      const page: any[] = (await ds.getRecords(filter, { pageNumber, pageSize }))?.page ?? []
      page.forEach((r) => {
        const key: string | null = keyOf((n) => r[propertyKeyOf(r, n)])
        if (key !== null) found.set(key, [...(found.get(key) ?? []), r])
      })
      if (page.length < pageSize) break
    }
  })
  return keys.map((k) => found.get(keyOf((n) => k[n]) ?? '') ?? [])
}
