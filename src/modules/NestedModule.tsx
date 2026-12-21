/* A standard module inside another one, e.g. the form next to a list. */
import React, { useReducer, useRef } from 'react'
import { IWidget, UsecaseState } from 'ushell-modulebase'
import { ModuleProblems } from './ModuleFrame'
import { findModule } from './registry'
import { updateUnitOfWork } from './moduleRuntime'

export interface NestedModuleProps {
  /** the module around it */
  widget: React.MutableRefObject<IWidget>
  /** where the state is kept: `nested.<id>` in the unit of work of the module around it */
  id: string
  widgetClass: string
  defaults: { [name: string]: unknown } | undefined
  /** set by the module around it, they win over everything else */
  values: { [name: string]: unknown }
  /** the module changed its unit of work */
  onUnitOfWork?: (unitOfWork: any) => void
  /** true: the event is done, no command runs */
  onEvent?: (name: string, args: any) => boolean
  /** false: late changes of the module are dropped (another record is shown meanwhile) */
  isActive?: () => boolean
}

const same = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a ?? null) == JSON.stringify(b ?? null)

const NestedModule: React.FC<NestedModuleProps> = (props) => {
  const { widget, id, widgetClass, defaults, values } = props
  const latest = useRef(props)
  latest.current = props
  const [, render] = useReducer((n: number) => n + 1, 0)

  const stored: any = widget.current.state.unitOfWork?.nested?.[id]
  const own = useRef<any>(stored ?? {})
  const state = useRef<UsecaseState>({} as UsecaseState)
  Object.assign(state.current, widget.current.state, {
    // it cannot be closed on its own
    fixed: true,
    unitOfWork: { ...defaults, ...own.current, ...values },
  })

  const [host] = React.useState<any>(() => {
    const changed = (next: UsecaseState) => {
      const { defaults: base, values: fixed, isActive, onUnitOfWork } = latest.current
      if (isActive?.() === false) return
      const changes: any = {}
      Object.keys(next.unitOfWork ?? {}).forEach((name) => {
        if (!(name in fixed) && !same(next.unitOfWork[name], base?.[name]))
          changes[name] = next.unitOfWork[name]
      })
      own.current = changes
      updateUnitOfWork(widget.current, {
        nested: { ...widget.current.state.unitOfWork?.nested, [id]: changes },
      })
      onUnitOfWork?.(next.unitOfWork)
      render()
    }
    // everything else goes to the host of the module around it
    return new Proxy(
      {},
      {
        get: (_, name) => {
          if (name == 'populateChangedState') return changed
          if (name == 'closeUsecase') return undefined
          const real: any = widget.current.widgetHost
          if (name == 'fireEvent')
            return (key: string, args: any) => {
              if (!latest.current.onEvent?.(key, args)) real.fireEvent(key, args)
            }
          const value: any = real[name]
          return typeof value == 'function' ? value.bind(real) : value
        },
      },
    )
  })

  const module = findModule(widgetClass)
  if (!module)
    return (
      <ModuleProblems
        problems={[
          { parameter: 'widgetClass', message: `'${widgetClass}' is not a standard module.` },
        ]}
        usecaseKey={widget.current.state.usecaseKey}
      />
    )
  const Module = module.component
  return <Module widget={{ state: state.current, widgetHost: host }} />
}

export default NestedModule
