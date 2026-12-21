/**
 * The value columns of a report result, per report value. With `stackBy` the service returns one column per
 * stack, named "sum(Amount)(Paid)"; without report values it returns a count.
 */
export function getReportSeries(
  data: { [key: string]: any }[],
  groupBy: string[],
  stackBy: string[],
  reportValues: string[],
): { reportValue: string; keys: string[] }[] {
  // all rows: a stack may be missing in the first one
  const columns: string[] = [...new Set((data ?? []).flatMap((d) => Object.keys(d)))].filter(
    (k) => !groupBy.includes(k) && !stackBy.includes(k),
  )
  if (reportValues.length == 0) return columns.map((k) => ({ reportValue: k, keys: [k] }))
  return reportValues
    .map((rv) => ({
      reportValue: rv,
      keys: columns.filter((k) => k == rv || k.startsWith(rv + '(')),
    }))
    .filter((g) => g.keys.length > 0)
}

export function getTimeSpanString(durationInMs: number) {
  const h = Math.floor(durationInMs / (60 * 60 * 1000))
  const remainingM = durationInMs - h * 60 * 60 * 1000
  const m = Math.floor(remainingM / (60 * 1000))
  const remainingS = durationInMs - h * 60 * 60 * 1000 - m * 60 * 1000
  const s = Math.floor(remainingS / 1000)
  const remainingMs = durationInMs - h * 60 * 60 * 1000 - m * 60 * 1000 - s * 1000
  const ms = Math.floor(remainingMs)
  if (h > 0) {
    return `${h}h ${m}m ${s}s ${ms}ms`
  }
  if (m > 0) {
    return `${m}m ${s}s ${ms}ms`
  }
  if (s > 0) {
    return `${s}s ${ms}ms`
  }
  return `${ms}ms`
}
