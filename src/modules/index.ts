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
export { announceRecordsChanged, useRecordsChanged } from './moduleRuntime'
