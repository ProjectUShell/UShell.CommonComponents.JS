import { CHART_COLOR_COUNT, chartColor } from '../../charts/chartModel'

/** @deprecated use `chartColor` or the tokens `--us-chart-1..8`; the color follows the theme, `dark` is ignored */
export function getReportColor(i: number, dark?: boolean): string {
  return chartColor(undefined, i % CHART_COLOR_COUNT)
}
