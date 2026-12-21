import React from 'react'
import Icon from '../icons/Icon'
import type { IconName } from '../icons/iconSet'

/** Status of feedback components (Alert, Toast, ProgressBar). */
export type StatusLevel = 'info' | 'success' | 'warning' | 'danger'

/** text color of the status icon */
export const statusTextClassName: { [l in StatusLevel]: string } = {
  info: 'text-info',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

/** subtle background and border of status panels */
export const statusPanelClassName: { [l in StatusLevel]: string } = {
  info: 'bg-info-subtle border-info/35',
  success: 'bg-success-subtle border-success/35',
  warning: 'bg-warning-subtle border-warning/40',
  danger: 'bg-danger-subtle border-danger/35',
}

const statusIconNames: { [l in StatusLevel]: IconName } = {
  info: 'info',
  success: 'circle-check',
  warning: 'triangle-alert',
  danger: 'circle-x',
}

/** icon of a status (20px, stroke = current color) */
export const StatusIcon: React.FC<{ level: StatusLevel; className?: string }> = ({
  level,
  className = 'h-5 w-5',
}) => <Icon name={statusIconNames[level]} className={className} />

/** small close (x) icon */
export const CloseIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <Icon name='x' className={className} />
)
