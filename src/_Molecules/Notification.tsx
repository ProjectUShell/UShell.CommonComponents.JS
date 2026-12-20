import React from 'react'
import { showToast, ToastView } from '../controls/Toast'
import { StatusLevel } from '../controls/statusIcons'

/** @deprecated use `showToast({ message, level: 'info' | 'success' | 'warning' | 'danger' })` */
export type NotificationLevel = 'Success' | 'Warn' | 'Error' | 'Info'

export function toStatusLevel(level: NotificationLevel | undefined): StatusLevel {
  switch (level) {
    case 'Success':
      return 'success'
    case 'Warn':
      return 'warning'
    case 'Error':
      return 'danger'
    default:
      return 'info'
  }
}

/** @deprecated use `ToastView` (or `showToast`). Shell with the former props. */
const Notification: React.FC<{
  content: string
  level: NotificationLevel
  /** no longer used: toasts are always stacked */
  stacked?: boolean
}> = ({ content, level }) => <ToastView message={content} level={toStatusLevel(level)}></ToastView>

/** @deprecated use `showToast({ message, level })` - same stack, same look */
export function showNotification(content: string, level: NotificationLevel = 'Info') {
  showToast({ message: content, level: toStatusLevel(level) })
}

/** @deprecated use `showToast({ content })` - shows own content in the toast stack */
export function showNotification1(content: React.JSX.Element) {
  showToast({ message: null, content, duration: 3000 })
}

export default Notification
