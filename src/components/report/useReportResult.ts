import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { IReportService, ReportResult } from './IReportService'
import { ReportDefinition } from './ReportDefinition'

export interface ReportResultState {
  /** the last result; while loading still the previous one */
  result: ReportResult | null
  /** the report `result` belongs to */
  resultReport: ReportDefinition
  loading: boolean
  /** message of the last request, undefined if it succeeded */
  error: string | undefined
  /** loads again (also the records of a DataSourceReportService) */
  reload: () => void
}

/** Runs a report whenever its data changes; its name, folder or chart type do not matter. */
export function useReportResult(
  service: IReportService | null | undefined,
  report: ReportDefinition,
  sortedBy: string[],
  limit: number,
  skip: number,
  reloadKey?: unknown,
): ReportResultState {
  const [state, setState] = useState<{
    service?: IReportService
    result: ReportResult | null
    report: ReportDefinition
    error?: string
  }>({ result: null, report })
  const [loading, setLoading] = useState<boolean>(!!service)
  const [counter, setCounter] = useState(0)
  const requestId = useRef(0)
  const lastReloadKey = useRef(reloadKey)
  const queryKey: string = JSON.stringify([
    report.filter,
    report.groupBy,
    report.stackBy,
    report.reportValues,
    sortedBy,
    limit,
    skip,
  ])

  useEffect(() => {
    if (lastReloadKey.current !== reloadKey) {
      lastReloadKey.current = reloadKey
      service?.reload?.()
    }
    const id: number = ++requestId.current
    if (!service) {
      setLoading(false)
      return
    }
    setLoading(true)
    // the promise chain also catches synchronous errors
    Promise.resolve()
      .then(() => service.generateReport(report, sortedBy, limit, skip))
      .then((result) => {
        if (id != requestId.current) return
        setState({ service, result: result ?? { page: [], totalCount: 0 }, report })
        setLoading(false)
      })
      .catch((e) => {
        if (id != requestId.current) return
        setState((s) => ({ ...s, service, error: e instanceof Error ? e.message : String(e) }))
        setLoading(false)
      })
    return () => {
      requestId.current++
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service, queryKey, reloadKey, counter])

  const reload = useCallback(() => {
    service?.reload?.()
    setCounter((c) => c + 1)
  }, [service])

  // the result of another service is not shown
  const result: ReportResult | null = state.service === service ? state.result : null
  return useMemo(
    () => ({
      result,
      resultReport: result ? state.report : report,
      loading,
      error: loading && result ? undefined : state.error,
      reload,
    }),
    [result, state, report, loading, reload],
  )
}
