/* Separate from the list of the modules: modules inside other modules are found without a circular import. */
import { StandardModule } from './moduleDescription'

let registered: StandardModule[] = []

export function registerModules(modules: StandardModule[]): StandardModule[] {
  registered = modules
  return registered
}

/** the module of a `widgetClass`, also by its older names; upper and lower case do not matter */
export function findModule(widgetClass: string | null | undefined): StandardModule | undefined {
  const name: string = (widgetClass ?? '').trim().toLowerCase()
  if (!name) return undefined
  return registered.find((m) =>
    [m.widgetClass, ...(m.aliases ?? [])].some((n) => n.toLowerCase() == name),
  )
}
