import { calendarModule } from './CalendarModule'
import { chartModule } from './ChartModule'
import { dashboardModule } from './DashboardModule'
import { figureModule } from './FigureModule'
import { formModule } from './FormModule'
import { guifadModule } from './GuifadStandardModule'
import { kanbanModule } from './KanbanModule'
import { listDetailModule } from './ListDetailModule'
import { StandardModule } from './moduleDescription'
import { findModule, registerModules } from './registry'
import { reportsModule } from './ReportsModule'
import { tableModule } from './TableModule'
import { timelineModule } from './TimelineModule'

/** all modules that a use case can name in `widgetClass` without own code */
export const standardModules: StandardModule[] = registerModules([
  tableModule,
  formModule,
  listDetailModule,
  guifadModule,
  kanbanModule,
  calendarModule,
  timelineModule,
  chartModule,
  figureModule,
  dashboardModule,
  reportsModule,
])

/** the module of a `widgetClass`, also by its older names; upper and lower case do not matter */
export function findStandardModule(
  widgetClass: string | null | undefined,
): StandardModule | undefined {
  return findModule(widgetClass)
}
