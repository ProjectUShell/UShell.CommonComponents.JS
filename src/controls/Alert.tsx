import React from 'react'
import { cx } from './controlStyles'
import {
  CloseIcon,
  StatusIcon,
  StatusLevel,
  statusPanelClassName,
  statusTextClassName,
} from './statusIcons'

export interface AlertProps {
  /** default 'info' */
  level?: StatusLevel
  title?: React.ReactNode
  /** the message */
  children?: React.ReactNode
  /** e.g. a Button or a link, shown at the end */
  action?: React.ReactNode
  /** shows a close button */
  onDismiss?: () => void
  /** default true */
  showIcon?: boolean
  className?: string
}

/**
 * Message inside a page or form that stays until the cause is gone: validation summary, missing
 * permission, a record that is locked or out of date.
 *
 * @example
 * <Alert level='warning' title='Record is locked'>Edited by M. Weber since 10:42.</Alert>
 */
const Alert: React.FC<AlertProps> = ({
  level = 'info',
  title,
  children,
  action,
  onDismiss,
  showIcon = true,
  className,
}) => (
  <div
    role={level == 'danger' || level == 'warning' ? 'alert' : 'status'}
    className={cx(
      'flex items-start gap-3 rounded-control border px-3 py-2.5 text-sm text-fg',
      statusPanelClassName[level],
      className,
    )}
  >
    {showIcon && (
      <span className={cx('mt-px shrink-0', statusTextClassName[level])}>
        <StatusIcon level={level}></StatusIcon>
      </span>
    )}
    <div className='flex min-w-0 grow flex-col gap-0.5 break-words'>
      {title && <div className='font-semibold'>{title}</div>}
      {children && <div className={title ? 'text-fg-muted' : ''}>{children}</div>}
    </div>
    {action && <div className='flex shrink-0 items-center self-center'>{action}</div>}
    {onDismiss && (
      <button
        type='button'
        aria-label='Dismiss'
        className='-mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg focus-visible:ushell-focus'
        onClick={onDismiss}
      >
        <CloseIcon className='h-3.5 w-3.5'></CloseIcon>
      </button>
    )}
  </div>
)

export default Alert
