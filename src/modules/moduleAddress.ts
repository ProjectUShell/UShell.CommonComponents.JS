/* Addresses in module descriptions: relative ones start at the folder of the module.json. */
import { IWidget } from 'ushell-modulebase'
import { safeUrl } from '../controls/markdownModel'

/** folder of the module description with a slash at the end; undefined when the host does not know it */
export function moduleBaseUrl(widget: IWidget): string | undefined {
  let url: string | null | undefined
  try {
    url = widget.widgetHost.tryGetModuleBaseUrl?.(widget.state.usecaseKey)
  } catch {
    // other hosts do not have it
  }
  return url ? url.replace(/\/*$/, '/') : undefined
}

/** the absolute address, null when it is not allowed (only http and https) */
export function moduleUrl(widget: IWidget, url: string): string | null {
  return safeUrl(url, moduleBaseUrl(widget), ['http:', 'https:'])
}

/** {name} and {record.City} from the values, encoded; `missing`: the names without value */
export function fillAddress(pattern: string, values: any): { url: string; missing: string[] } {
  const missing: string[] = []
  const url: string = pattern.replace(/\{([^{}]+)\}/g, (_, path: string) => {
    const value: any = path.split('.').reduce((v: any, name) => v?.[name.trim()], values)
    if (value === undefined || value === null || value === '' || typeof value == 'object') {
      missing.push(path)
      return ''
    }
    return encodeURIComponent(String(value))
  })
  return { url, missing }
}
