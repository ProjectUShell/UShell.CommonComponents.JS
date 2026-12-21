import { ReportDefinition } from './ReportDefinition'

export interface IReportRepository {
  getReports(): Promise<ReportDefinition[]>
  addOrUpdateReport(report: ReportDefinition): Promise<ReportDefinition>
  deleteReport(report: ReportDefinition): Promise<void>
  canSaveReport(report: ReportDefinition): { success: boolean; reason: string }
  /** OPTIONAL: false hides "Delete" (default: every report can be deleted) */
  canDeleteReport?(report: ReportDefinition): boolean
}
