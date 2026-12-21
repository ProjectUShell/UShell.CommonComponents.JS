import React, { createContext, useContext } from 'react'
import { IDataSource, IWidget } from 'ushell-modulebase'
import { parseReportField, parseReportValue } from '../components/report/reportEvaluation'
import Alert from '../controls/Alert'
import { cx } from '../controls/controlStyles'
import {
  checkParameters,
  ModuleParameter,
  ModuleProblem,
  parameterValue,
} from './moduleDescription'

/** what is wrong with the description of the use case, readable for the one who wrote it */
export const ModuleProblems: React.FC<{ problems: ModuleProblem[]; usecaseKey?: string }> = ({
  problems,
  usecaseKey,
}) => (
  <div className='p-4'>
    <Alert level='danger' title='This use case is not set up completely'>
      <ul className='m-0 list-disc pl-4'>
        {problems.map((p) => (
          <li key={p.parameter}>{p.message}</li>
        ))}
      </ul>
      {usecaseKey && (
        <p className='mb-0 mt-2'>
          Check <code>unitOfWorkDefaults</code> of the use case <code>{usecaseKey}</code>.
        </p>
      )}
    </Alert>
  </div>
)

/** the fields a parameter names */
function fieldNamesOf(d: ModuleParameter, value: unknown): string[] {
  const texts: string[] = (Array.isArray(value) ? value : [value]).filter(
    (v) => typeof v == 'string',
  )
  if (d.type == 'field') return texts
  if (d.type == 'groups') return texts.map((t) => parseReportField(t).field)
  if (d.type == 'aggregates')
    return texts.map((t) => parseReportValue(t)?.field).filter((f): f is string => !!f)
  return []
}

/** problems of the parameters and of the data source; empty when the module can start */
export function moduleProblems(
  widget: IWidget,
  descriptions: ModuleParameter[],
  dataSource: IDataSource | null | undefined,
  entityName: string | undefined,
): ModuleProblem[] {
  const problems: ModuleProblem[] = checkParameters(descriptions, widget.state.unitOfWork)
  if (entityName && problems.every((p) => p.parameter != 'entityName') && !dataSource?.entitySchema)
    problems.push({
      parameter: 'entityName',
      message: `There is no data source for the entity '${entityName}'. Declare it in 'datastores' of the module description; it may also be missing because you are not signed in.`,
    })
  const fields: string[] | undefined = dataSource?.entitySchema?.fields.map((f) =>
    f.name.toLowerCase(),
  )
  descriptions.forEach((d) => {
    if (d.fieldOf || !fields) return
    fieldNamesOf(d, parameterValue(d, widget.state.unitOfWork))
      .filter((name) => !fields.includes(name.toLowerCase()))
      .forEach((name) =>
        problems.push({
          parameter: `${d.name}.${name}`,
          message: `'${d.name}': the entity '${entityName}' has no field '${name}'.`,
        }),
      )
  })
  return problems
}

/** true inside a card of a dashboard: the card has the frame and the heading */
export const ModuleInCardContext = createContext(false)

/** full area of the use case, scrolls */
export const ModuleArea: React.FC<{ title?: string; children: React.ReactNode }> = ({
  title,
  children,
}) => {
  const inCard: boolean = useContext(ModuleInCardContext)
  return (
    <div
      className={cx(
        'flex h-full min-h-0 w-full min-w-0 flex-1 flex-col gap-3 overflow-auto text-sm text-fg',
        !inCard && 'bg-surface p-3',
      )}
    >
      {title && !inCard && <h2 className='m-0 text-lg font-semibold'>{title}</h2>}
      {children}
    </div>
  )
}
