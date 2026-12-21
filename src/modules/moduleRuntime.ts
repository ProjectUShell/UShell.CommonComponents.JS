/* Shared by the standard modules: parameters, events, view state and "records changed". */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EntitySchema } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceManagerWidget, IWidget, IWidgetHost } from 'ushell-modulebase'
import { entityLayoutOf, propertyKeyOf } from '../binding/schemaFields'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { FieldOperators } from '../data/FieldOperators'
import { ModuleParameter, resolveParameters } from './moduleDescription'

// ---------------------------------------------------------------- unit of work

/** changes fields of the unit of work and reports the new state to the host */
export function updateUnitOfWork(widget: IWidget, changes: { [name: string]: unknown }): void {
  widget.state.unitOfWork = { ...(widget.state.unitOfWork ?? {}), ...changes }
  widget.widgetHost.populateChangedState(widget.state)
}

/** the same object as long as the content is the same (the host parses the state again and again) */
export function useStableValue<T>(value: T): T {
  const text: string = JSON.stringify(value ?? null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => value, [text])
}

export interface ModuleContext<P> {
  parameters: P
  /** the same host for the whole life of the module (the shell creates one per rendering) */
  manager: IDataSourceManagerWidget
  widget: React.MutableRefObject<IWidget>
}

export function useModuleContext<P>(
  widget: IWidget,
  descriptions: ModuleParameter[],
): ModuleContext<P> {
  const latest = useRef(widget)
  latest.current = widget
  const [manager] = useState<IDataSourceManagerWidget>(() => widget.widgetHost)
  const parameters: P = useStableValue(
    resolveParameters<P>(descriptions, widget.state.unitOfWork ?? {}),
  )
  return { parameters, manager, widget: latest }
}

export const VIEW_STATE_DELAY = 400

/**
 * The working state of a module (search text, page, unsaved input): `viewState` in the unit of work, so
 * that it is still there after switching tabs. Saved with a delay and only when it really changed.
 */
export function useViewState<S extends object>(
  widget: React.MutableRefObject<IWidget>,
): { initial: Partial<S>; save: (state: S) => void } {
  const [initial] = useState<Partial<S>>(() => widget.current.state.unitOfWork?.viewState ?? {})
  const saved = useRef<string>(JSON.stringify(initial))
  const pending = useRef<{ state: S; timer: ReturnType<typeof setTimeout> } | null>(null)

  const flush = useCallback(() => {
    if (!pending.current) return
    const { state, timer } = pending.current
    clearTimeout(timer)
    pending.current = null
    saved.current = JSON.stringify(state)
    updateUnitOfWork(widget.current, { viewState: state })
  }, [widget])

  const save = useCallback(
    (state: S) => {
      if (pending.current) clearTimeout(pending.current.timer)
      pending.current = null
      if (JSON.stringify(state) == saved.current) return
      pending.current = { state, timer: setTimeout(flush, VIEW_STATE_DELAY) }
    },
    [flush],
  )
  useEffect(() => flush, [flush])
  return { initial, save }
}

// ---------------------------------------------------------------- events

/**
 * The command (or event name) the use case declares for an event of the module:
 * `events: { recordOpened: 'crm.open-customer' }` or per entity
 * `events: { recordOpened: { Customer: 'crm.open-customer', Order: 'crm.open-order' } }`.
 * A plain key only applies to the own entity of the module - the command would get the key of a wrong
 * record otherwise.
 */
export function eventTarget(
  widget: IWidget,
  eventName: string,
  entityName?: string,
  ownEntityName?: string,
): string | undefined {
  const target: unknown = widget.state.unitOfWork?.events?.[eventName]
  if (!target) return undefined
  if (typeof target == 'string')
    return entityName && ownEntityName && entityName != ownEntityName ? undefined : target
  const key: string | undefined = Object.keys(target as object).find(
    (k) => k.toLowerCase() == entityName?.toLowerCase(),
  )
  return key ? (target as any)[key] : undefined
}

/** runs the command declared for the event; false when none is declared */
export function fireModuleEvent(
  widget: IWidget,
  eventName: string,
  args: { entityName?: string; [name: string]: unknown },
  ownEntityName?: string,
): boolean {
  const target: string | undefined = eventTarget(widget, eventName, args.entityName, ownEntityName)
  if (!target) return false
  widget.widgetHost.fireEvent(target, args)
  return true
}

/** hosts can offer to close the current use case (the shell does, not for fixed ones) */
export interface ClosingWidgetHost extends IWidgetHost {
  closeUsecase?(): void
}

export function canCloseUsecase(widget: IWidget): boolean {
  return !widget.state.fixed && !!(widget.widgetHost as ClosingWidgetHost).closeUsecase
}

export function closeUsecase(widget: IWidget): void {
  if (canCloseUsecase(widget)) (widget.widgetHost as ClosingWidgetHost).closeUsecase!()
}

// ---------------------------------------------------------------- records

const RECORDS_CHANGED = 'ushell.records-changed'

/**
 * Tells all modules on the page (also those of other bundles) that records of an entity were changed.
 * Call it after saving in an own module, then the open standard modules load again.
 */
export function announceRecordsChanged(entityName: string, source?: object): void {
  window.dispatchEvent(new CustomEvent(RECORDS_CHANGED, { detail: { entityName, source } }))
}

/** `source`: own announcements with the same object are left out (the module shows them already) */
export function useRecordsChanged(
  entityName: string | undefined,
  callback: () => void,
  source?: object,
): void {
  const latest = useRef(callback)
  latest.current = callback
  useEffect(() => {
    if (!entityName) return
    const listener = (e: Event) => {
      const detail: any = (e as CustomEvent).detail
      if (source && detail?.source === source) return
      if (detail?.entityName == entityName) latest.current()
    }
    window.addEventListener(RECORDS_CHANGED, listener)
    return () => window.removeEventListener(RECORDS_CHANGED, listener)
  }, [entityName, source])
}

/** `identityLabelPattern` of the layout ('{FirstName} {LastName}'), otherwise the label of the schema */
export function recordLabelOf(schema: EntitySchema | undefined, record: any, layout?: any): string {
  if (!schema || !record) return ''
  const pattern: string | undefined = entityLayoutOf(layout, schema.name)?.identityLabelPattern
  if (pattern) {
    const text: string = pattern
      .replace(/\{([^}]+)\}/g, (_, name: string) =>
        String(record[propertyKeyOf(record, name.trim())] ?? ''),
      )
      .trim()
    if (text) return text
  }
  const label: string = String(EntitySchemaService.getLabelByEntitySchema(schema, record) ?? '')
  return label == '???' ? '' : label
}

/** the arguments of every event about a record */
export function recordArgs(dataSource: IDataSource, record: any, layout?: any) {
  const schema: EntitySchema = dataSource.entitySchema!
  return {
    entityName: schema.name,
    key: EntitySchemaService.getPrimaryKey(schema, record),
    label: recordLabelOf(schema, record, layout),
    record,
  }
}

/** { PersonId: 5 } as filter */
export function valuesToExpression(
  values: { [field: string]: unknown } | undefined | null,
): LogicalExpression | null {
  const names: string[] = Object.keys(values ?? {})
  if (names.length == 0) return null
  const expression: LogicalExpression = new LogicalExpression()
  expression.matchAll = true
  names.forEach((name) =>
    expression.predicates.push({
      fieldName: name,
      operator: FieldOperators.Equal,
      valueSerialized: JSON.stringify(values![name]),
    } as any),
  )
  return expression
}
