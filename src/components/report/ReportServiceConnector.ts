import { LogicalExpression } from 'fusefx-repositorycontract'
import { normalizeFilterForBackend } from '../../data/FuseDataStore'
import { IReportService, ReportResult } from './IReportService'
import { cleanReportFilter } from './ReportUtils'
import { EntitySchema } from 'fusefx-modeldescription'
import { ReportDefinition } from './ReportDefinition'

/** the content of an answer; http errors and faults reject with their message */
async function readResponse(r: Response): Promise<any> {
  const text: string = await r.text()
  let content: any = undefined
  try {
    content = text ? JSON.parse(text) : undefined
  } catch {
    // not JSON, e.g. an error page
  }
  if (!r.ok || content?.fault) {
    throw new Error(content?.fault || content?.title || `The report service answered ${r.status}`)
  }
  if (content === undefined) throw new Error('The report service sent no valid answer')
  return content.return ?? content
}

/** Reports of a FUSE-fx report service (`GenerateReport`, `GetEntitySchema`). */
export class ReportServiceConnector implements IReportService {
  private _Url: string
  constructor(url: string) {
    this._Url = url
  }

  generateReport(
    report: ReportDefinition,
    sortedBy: string[],
    limit: number,
    skip: number,
  ): Promise<ReportResult> {
    return fetch(this._Url + '/GenerateReport', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        filter: normalizeFilterForBackend(
          cleanReportFilter(report.filter) ?? new LogicalExpression(),
        ),
        groupBy: report.groupBy,
        stackBy: report.stackBy,
        reportValues: report.reportValues,
        sortedBy: sortedBy,
        limit: limit,
        skip: skip,
      }),
    }).then(readResponse)
  }

  getEntitySchema(): Promise<EntitySchema> {
    return fetch(this._Url + '/GetEntitySchema', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    }).then(readResponse)
  }
}
