/*
 * Standard modules: whole use cases that a module description uses by name (`widgetClass: 'table'`),
 * with a description of their parameters and events.
 */
export { standardModules, findStandardModule } from './standardModules'
export { checkParameters, parameterValue, resolveParameters } from './moduleDescription'
export type {
  StandardModule,
  ModuleParameter,
  ModuleParameterType,
  ModuleEvent,
  ModuleOutput,
  ModuleProblem,
} from './moduleDescription'
export { default as TableModule } from './TableModule'
export { default as FormModule } from './FormModule'
export { default as GuifadStandardModule } from './GuifadStandardModule'
export { default as ListDetailModule } from './ListDetailModule'
export { default as KanbanModule } from './KanbanModule'
export { default as CalendarModule } from './CalendarModule'
export { default as TimelineModule } from './TimelineModule'
export { default as ChartModule } from './ChartModule'
export { default as FigureModule } from './FigureModule'
export { default as DashboardModule } from './DashboardModule'
export { default as ReportsModule } from './ReportsModule'
export { default as WizardModule } from './WizardModule'
export { default as ImportModule } from './ImportModule'
export { default as DocumentsModule } from './DocumentsModule'
export { default as FilesModule } from './FilesModule'
export { default as StartPageModule } from './StartPageModule'
export { default as TextModule } from './TextModule'
export { default as WebPageModule } from './WebPageModule'
export {
  default as PortfolioChooserModule,
  PortfolioChooser,
  portfolioName,
  portfolioAddress,
  currentPortfolioName,
  defaultPortfolioIndexUrl,
  loadPortfolioIndex,
} from './PortfolioChooserModule'
export type { PortfolioChooserProps, PortfolioIndexEntry } from './PortfolioChooserModule'
export { announceRecordsChanged, useRecordsChanged } from './moduleRuntime'
