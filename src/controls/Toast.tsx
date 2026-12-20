import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { addGlobalElement2, removeGlobalElement } from '../GlobalElementsContainer'
import { newGuid } from '../utils/Guid'
import { cx } from './controlStyles'
import { CloseIcon, StatusIcon, StatusLevel, statusTextClassName } from './statusIcons'

export interface ToastOptions {
  /** main text */
  message: React.ReactNode
  /** optional bold first line */
  title?: React.ReactNode
  /** default 'info' */
  level?: StatusLevel
  /** ms until it disappears (paused while hovered); 0 = stays until closed. Default: 4000, danger 8000 */
  duration?: number
  /** one action, e.g. "Undo" */
  action?: { label: string; onClick: () => void }
  /** own content instead of the standard layout (legacy showNotification1) */
  content?: React.ReactNode
}

type ToastEntry = ToastOptions & { id: string }

// ---- store: all visible toasts, rendered by one stack in the global elements container ----

const stackElementId = 'UShell_NotificationStack'
const maxVisible = 5
let entries: ToastEntry[] = []
const listeners = new Set<() => void>()

function setEntries(newEntries: ToastEntry[]) {
  entries = newEntries
  listeners.forEach((l) => l())
  if (entries.length == 0) removeGlobalElement(stackElementId)
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getEntries(): ToastEntry[] {
  return entries
}

/**
 * Shows a short, non-blocking message at the top right ("Saved", "Export started").
 * Returns the id for dismissToast. Errors that need a decision belong in a Dialog, problems of a
 * form or page in an Alert.
 *
 * @example
 * showToast({ message: 'Employee saved', level: 'success' })
 * showToast({ message: 'Record deleted', action: { label: 'Undo', onClick: undo } })
 */
export function showToast(options: ToastOptions | string): string {
  const o: ToastOptions = typeof options == 'string' ? { message: options } : options
  const id: string = newGuid()
  const next: ToastEntry[] = [...entries, { ...o, id }]
  setEntries(next.length > maxVisible ? next.slice(next.length - maxVisible) : next)
  addGlobalElement2(stackElementId, <ToastStack></ToastStack>)
  return id
}

export function dismissToast(id: string) {
  if (!entries.some((e) => e.id == id)) return
  setEntries(entries.filter((e) => e.id != id))
}

const ToastStack: React.FC = () => {
  const current = useSyncExternalStore(subscribe, getEntries, getEntries)
  return (
    <div
      className='UShell_NotificationStack pointer-events-none fixed top-4 right-4 z-[11000] flex max-h-[calc(100vh-2rem)] w-[min(24rem,calc(100vw-2rem))] flex-col items-stretch gap-2 overflow-hidden'
      aria-live='polite'
    >
      {current.map((e) => (
        <ToastItem key={e.id} entry={e}></ToastItem>
      ))}
    </div>
  )
}

const ToastItem: React.FC<{ entry: ToastEntry }> = ({ entry }) => {
  const level: StatusLevel = entry.level ?? 'info'
  const duration: number = entry.duration ?? (level == 'danger' ? 8000 : 4000)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const remaining = useRef<number>(duration)
  const startedAt = useRef<number>(0)

  useEffect(() => {
    const t = window.setTimeout(() => setVisible(true), 10)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (duration <= 0 || paused) return
    startedAt.current = Date.now()
    const t = window.setTimeout(() => dismissToast(entry.id), remaining.current)
    return () => {
      window.clearTimeout(t)
      remaining.current -= Date.now() - startedAt.current
    }
  }, [paused, duration, entry.id])

  return (
    <div
      role={level == 'danger' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cx(
        'pointer-events-auto transition-all duration-200',
        visible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0',
      )}
    >
      {entry.content !== undefined ? (
        entry.content
      ) : (
        <ToastView
          level={level}
          title={entry.title}
          message={entry.message}
          action={entry.action}
          onClose={() => dismissToast(entry.id)}
        ></ToastView>
      )}
    </div>
  )
}

/** The look of one toast (also usable inline, e.g. in documentation). */
export const ToastView: React.FC<{
  level?: StatusLevel
  title?: React.ReactNode
  message: React.ReactNode
  action?: { label: string; onClick: () => void }
  onClose?: () => void
  className?: string
}> = ({ level = 'info', title, message, action, onClose, className }) => (
  <div
    className={cx(
      'flex items-start gap-3 rounded-panel border border-border bg-surface-raised p-3 text-sm text-fg shadow-overlay',
      className,
    )}
  >
    <span className={cx('mt-px shrink-0', statusTextClassName[level])}>
      <StatusIcon level={level}></StatusIcon>
    </span>
    <div className='flex min-w-0 grow flex-col gap-0.5 break-words'>
      {title && <div className='font-semibold'>{title}</div>}
      <div className={title ? 'text-fg-muted' : ''}>{message}</div>
      {action && (
        <button
          type='button'
          className='mt-1 self-start rounded-control text-sm font-semibold text-primary-text hover:underline focus-visible:ushell-focus'
          onClick={() => {
            action.onClick()
            onClose?.()
          }}
        >
          {action.label}
        </button>
      )}
    </div>
    {onClose && (
      <button
        type='button'
        aria-label='Close'
        className='-mt-0.5 -mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-control text-fg-subtle hover:bg-hover hover:text-fg focus-visible:ushell-focus'
        onClick={onClose}
      >
        <CloseIcon className='h-3.5 w-3.5'></CloseIcon>
      </button>
    )}
  </div>
)

export default showToast
