import { createContext } from 'react'

/** modules with unsaved input tell the module around them */
export const ModuleDirtyContext = createContext<((dirty: boolean) => void) | null>(null)
