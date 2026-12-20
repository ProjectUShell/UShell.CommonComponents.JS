import React from 'react'
import { cx } from './controlStyles'

/** Small loading indicator in the current text color. */
const Spinner: React.FC<{
  size?: 'small' | 'medium' | 'large'
  className?: string
  label?: string
}> = ({ size = 'medium', className, label = 'Loading' }) => {
  const sizeClass: string = size == 'small' ? 'h-4 w-4' : size == 'large' ? 'h-8 w-8' : 'h-5 w-5'
  return (
    <svg
      className={cx('shrink-0 animate-spin', sizeClass, className)}
      viewBox='0 0 24 24'
      fill='none'
      role='status'
      aria-label={label}
    >
      <circle
        cx='12'
        cy='12'
        r='9'
        stroke='currentColor'
        strokeOpacity='0.25'
        strokeWidth='3'
      ></circle>
      <path
        d='M21 12a9 9 0 0 0-9-9'
        stroke='currentColor'
        strokeWidth='3'
        strokeLinecap='round'
      ></path>
    </svg>
  )
}

export default Spinner
