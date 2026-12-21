import { EntityLayout } from '../../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSourceManagerWidget } from 'ushell-modulebase'
import { ReportDefinition } from './ReportDefinition'

export interface ReportResult {
  /** one row per group */
  page: { [key: string]: any }[]
  /** number of groups */
  totalCount: number
  /** OPTIONAL: evaluated records; less than `totalRecords`: the report is incomplete (shown as a note) */
  loadedRecords?: number
  /** OPTIONAL: records matching the filter */
  totalRecords?: number
}

export interface IReportService {
  /** `sortedBy`: field or value names, '^' in front means descending */
  generateReport(
    report: ReportDefinition,
    sortedBy: string[],
    limit: number,
    skip: number,
  ): Promise<ReportResult>

  getEntitySchema(): Promise<EntitySchema>

  /** OPTIONAL: relations and known values, for the labels and the filter of the editor */
  readonly schemaRoot?: SchemaRoot | null
  /** OPTIONAL: finds referenced records in the filter of the editor */
  readonly dataSourceManager?: IDataSourceManagerWidget | null
  /** OPTIONAL: labels and static dropdown entries */
  readonly layout?: EntityLayout | LayoutDescriptionRoot | null
  /** OPTIONAL: can group by periods, e.g. `month(OrderDate)` */
  readonly supportsDateParts?: boolean
  /** OPTIONAL: drops cached data */
  reload?(): void
}
