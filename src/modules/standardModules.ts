import { formModule } from './FormModule'
import { guifadModule } from './GuifadStandardModule'
import { StandardModule } from './moduleDescription'
import { tableModule } from './TableModule'

/** all modules that a use case can name in `widgetClass` without own code */
export const standardModules: StandardModule[] = [tableModule, formModule, guifadModule]

/** the module of a `widgetClass`, also by its older names; upper and lower case do not matter */
export function findStandardModule(
  widgetClass: string | null | undefined,
): StandardModule | undefined {
  const name: string = (widgetClass ?? '').trim().toLowerCase()
  if (!name) return undefined
  return standardModules.find((m) =>
    [m.widgetClass, ...(m.aliases ?? [])].some((n) => n.toLowerCase() == name),
  )
}
