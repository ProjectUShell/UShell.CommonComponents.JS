import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadJson, safeRemoveItem, saveJson } from '../_Utilities/SafeStorage'
import confirmDialog from '../controls/confirmDialog'
import type { StepState } from '../controls/Stepper'
import { fieldErrorsOf } from '../binding/useDataSourceForm'

/** result of a check: a text for the whole step, texts by value name, or nothing when all is fine */
export type WizardErrors =
  string | { [name: string]: string | null | undefined } | null | undefined | void

export interface WizardSummaryItem {
  label: React.ReactNode
  value: React.ReactNode
}

export interface WizardStep<T = any> {
  id: string
  title: string
  /** shown below the title of the step */
  description?: React.ReactNode
  /** icon name for the stepper (instead of the number) */
  icon?: string
  /** names of the values this step edits: errors lead here, skipping resets them, the summary lists them */
  fields?: string[]
  /** the step only exists when this is true, e.g. a work permit for some nationalities */
  when?: (values: T) => boolean
  /** the step can be skipped */
  optional?: boolean
  /** checks the values of the step; runs often, so without requests */
  validate?: (values: T) => WizardErrors
  /** checks that need a request; runs when the step is left with "Next" */
  check?: (values: T) => Promise<WizardErrors>
  /** the content of the step */
  render?: (wizard: WizardController<T>) => React.ReactNode
  /** the step lists all values of the other steps */
  summary?: boolean
  /** how this step appears in the summary (default: its `fields`) */
  summaryItems?: (values: T) => WizardSummaryItem[]
  /** label of the button that leaves the step */
  nextLabel?: string
}

/** everything needed to continue later; plain JSON */
export interface WizardProgress<T = any> {
  values: Partial<T>
  stepId: string
  visited: string[]
  skipped: string[]
}

/** internal: position in the wizard */
export interface WizardPosition {
  stepId: string
  visited: string[]
  /** the user tried to leave these steps: their errors are shown */
  attempted: string[]
  skipped: string[]
}

export interface UseWizardOptions<T = any> {
  steps: WizardStep<T>[]
  /** values at the start */
  initialValues?: Partial<T>
  /** keeps the values outside (with `onChange`) */
  values?: T
  onChange?: (changes: Partial<T>, values: T) => void
  /**
   * the last step is done. Throw an error (or return a rejected promise) when it failed: `errors` by
   * field name lead to the step of the field. Return false to stay without a message.
   */
  onFinish?: (values: T) => unknown | Promise<unknown>
  /** the user gives up (after a question when something was entered) */
  onCancel?: () => void
  /** 'visited' (default): the stepper leads to steps already seen; 'free': to every step */
  navigation?: 'visited' | 'free'
  /** continues here, e.g. from the unit of work of a widget */
  initialProgress?: WizardProgress<T> | null
  /** after every change: store it to continue later; null when finished or started over */
  onProgressChange?: (progress: WizardProgress<T> | null) => void
  /**
   * keeps the progress in this browser under this name until the wizard is finished or cancelled.
   * Unencrypted: not for personal or bank data on shared computers.
   */
  storageKey?: string
}

/** internal: hooks for components that keep the values themselves (DataSourceWizard) */
export interface WizardBinding<T = any> {
  position: [WizardPosition, React.Dispatch<React.SetStateAction<WizardPosition>>]
  /** the progress read at the start */
  restored: WizardProgress<T> | null
  dirty: boolean
  /** false: the values are not loaded yet, nothing is stored */
  ready: boolean
  /** the values worth storing */
  progressValues: () => Partial<T>
  initialValues: Partial<T>
  onReset: () => void
}

export interface WizardStepInfo<T = any> {
  step: WizardStep<T>
  state: StepState
  /** the stepper may lead there */
  reachable: boolean
}

export interface WizardController<T = any> {
  values: T
  setValue: (name: keyof T & string, value: unknown) => void
  setValues: (changes: Partial<T>) => void
  /** value, onChange and onBlur for a control: `<TextInput {...wizard.bind('name')} />` */
  bind: (name: keyof T & string) => {
    value: any
    onChange: (value: any) => void
    onBlur: () => void
  }
  /** the error of a value as it should be shown (after it was visited or "Next" was tried) */
  errorOf: (name: string) => string | undefined
  touch: (name: string) => void
  /** the steps that currently apply */
  steps: WizardStepInfo<T>[]
  current: WizardStep<T>
  index: number
  isFirst: boolean
  isLast: boolean
  /** all errors of the current step, also not shown ones */
  stepErrors: { [name: string]: string }
  /** the error text for the whole step */
  stepMessage: string | null
  /** leaves the current step after its checks, on the last one finishes; false when it stays */
  next: () => Promise<boolean>
  back: () => void
  skip: () => void
  /** jumps to a step (forward only after the checks of the current one) */
  goTo: (id: string) => Promise<boolean>
  finish: () => Promise<boolean>
  cancel: () => Promise<void>
  /** back to the start */
  reset: () => void
  /** shows all errors and goes to the first step with one; false when there is none */
  showErrors: () => boolean
  /** a check or `onFinish` runs */
  busy: boolean
  finished: boolean
  /** error of `onFinish` that belongs to no field */
  finishError: string | null
  /** something was entered */
  dirty: boolean
  /** the wizard continues a stored progress */
  resumed: boolean
  dismissResumed: () => void
  /** changes when a step was entered ('step') or could not be left ('error'): move the focus */
  focusRequest: { target: 'step' | 'error'; id: number } | null
}

interface NormalizedErrors {
  fields: { [name: string]: string }
  message: string | null
}
const noErrors: NormalizedErrors = { fields: {}, message: null }

const lower = (s: string) => s.toLocaleLowerCase()
const add = (list: string[], id: string) => (list.includes(id) ? list : [...list, id])
const without = (list: string[], id: string) => list.filter((x) => x != id)

function normalize(errors: WizardErrors): NormalizedErrors {
  if (!errors) return noErrors
  if (typeof errors == 'string') return { fields: {}, message: errors }
  const fields: { [name: string]: string } = {}
  Object.keys(errors).forEach((k) => {
    if (errors[k]) fields[k] = errors[k] as string
  })
  return { fields, message: null }
}
const hasErrors = (e: NormalizedErrors): boolean => !!e.message || Object.keys(e.fields).length > 0

const text = (v: unknown): string => {
  try {
    // an unreadable number (NaN) is a change, JSON would turn it into null
    return JSON.stringify(v, (_, x) => (Number.isNaN(x) ? 'NaN' : x === '' ? null : x)) ?? ''
  } catch {
    return ''
  }
}

export function startPosition(
  steps: WizardStep[],
  progress?: WizardProgress | null,
): WizardPosition {
  const known = (ids: unknown): string[] =>
    Array.isArray(ids) ? ids.filter((id) => steps.some((s) => s.id == id)) : []
  // the steps may have changed since the progress was stored
  const stepId: string = known([progress?.stepId])[0] ?? steps[0]?.id ?? ''
  const visited: string[] = add(known(progress?.visited), stepId)
  // steps before the stored position were left with "Next"
  return { stepId, visited, attempted: without(visited, stepId), skipped: known(progress?.skipped) }
}

export function storedProgress<T>(options: {
  initialProgress?: WizardProgress<T> | null
  storageKey?: string
}): WizardProgress<T> | null {
  const p: WizardProgress<T> | null =
    options.initialProgress ??
    (options.storageKey
      ? loadJson<WizardProgress<T> | null>(storageName(options.storageKey), null)
      : null)
  return p && typeof p == 'object' && p.values && typeof p.values == 'object' ? p : null
}
const storageName = (key: string): string => 'UShell.Wizard.' + key

/**
 * Logic of a wizard: position, conditional and optional steps, checks per step, progress to continue
 * later. Use `Wizard` for the complete user interface; use this hook for an own one.
 *
 * @example
 * const wizard = useWizard({ steps, initialValues: { name: '' }, onFinish: save })
 * <Wizard wizard={wizard} />
 */
export function useWizard<T = any>(
  options: UseWizardOptions<T>,
  binding?: WizardBinding<T>,
): WizardController<T> {
  const {
    steps,
    onFinish,
    onCancel,
    navigation = 'visited',
    storageKey,
    onProgressChange,
  } = options

  // ---------------------------------------------------------------- state
  const [ownRestored] = useState(() => (binding ? null : storedProgress<T>(options)))
  const restored = binding ? binding.restored : ownRestored
  const [initial] = useState<any>(() => ({ ...(options.initialValues ?? options.values ?? {}) }))
  const [ownValues, setOwnValues] = useState<any>(() => ({
    ...initial,
    ...(restored?.values ?? {}),
  }))
  const ownPosition = useState<WizardPosition>(() => startPosition(steps, ownRestored))
  const [position, setPosition] = binding ? binding.position : ownPosition

  const values: T = options.values ?? ownValues
  const valuesRef = useRef(values)
  valuesRef.current = values

  const [touched, setTouched] = useState<{ [name: string]: boolean }>({})
  /** errors of `check` and of the server, per step */
  const [remote, setRemote] = useState<{ [stepId: string]: NormalizedErrors }>({})
  /** steps whose `check` passed with the current values */
  const checked = useRef<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const mounted = useRef(true)
  const [finished, setFinished] = useState(false)
  const [finishError, setFinishError] = useState<string | null>(null)
  const [resumed, setResumed] = useState(!!restored)
  const [focusRequest, setFocusRequest] = useState<WizardController<T>['focusRequest']>(null)
  const [finishRequest, setFinishRequest] = useState(0)
  /** the progress reported last */
  const lastProgress = useRef<string | null>(null)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // ---------------------------------------------------------------- steps
  const active: WizardStep<T>[] = steps.filter((s) => !s.when || s.when(values))
  let index: number = active.findIndex((s) => s.id == position.stepId)
  if (index < 0) {
    // the current step does not apply any more: the one before it
    const before: WizardStep<T>[] = steps.slice(
      0,
      steps.findIndex((s) => s.id == position.stepId),
    )
    index = Math.max(0, active.filter((s) => before.includes(s)).length - 1)
  }
  const current: WizardStep<T> = active[index] ?? steps[0]
  const isSkipped = (s: WizardStep<T>) => s.id != current?.id && position.skipped.includes(s.id)

  const localErrors = (s: WizardStep<T>): NormalizedErrors =>
    isSkipped(s) ? noErrors : normalize(s.validate?.(values))
  const allErrors = (s: WizardStep<T>): NormalizedErrors => {
    if (isSkipped(s)) return noErrors
    const local = localErrors(s)
    const other = remote[s.id] ?? noErrors
    return {
      fields: { ...other.fields, ...local.fields },
      message: local.message ?? other.message,
    }
  }

  const infos: WizardStepInfo<T>[] = active.map((step, i) => {
    const attempted: boolean = position.attempted.includes(step.id)
    const state: StepState = isSkipped(step)
      ? 'skipped'
      : !attempted
        ? 'open'
        : hasErrors(allErrors(step))
          ? 'error'
          : 'done'
    const reachable: boolean =
      navigation == 'free' ||
      i <= index ||
      active.slice(0, i + 1).every((s) => position.visited.includes(s.id) || isSkipped(s))
    return { step, state, reachable }
  })

  const currentErrors: NormalizedErrors = current ? allErrors(current) : noErrors
  const showCurrent: boolean = !!current && position.attempted.includes(current.id)

  const errorOf = (name: string): string | undefined => {
    const find = (e: { [k: string]: string }) =>
      e[name] ?? e[Object.keys(e).find((k) => lower(k) == lower(name)) ?? '']
    if (!showCurrent && !touched[name]) return find((remote[current?.id] ?? noErrors).fields)
    return find(currentErrors.fields)
  }

  // ---------------------------------------------------------------- values
  const setValues = (changes: Partial<T>) => {
    const next: any = { ...(valuesRef.current as any), ...changes }
    valuesRef.current = next
    if (options.values === undefined) setOwnValues((v: any) => ({ ...v, ...changes }))
    options.onChange?.(changes, next)
    checked.current.delete(current.id)
    setFinishError(null)
    const names: string[] = Object.keys(changes).map(lower)
    setRemote((r) => {
      const result: { [stepId: string]: NormalizedErrors } = {}
      Object.keys(r).forEach((id) => {
        const fields: { [name: string]: string } = {}
        Object.keys(r[id].fields).forEach((k) => {
          if (!names.includes(lower(k))) fields[k] = r[id].fields[k]
        })
        result[id] = { fields, message: id == current.id ? null : r[id].message }
      })
      return result
    })
  }
  const setValue = (name: string, value: unknown) => setValues({ [name]: value } as any)
  const touch = useCallback(
    (name: string) => setTouched((t) => (t[name] ? t : { ...t, [name]: true })),
    [],
  )

  // ---------------------------------------------------------------- moving
  const requestFocus = (target: 'step' | 'error') =>
    setFocusRequest((f) => ({ target, id: (f?.id ?? 0) + 1 }))
  const enter = (id: string, target: 'step' | 'error' = 'step') => {
    setPosition((p) => ({
      ...p,
      stepId: id,
      visited: add(p.visited, id),
      skipped: without(p.skipped, id),
    }))
    requestFocus(target)
  }
  const attempt = (ids: string[]) =>
    setPosition((p) => ({ ...p, attempted: ids.reduce(add, p.attempted) }))

  async function whileBusy(action: () => Promise<boolean>): Promise<boolean> {
    if (busyRef.current) return false
    busyRef.current = true
    setBusy(true)
    try {
      return await action()
    } finally {
      busyRef.current = false
      if (mounted.current) setBusy(false)
    }
  }

  /** the checks of a step; true when it may be left */
  async function passes(step: WizardStep<T>): Promise<boolean> {
    if (isSkipped(step)) return true
    if (hasErrors(localErrors(step))) return false
    if (!step.check || checked.current.has(step.id)) return true
    const used = valuesRef.current
    let result: NormalizedErrors
    try {
      result = normalize(await step.check(used))
    } catch (e: any) {
      result = { fields: {}, message: String(e?.message ?? e ?? 'The check failed.') }
    }
    if (!mounted.current) return false
    setRemote((r) => ({ ...r, [step.id]: result }))
    if (hasErrors(result)) return false
    // changed while the check was running: it runs again before finishing
    if (valuesRef.current === used) checked.current.add(step.id)
    return true
  }

  const leaveTo = (id: string): Promise<boolean> =>
    whileBusy(async () => {
      attempt([current.id])
      if (!(await passes(current))) {
        requestFocus('error')
        return false
      }
      enter(id)
      return true
    })

  const goTo = async (id: string): Promise<boolean> => {
    const target: number = active.findIndex((s) => s.id == id)
    if (target < 0 || finished || busyRef.current || !infos[target].reachable) return false
    if (target == index) return true
    if (target < index || navigation == 'free') {
      // a step left with a jump shows its errors in the stepper
      if (target > index) attempt([current.id])
      enter(id)
      return true
    }
    return leaveTo(id)
  }

  const clearProgress = () => {
    if (storageKey) safeRemoveItem(storageName(storageKey))
    onProgressChange?.(null)
    lastProgress.current = null
  }

  const finish = (): Promise<boolean> =>
    whileBusy(async () => {
      if (finished) return false
      setFinishError(null)
      attempt(active.map((s) => s.id))
      for (const step of active) {
        if (!(await passes(step))) {
          enter(step.id, 'error')
          return false
        }
      }
      try {
        const result: unknown = await onFinish?.(valuesRef.current)
        if (!mounted.current) {
          if (result !== false) clearProgress()
          return result !== false
        }
        if (result === false) return false
      } catch (e) {
        if (!mounted.current) return false
        showServerErrors(e)
        return false
      }
      clearProgress()
      setResumed(false)
      setFinished(true)
      return true
    })

  function showServerErrors(error: unknown): void {
    const names: string[] = active.flatMap((s) => s.fields ?? [])
    const { fieldErrors, message } = fieldErrorsOf(
      error,
      names.map((name) => ({ name }) as any),
    )
    const byStep: { [stepId: string]: NormalizedErrors } = {}
    Object.keys(fieldErrors).forEach((name) => {
      const step = active.find((s) => s.fields?.includes(name))!
      byStep[step.id] = {
        fields: { ...byStep[step.id]?.fields, [name]: fieldErrors[name] },
        message: null,
      }
    })
    setRemote((r) => ({ ...r, ...byStep }))
    const first = active.find((s) => byStep[s.id])
    setFinishError(message ?? (first ? null : 'It could not be finished.'))
    if (first) enter(first.id, 'error')
  }

  const showErrors = (): boolean => {
    const first = active.find((s) => hasErrors(allErrors(s)))
    attempt(active.map((s) => s.id))
    if (!first) return false
    enter(first.id, 'error')
    return true
  }

  const next = (): Promise<boolean> =>
    index >= active.length - 1 ? finish() : leaveTo(active[index + 1].id)

  const back = () => {
    if (index > 0 && !busyRef.current && !finished) enter(active[index - 1].id)
  }

  const skip = () => {
    if (!current.optional || busyRef.current || finished) return
    const start: any = binding ? binding.initialValues : initial
    const changes: any = {}
    current.fields?.forEach((f) => {
      const key = Object.keys({ ...start, ...(valuesRef.current as any) }).find(
        (k) => lower(k) == lower(f),
      )
      if (key) changes[key] = start[key]
    })
    if (Object.keys(changes).length > 0) setValues(changes)
    setRemote((r) => ({ ...r, [current.id]: noErrors }))
    setTouched({})
    const id: string = current.id
    const following = active[index + 1]
    if (following) enter(following.id)
    setPosition((p) => ({
      ...p,
      skipped: add(p.skipped, id),
      attempted: without(p.attempted, id),
    }))
    // the skipped step must be known before finishing
    if (!following) setFinishRequest((n) => n + 1)
  }
  useEffect(() => {
    if (finishRequest > 0) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishRequest])

  // ---------------------------------------------------------------- start over, cancel
  const reset = () => {
    clearProgress()
    checked.current.clear()
    setTouched({})
    setRemote({})
    setFinishError(null)
    setFinished(false)
    setResumed(false)
    setPosition(startPosition(steps))
    if (binding) binding.onReset()
    else {
      valuesRef.current = initial
      setOwnValues({ ...initial })
      if (options.values !== undefined) options.onChange?.({ ...initial }, { ...initial })
    }
    requestFocus('step')
  }

  const changed: boolean = useMemo(
    () => !binding && text(values) != text(initial),
    [!binding, values, initial],
  )
  const dirty: boolean = binding ? binding.dirty : changed

  const cancel = async () => {
    if (dirty && !finished) {
      const ok: boolean = await confirmDialog({
        title: 'Discard the entries?',
        message: 'Everything entered so far will be lost.',
        confirmLabel: 'Discard',
        cancelLabel: 'Continue',
        danger: true,
      })
      if (!ok) return
    }
    reset()
    onCancel?.()
  }

  // ---------------------------------------------------------------- progress
  const progress: WizardProgress<T> = {
    values: binding ? binding.progressValues() : values,
    stepId: current?.id ?? '',
    visited: position.visited,
    skipped: position.skipped,
  }
  const progressText: string = storageKey || onProgressChange ? text(progress) : ''
  const ready: boolean = binding ? binding.ready : true
  useEffect(() => {
    if (!ready || finished || !progressText) return
    const first: boolean = lastProgress.current === null
    if (lastProgress.current === progressText) return
    lastProgress.current = progressText
    // nothing happened yet
    if (first && !dirty && position.visited.length < 2) return
    onProgressChange?.(progress)
    if (storageKey) {
      if (dirty || position.visited.length > 1) saveJson(storageName(storageKey), progress)
      else safeRemoveItem(storageName(storageKey))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressText, ready, finished])

  return {
    values,
    setValue,
    setValues,
    bind: (name) => ({
      value: (values as any)?.[name],
      onChange: (v) => setValue(name, v),
      onBlur: () => touch(name),
    }),
    errorOf,
    touch,
    steps: infos,
    current,
    index,
    isFirst: index == 0,
    isLast: index >= active.length - 1,
    stepErrors: currentErrors.fields,
    stepMessage: showCurrent ? currentErrors.message : null,
    next,
    back,
    skip,
    goTo,
    finish,
    cancel,
    reset,
    showErrors,
    busy,
    finished,
    finishError,
    dirty,
    resumed,
    dismissResumed: () => setResumed(false),
    focusRequest,
  }
}

export default useWizard
