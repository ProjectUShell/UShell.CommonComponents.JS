import React, { createContext, useContext } from 'react'

/**
 * Settings of the generic record UI for everything below the provider (forms, lookups):
 *  - record links: a selected lookup entry is shown with an "open" link when its entity can be administrated
 *    (e.g. guifad with a host that opens use cases)
 *  - lookups with more entries than `lookupDialogThreshold` get a [...] button with a search dialog
 */
export interface RecordUiSettings {
  /** may the records of this entity be opened (administrated) here? */
  canOpenRecord?: (entityName: string) => boolean
  /** opens the record (e.g. a new use case of the shell) */
  openRecord?: (entityName: string, key: unknown) => void
  /** lookups with more entries get the [...] search dialog (default 50) */
  lookupDialogThreshold?: number
}

export const DEFAULT_LOOKUP_DIALOG_THRESHOLD = 50

const RecordUiContext = createContext<RecordUiSettings>({})

/** provides record links and lookup settings; nested providers override the given values only */
export const RecordUiProvider: React.FC<RecordUiSettings & { children: React.ReactNode }> = ({
  children,
  ...settings
}) => {
  const outer: RecordUiSettings = useContext(RecordUiContext)
  const merged: RecordUiSettings = { ...outer }
  ;(Object.keys(settings) as (keyof RecordUiSettings)[]).forEach((k) => {
    if (settings[k] !== undefined) (merged as any)[k] = settings[k]
  })
  return <RecordUiContext.Provider value={merged}>{children}</RecordUiContext.Provider>
}

export function useRecordUi(): RecordUiSettings {
  return useContext(RecordUiContext)
}
