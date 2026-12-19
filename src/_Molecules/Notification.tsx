import React, { useEffect, useState, useSyncExternalStore } from 'react'
import { addGlobalElement2, removeGlobalElement } from '../GlobalElementsContainer'
import CheckIcon from '../_Icons/CheckIcon'
import ExclamationTriangleIcon from '../_Icons/ExclamationTriangleIcon'
import InformationCircleIcon from '../_Icons/InformationCircleIcon'
import { newGuid } from '../utils/Guid'

export type NotificationLevel = 'Success' | 'Warn' | 'Error' | 'Info'

const notificationDurationMs = 3000

const Notification: React.FC<{
  content: string
  level: NotificationLevel
  /** true when rendered inside the notification stack (positioned by the stack, not fixed) */
  stacked?: boolean
}> = ({ content, level, stacked = false }) => {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 1)
    return () => clearTimeout(timer)
  }, [])

  const style: React.CSSProperties = stacked
    ? {
        borderRadius: '0.2rem',
        opacity: ready ? 1 : 0,
        transform: ready ? 'none' : 'translateY(1.5rem)',
      }
    : { zIndex: 60, top: ready ? '5%' : '10%', right: '5%', borderRadius: '0.2rem' }

  return (
    <div
      role={level == 'Error' ? 'alert' : 'status'}
      aria-live={level == 'Error' ? 'assertive' : 'polite'}
      style={style}
      className={`${stacked ? '' : 'fixed'} p-6 border-l-4 flex flex-col gap-2 transition-all ${
        level == 'Success'
          ? 'bg-green-400 dark:bg-green-700 border-green-700 dark:border-green-900'
          : level == 'Error'
            ? 'bg-red-400 dark:bg-red-700 border-red-700 dark:border-red-900'
            : level == 'Warn'
              ? 'bg-yellow-400 dark:bg-yellow-700 border-yellow-700 dark:border-yellow-900'
              : 'bg-blue-400 dark:bg-blue-700 border-blue-700 dark:border-blue-900'
      }`}
    >
      <div className='text-opacity-65 text-gray-600 dark:text-gray-200 px-4'>
        {level == 'Success' && <CheckIcon></CheckIcon>}
        {level == 'Error' && <ExclamationTriangleIcon></ExclamationTriangleIcon>}
        {level == 'Warn' && <ExclamationTriangleIcon></ExclamationTriangleIcon>}
        {level == 'Info' && <InformationCircleIcon></InformationCircleIcon>}
      </div>
      <div className='px-4'>{content}</div>
    </div>
  )
}

// ---- notification stack: all visible notifications are rendered one below the other ----

type StackEntry = { id: string; element: React.JSX.Element }

const stackGlobalElementId = 'UShell_NotificationStack'
let stackEntries: StackEntry[] = []
const stackListeners = new Set<() => void>()

function setStackEntries(entries: StackEntry[]) {
  stackEntries = entries
  stackListeners.forEach((l) => l())
}

function subscribeStack(listener: () => void): () => void {
  stackListeners.add(listener)
  return () => {
    stackListeners.delete(listener)
  }
}

function getStackEntries(): StackEntry[] {
  return stackEntries
}

const NotificationStack: React.FC = () => {
  const entries = useSyncExternalStore(subscribeStack, getStackEntries, getStackEntries)
  return (
    <div
      className='UShell_NotificationStack fixed flex flex-col items-end gap-2'
      style={{ zIndex: 60, top: '5%', right: '5%', maxHeight: '90vh', overflow: 'hidden' }}
    >
      {entries.map((e) => (
        <div key={e.id}>{e.element}</div>
      ))}
    </div>
  )
}

function pushNotification(element: React.JSX.Element) {
  const id = newGuid()
  setStackEntries([...stackEntries, { id, element }])
  addGlobalElement2(stackGlobalElementId, <NotificationStack></NotificationStack>)
  setTimeout(() => {
    setStackEntries(stackEntries.filter((e) => e.id !== id))
    if (stackEntries.length == 0) {
      removeGlobalElement(stackGlobalElementId)
    }
  }, notificationDurationMs)
}

export function showNotification(content: string, level: NotificationLevel = 'Info') {
  pushNotification(<Notification content={content} level={level} stacked={true}></Notification>)
}

export function showNotification1(content: React.JSX.Element) {
  pushNotification(content)
}

export default Notification
