import React, { useEffect, useMemo, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { IDataSource, IWidget } from 'ushell-modulebase'
import GuifadModule from '../components/guifad/_Templates/GuifadModule'
import Alert from '../controls/Alert'
import { Skeleton } from '../controls/LayoutBits'
import { entityNameParameter, layoutParameter, recordEventArgs } from './commonParameters'
import { parameterValue, StandardModule } from './moduleDescription'
import { ModuleProblems, moduleProblems } from './ModuleFrame'

const queryClient = new QueryClient()

/** GuifadModule with checks and `recordKey`; the former unit of work keeps working unchanged */
const GuifadStandardModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const uow: any = widget.state.unitOfWork ?? {}
  const entityName: string | undefined = parameterValue(entityNameParameter, uow)
  const [manager] = useState(() => widget.widgetHost)
  const dataSource: IDataSource | null = useMemo(
    () => (entityName ? manager.tryGetDataSource(entityName) : null),
    [manager, entityName],
  )
  // a record that is passed by its key is loaded first
  const keyText: string = JSON.stringify(uow.recordKey ?? null)
  const loads: boolean = keyText != 'null' && !uow.record
  const [loaded, setLoaded] = useState<{ keyText: string; record?: any; error?: string } | null>(
    null,
  )
  useEffect(() => {
    if (!loads || !dataSource?.entitySchema) return
    let active = true
    dataSource
      .getRecord(JSON.parse(keyText))
      .then((record: any) => {
        if (!active) return
        setLoaded(record ? { keyText, record } : { keyText, error: 'The record was not found.' })
      })
      .catch((e) => active && setLoaded({ keyText, error: String(e?.message ?? e) }))
    return () => {
      active = false
    }
  }, [loads, keyText, dataSource])

  const problems = moduleProblems(widget, guifadModule.parameters, dataSource, entityName)
  if (problems.length > 0)
    return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />
  if (loads && loaded?.keyText != keyText)
    return (
      <div className='p-4' aria-busy='true'>
        <Skeleton variant='text' lines={6} />
      </div>
    )
  if (loads && loaded?.error)
    return (
      <div className='p-4'>
        <Alert level='danger' title='The record could not be loaded'>
          {loaded.error}
        </Alert>
      </div>
    )
  return (
    <QueryClientProvider client={queryClient}>
      <GuifadModule widget={widget} record={loads ? loaded!.record : undefined} />
    </QueryClientProvider>
  )
}

export const guifadModule: StandardModule = {
  widgetClass: 'guifad',
  title: 'Guifad',
  description:
    'The generic interface over an entity and everything that belongs to it: search list, details, sub entities with diving, breadcrumbs and stack.',
  category: 'Records',
  icon: 'list-tree',
  component: GuifadStandardModule,
  parameters: [
    entityNameParameter,
    {
      name: 'recordKey',
      title: 'Key of the record',
      type: 'recordKey',
      group: 'Data',
      perInstance: true,
      description: 'Starts with the details of this record instead of the search list.',
    },
    layoutParameter,
    {
      name: 'pageSizes',
      title: 'Page sizes to choose from',
      type: 'numbers',
      default: [10, 20, 50],
      group: 'Display',
      description: 'The sizes the user can choose in the search list.',
    },
    {
      name: 'labelPosition',
      title: 'Labels',
      type: 'choice',
      default: 'top',
      choices: [
        { value: 'top', label: 'Above the field' },
        { value: 'left', label: 'Left of the field' },
      ],
      group: 'Display',
      description: 'Where the labels of the details are.',
    },
  ],
  events: [
    {
      name: 'recordOpened',
      title: 'Record opened',
      description:
        'Double click or Enter in the search list, a record that refers to the current one, or the link of a chosen lookup value. Entities without a command open inside the guifad.',
      perEntity: true,
      args: recordEventArgs,
    },
    {
      name: 'saved',
      title: 'Saved',
      description: 'A record was saved in the details.',
      perEntity: true,
      args: recordEventArgs,
    },
  ],
  outputs: [
    {
      name: 'currentRecord',
      title: 'Current record',
      description: 'The selected or shown record; single fields with currentRecord.<Field>.',
    },
  ],
}

export default GuifadStandardModule
