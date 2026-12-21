import { IReportRepository } from './IReportRepository'
import { ReportDefinition } from './ReportDefinition'
import { loadJson, saveJson } from '../../_Utilities/SafeStorage'

const defaultStorageKey = 'LocalStorageReportRepository'

function loadRepo(storageKey: string): ReportDefinition[] {
  const res = loadJson<unknown>(storageKey, [])
  return Array.isArray(res) ? (res as ReportDefinition[]) : []
}

/** Stores reports in the browser of the user. */
export class LocalStorageReportRepository implements IReportRepository {
  /** @param storageKey give each entity its own key, otherwise all share one list */
  constructor(private readonly storageKey: string = defaultStorageKey) {}

  canSaveReport(report: ReportDefinition): { success: boolean; reason: string } {
    return { success: report.folder != 'Base', reason: 'Folder is invalid' }
  }

  getReports(): Promise<ReportDefinition[]> {
    return Promise.resolve(loadRepo(this.storageKey))
  }

  addOrUpdateReport(report: ReportDefinition): Promise<ReportDefinition> {
    const repo: ReportDefinition[] = loadRepo(this.storageKey)
    const existingInd: number = repo.findIndex((r) => r.name == report.name)
    if (existingInd >= 0) {
      // replace only this report (splice without count removed all following reports)
      repo.splice(existingInd, 1)
    }
    repo.push(report)
    if (!saveJson(this.storageKey, repo)) {
      return Promise.reject(new Error('Report could not be saved (local storage not available)'))
    }
    return Promise.resolve(report)
  }

  deleteReport(report: ReportDefinition): Promise<void> {
    const repo: ReportDefinition[] = loadRepo(this.storageKey)
    const existingInd: number = repo.findIndex((r) => r.name == report.name)
    if (existingInd >= 0) {
      repo.splice(existingInd, 1)
    }
    if (!saveJson(this.storageKey, repo)) {
      return Promise.reject(new Error('Report could not be deleted (local storage not available)'))
    }
    return Promise.resolve()
  }
}
