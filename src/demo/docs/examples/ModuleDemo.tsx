import React, { useMemo, useRef, useState } from 'react'
import { UsecaseState } from 'ushell-modulebase'
import { Button, findStandardModule, Tabs } from '../../..'
import { useDemoDatabase } from './BindingExamples'
import { useAbsences } from './CalendarExamples'
import { useGuifadDatabase, useSalesDatabase } from './GuifadExamples'

/** the parts of a module description an example needs */
export interface ModuleDemoDescription {
  /** the first one is the fixed tab */
  usecases: {
    usecaseKey: string
    title: string
    widgetClass: string
    unitOfWorkDefaults: any
  }[]
  commands?: any[]
  /** example data; default: customers with orders */
  database?: 'segments' | 'absences' | 'sales'
}

const pick = (source: any, path: string): any =>
  path.split('.').reduce((value, name) => value?.[name], source)

const put = (target: any, path: string, value: any): void => {
  const [name, ...rest] = path.split('.')
  if (rest.length == 0) target[name] = value
  else put((target[name] = { ...target[name] }), rest.join('.'), value)
}

/** the values a command passes on (the shell does the same, with more sources) */
function resolve(description: any, commandArgs: any, unitOfWork: any): any {
  const { mapDynamic = [], ...result } = description ?? {}
  mapDynamic.forEach((m: { use: string; for: string }) => {
    const [channel, path] = m.use.split('://')
    put(result, m.for, pick(channel == 'unitOfWork' ? unitOfWork : commandArgs, path))
  })
  return result
}

const titleOf = (state: UsecaseState): string =>
  state.title.replace(/\{([^}]+)\}/g, (_, path) => pick(state.unitOfWork, path) ?? '').trim()

/** a very small shell for the examples: tabs, commands and the events of the modules */
const ModuleDemo: React.FC<ModuleDemoDescription & { height?: number }> = ({
  usecases,
  commands = [],
  database,
  height = 380,
}) => {
  const crm: any = useGuifadDatabase()
  const segments: any = useDemoDatabase()
  const absences: any = useAbsences()
  const sales: any = useSalesDatabase()
  const manager: any = { segments, absences, sales, crm }[database ?? 'crm']
  const [, render] = useState(0)
  const [message, setMessage] = useState('')
  const [active, setActive] = useState('0')
  const nextId = useRef(1)
  const start = (usecaseKey: string, values: any, fixed: boolean, id: string): UsecaseState => {
    const usecase = usecases.find((u) => u.usecaseKey == usecaseKey)!
    return {
      usecaseInstanceUid: id,
      usecaseKey,
      title: usecase.title,
      parentWorkspaceKey: 'demo',
      fixed,
      // a copy: the modules write their state into it
      unitOfWork: JSON.parse(JSON.stringify({ ...usecase.unitOfWorkDefaults, ...values })),
    }
  }
  const states = useRef<UsecaseState[]>([])
  if (states.current.length == 0) states.current = [start(usecases[0].usecaseKey, {}, true, '0')]

  const close = (id: string) => {
    states.current = states.current.filter((s) => s.usecaseInstanceUid != id)
    setActive('0')
  }
  const run = (command: any, args: any, unitOfWork: any) => {
    if (command.commandType != 'start-usecase') return
    const values: any = resolve(command.initUnitOfWork, args, unitOfWork)
    const existing = states.current.find(
      (s) =>
        s.usecaseKey == command.targetUsecaseKey &&
        values.recordKey != null &&
        s.unitOfWork.recordKey == values.recordKey,
    )
    if (existing) return setActive(existing.usecaseInstanceUid)
    const id: string = String(nextId.current++)
    states.current = [...states.current, start(command.targetUsecaseKey, values, false, id)]
    setActive(id)
  }

  const hostOf = (state: UsecaseState): any => ({
    tryGetDataSource: (name: string) => manager.tryGetDataSource(name),
    getSchemaRoot: () => manager.getSchemaRoot(),
    populateChangedState: () => undefined,
    closeUsecase: () => close(state.usecaseInstanceUid),
    fireEvent: (name: string, args: any) => {
      const command = commands.find((c) => c.uniqueCommandKey == name)
      if (command) return run(command, args, state.unitOfWork)
      const { record, ...shown } = args
      setMessage(`${name}: ${JSON.stringify(shown)}`)
    },
  })

  const contentOf = (state: UsecaseState) => {
    const Module = findStandardModule(
      usecases.find((u) => u.usecaseKey == state.usecaseKey)!.widgetClass,
    )!.component
    const own = commands.filter((c) => c.menuOwnerUsecaseKey == state.usecaseKey)
    return (
      <div className='flex h-full min-h-0 flex-col'>
        {own.length > 0 && (
          <div className='flex gap-2 border-b border-border p-2'>
            {own.map((c) => (
              <Button
                key={c.uniqueCommandKey}
                size='small'
                onClick={() => run(c, null, state.unitOfWork)}
              >
                {c.label}
              </Button>
            ))}
          </div>
        )}
        <Module key={state.usecaseInstanceUid} widget={{ state, widgetHost: hostOf(state) }} />
      </div>
    )
  }

  const hasTabs: boolean = commands.length > 0
  const current = useMemo(
    () => states.current.find((s) => s.usecaseInstanceUid == active) ?? states.current[0],
    [active, states.current],
  )
  return (
    <div className='flex flex-col gap-2'>
      <div
        className='flex flex-col overflow-hidden rounded-panel border border-border'
        style={{ height }}
      >
        {hasTabs ? (
          <Tabs
            aria-label='Use cases'
            fill
            className='flex h-full min-h-0 flex-col'
            panelClassName='min-h-0 flex-1'
            value={current.usecaseInstanceUid}
            onChange={(id) => {
              setActive(id)
              render((n) => n + 1)
            }}
            onClose={close}
            items={states.current.map((s) => ({
              id: s.usecaseInstanceUid,
              label: titleOf(s),
              closable: !s.fixed,
              content: () => contentOf(s),
            }))}
          />
        ) : (
          contentOf(current)
        )}
      </div>
      {message && (
        <p className='m-0 break-all font-mono text-xs text-fg-muted' role='status'>
          {message}
        </p>
      )}
    </div>
  )
}

export default ModuleDemo
