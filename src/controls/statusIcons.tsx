import React from 'react'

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

/** icon of a status (20px, stroke = current color) */
export const StatusIcon: React.FC<{ level: StatusLevel; className?: string }> = ({
  level,
  className = 'h-5 w-5',
}) => (
  <svg
    viewBox='0 0 20 20'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.6'
    strokeLinecap='round'
    strokeLinejoin='round'
    className={className}
    aria-hidden='true'
  >
    {level == 'success' && (
      <>
        <circle cx='10' cy='10' r='7.5'></circle>
        <path d='M6.8 10.2l2.2 2.2 4.2-4.6'></path>
      </>
    )}
    {level == 'info' && (
      <>
        <circle cx='10' cy='10' r='7.5'></circle>
        <path d='M10 9v4.5'></path>
        <path d='M10 6.4v.1'></path>
      </>
    )}
    {level == 'warning' && (
      <>
        <path d='M10 3.2l7.2 12.6H2.8L10 3.2z'></path>
        <path d='M10 8.2v3.6'></path>
        <path d='M10 14v.1'></path>
      </>
    )}
    {level == 'danger' && (
      <>
        <circle cx='10' cy='10' r='7.5'></circle>
        <path d='M7.4 7.4l5.2 5.2M12.6 7.4l-5.2 5.2'></path>
      </>
    )}
  </svg>
)

/** small close (x) icon */
export const CloseIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg
    viewBox='0 0 16 16'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.75'
    className={className}
    aria-hidden='true'
  >
    <path d='M4 4l8 8M12 4l-8 8' strokeLinecap='round'></path>
  </svg>
)
