import { useCallback, useState } from 'react'
import { loadJson, saveJson } from '../../_Utilities/SafeStorage'

const PREFIX = 'UShell_ReportFavorites_'

function load(key: string): string[] {
  const stored = loadJson<unknown>(PREFIX + key, [])
  return Array.isArray(stored) ? stored.filter((x): x is string => typeof x == 'string') : []
}

/** names of the favorite reports of this browser; `key` separates the lists (e.g. the entity name) */
export function useReportFavorites(key: string = ''): {
  favorites: string[]
  toggleFavorite: (reportName: string) => void
} {
  const [state, setState] = useState(() => ({ key, favorites: load(key) }))
  const favorites: string[] = state.key == key ? state.favorites : load(key)
  const toggleFavorite = useCallback(
    (name: string) => {
      // read again: another tab may have changed the list
      const current: string[] = load(key)
      const next: string[] = current.includes(name)
        ? current.filter((n) => n != name)
        : [...current, name]
      saveJson(PREFIX + key, next)
      setState({ key, favorites: next })
    },
    [key],
  )
  return { favorites, toggleFavorite }
}
