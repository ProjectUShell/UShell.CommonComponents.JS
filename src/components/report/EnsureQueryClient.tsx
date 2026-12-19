import React, { useContext, useState } from 'react'
import { QueryClient, QueryClientContext, QueryClientProvider } from '@tanstack/react-query'

/**
 * Provides a QueryClient when the application did not provide one.
 * The own client is created once per mounted component (not on every render: a new client would
 * drop the cache and refetch all queries).
 */
export const EnsureQueryClient: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const contextClient = useContext(QueryClientContext)
  const [ownClient] = useState<QueryClient>(() => new QueryClient())
  if (contextClient) return <>{children}</>
  return <QueryClientProvider client={ownClient}>{children}</QueryClientProvider>
}

/** Renders the error of a failed report query (instead of "Loading" forever). */
export const ReportError: React.FC<{ error: unknown; what?: string }> = ({ error, what }) => {
  const message: string =
    error instanceof Error ? error.message : typeof error === 'string' ? error : String(error ?? '')
  return (
    <div role='alert' className='p-2 text-red-600 dark:text-red-400 whitespace-normal'>
      {what || 'The report could not be loaded'}
      {message ? `: ${message}` : ''}
    </div>
  )
}
