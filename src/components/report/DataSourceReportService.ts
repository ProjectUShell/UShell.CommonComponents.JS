import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import { EntityLayout } from '../../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { combineExpressions } from '../../binding/columnFilters'
import { columnsFromSchema, SchemaColumn } from '../../binding/schemaColumns'
import { EntitySchemaService } from '../../data/EntitySchemaService'
import { buildIsInFilter } from '../../utils/LogicUtils'
import { getValue } from '../../utils/StringUtils'
import { IReportService, ReportResult } from './IReportService'
import { ReportDefinition } from './ReportDefinition'
import { evaluateReport, parseReportField, ReportRow, sortReportRows } from './reportEvaluation'
import { cleanReportFilter } from './ReportUtils'
import { reportLayoutOf } from './useReportFields'

export interface DataSourceReportServiceOptions {
  /** labels of referenced records (lookups) and the schema root */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** relations and known values; default: from `dataSourceManager` */
  schemaRoot?: SchemaRoot | null
  /** labels and static dropdown entries */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** most records that are loaded (default 10,000); the result tells when there are more */
  maxRecords?: number
  /** fixed filter, e.g. the parent record; combined with the filter of the report */
  filter?: LogicalExpression | null
  /** how long loaded records are reused in ms (default 30,000); `reload()` drops them */
  cacheTime?: number
}

const LOAD_PAGE_SIZE = 1000
const LOOKUP_CHUNK_SIZE = 500

type Loaded = { records: any[]; total: number }

/**
 * Reports over any `IDataSource` (FUSE-fx repository, local store): the records are loaded and evaluated
 * in the browser, no report service is needed in the backend. For large tables use a backend service.
 * Besides fields, reports can group by periods: `month(OrderDate)`, also year, quarter and day.
 *
 * @example
 * const service = useMemo(() => new DataSourceReportService(orders, { dataSourceManager }), [orders])
 */
export class DataSourceReportService implements IReportService {
  readonly supportsDateParts = true
  readonly schemaRoot: SchemaRoot | null
  readonly dataSourceManager: IDataSourceManagerWidget | null
  readonly layout: EntityLayout | LayoutDescriptionRoot | null

  private cache: { key: string; time: number; data: Promise<Loaded> } | null = null
  private lookupLabels: { [entityName: string]: Map<string, string> } = {}

  constructor(
    private readonly dataSource: IDataSource,
    private readonly options: DataSourceReportServiceOptions = {},
  ) {
    this.dataSourceManager = options.dataSourceManager ?? null
    this.layout = options.layout ?? null
    let root: SchemaRoot | null = options.schemaRoot ?? null
    if (!root) {
      try {
        root = this.dataSourceManager?.getSchemaRoot() ?? null
      } catch {
        // the schema is not loaded: reports work, without lookups and known values
      }
    }
    this.schemaRoot = root
  }

  getEntitySchema(): Promise<EntitySchema> {
    return this.dataSource.entitySchema
      ? Promise.resolve(this.dataSource.entitySchema)
      : Promise.reject(new Error('The data source has no entity schema'))
  }

  /** the next report loads the records again */
  reload(): void {
    this.cache = null
    this.lookupLabels = {}
  }

  async generateReport(
    report: Pick<ReportDefinition, 'groupBy' | 'stackBy' | 'reportValues' | 'filter'>,
    sortedBy: string[] = [],
    limit: number = 0,
    skip: number = 0,
  ): Promise<ReportResult> {
    const { records, total } = await this.load(cleanReportFilter(report.filter))
    const schema: EntitySchema | undefined = this.dataSource.entitySchema
    const columns: SchemaColumn[] = schema
      ? columnsFromSchema(schema, {
          schemaRoot: this.schemaRoot,
          layout: reportLayoutOf(this.layout, schema.name),
          showSystemInternal: true,
        })
      : []
    const labels = await this.labelsFor(
      [...(report.groupBy ?? []), ...(report.stackBy ?? [])],
      columns,
      records,
    )
    const rows: ReportRow[] = sortReportRows(
      evaluateReport(records, report, {
        fields: schema?.fields.map((f) => f.name),
        labelOf: (field, value) => labels[field]?.get(String(value)),
      }),
      sortedBy,
    )
    return {
      page: rows.slice(skip, limit > 0 ? skip + limit : undefined),
      totalCount: rows.length,
      loadedRecords: records.length,
      totalRecords: total,
    }
  }

  private load(filter: LogicalExpression | undefined): Promise<Loaded> {
    const combined: LogicalExpression | undefined =
      combineExpressions([this.options.filter, filter]) ?? undefined
    const key: string = JSON.stringify(combined ?? null)
    const now: number = Date.now()
    if (this.cache?.key == key && now - this.cache.time < (this.options.cacheTime ?? 30000))
      return this.cache.data
    const entry = { key, time: now, data: this.loadAll(combined) }
    this.cache = entry
    // an error is not kept
    entry.data.catch(() => {
      if (this.cache == entry) this.cache = null
    })
    return entry.data
  }

  private async loadAll(filter: LogicalExpression | undefined): Promise<Loaded> {
    const max: number = Math.max(1, this.options.maxRecords ?? 10000)
    const schema: EntitySchema | undefined = this.dataSource.entitySchema
    // a stable order: otherwise records can be skipped or repeated between pages
    const sorting = schema
      ? EntitySchemaService.getPrimaryKeyProps(schema)
          .filter((k) => schema.fields.some((f) => f.name == k))
          .map((fieldName) => ({ fieldName, descending: false }))
      : []
    let pageSize: number = Math.min(LOAD_PAGE_SIZE, max)
    const records: any[] = []
    let total = 0
    for (let pageNumber = 1; ; pageNumber++) {
      const result = await this.dataSource.getRecords(filter, { pageNumber, pageSize }, sorting)
      const page: any[] = result?.page ?? []
      records.push(...page)
      total = Math.max(Number(result?.total ?? 0), records.length)
      if (page.length == 0 || records.length >= Math.min(total, max)) break
      // the backend limits the page size: go on in its steps
      if (pageNumber == 1 && page.length < pageSize) pageSize = page.length
    }
    return { records: records.slice(0, max), total }
  }

  /** the labels of known values and referenced records; equal labels get the key behind them */
  private async labelsFor(
    names: string[],
    columns: SchemaColumn[],
    records: any[],
  ): Promise<{ [field: string]: Map<string, string> }> {
    const result: { [field: string]: Map<string, string> } = {}
    for (const { field, part } of names.map(parseReportField)) {
      const column = columns.find(
        (c) => c.fieldName.toLocaleLowerCase() == field.toLocaleLowerCase(),
      )
      if (part || !column || result[field]) continue
      if (column.lookupEntityName) {
        const keys = Array.from(new Set(records.map((r) => getValue(r, column.fieldName)))).filter(
          (k) => k !== null && k !== undefined && k !== '',
        )
        result[field] = uniqueLabels(await this.loadLabels(column.lookupEntityName, keys))
      } else if (column.choices) {
        result[field] = uniqueLabels(new Map(column.choices.map((c) => [String(c.value), c.label])))
      }
    }
    return result
  }

  private async loadLabels(entityName: string, keys: any[]): Promise<Map<string, string>> {
    const known = (this.lookupLabels[entityName] ??= new Map())
    const missing: any[] = keys.filter((k) => !known.has(String(k)))
    const ds: IDataSource | null | undefined = this.dataSourceManager?.tryGetDataSource(entityName)
    const keyFields: string[] = ds?.entitySchema
      ? EntitySchemaService.getPrimaryKeyProps(ds.entitySchema)
      : []
    if (ds && keyFields.length == 1) {
      const chunks: any[][] = []
      for (let i = 0; i < missing.length; i += LOOKUP_CHUNK_SIZE)
        chunks.push(missing.slice(i, i + LOOKUP_CHUNK_SIZE))
      try {
        const pages = await Promise.all(
          chunks.map((chunk) =>
            ds.getEntityRefs(buildIsInFilter(keyFields[0], chunk), {
              pageNumber: 1,
              pageSize: chunk.length,
            }),
          ),
        )
        for (const ref of pages.flatMap((p) => (p?.page ?? []) as any[]))
          known.set(String(ref.key), String(ref.label ?? ref.key))
      } catch (e) {
        // the report is still right, it shows the keys
        console.warn('Loading lookup labels failed for', entityName, e)
      }
    }
    return new Map(keys.map((k) => [String(k), known.get(String(k)) ?? String(k)]))
  }
}

function uniqueLabels(labels: Map<string, string>): Map<string, string> {
  const counts = new Map<string, number>()
  labels.forEach((label) => counts.set(label, (counts.get(label) ?? 0) + 1))
  return new Map(
    Array.from(labels, ([key, label]): [string, string] => [
      key,
      counts.get(label)! > 1 ? `${label} (${key})` : label,
    ]),
  )
}
