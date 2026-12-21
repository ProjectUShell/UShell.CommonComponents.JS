import React from 'react'

/** the icons of the GuiFAD pattern (⚫ anchor, 🗀 1:N, 🗎 1:1, ☰ stack, 🝗 structure, 🔎 list, ▥ details) */

const svg = (children: React.ReactNode, filled: boolean = false) => (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4 shrink-0'
    fill={filled ? 'currentColor' : 'none'}
    stroke='currentColor'
    strokeWidth='1.4'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    {children}
  </svg>
)

/** ⚫ the current (anchor) entity */
export const AnchorIcon = () => svg(<circle cx='8' cy='8' r='4' />, true)
/** 🗀 a 1:N relation (sub entity list) */
export const SubListIcon = () => svg(<path d='M1.75 4.25h4l1.5 1.5h7v7.5H1.75z' />)
/** 🗎 a 1:1 / 1:0..1 relation (single sub entity) */
export const SubEntityIcon = () =>
  svg(
    <>
      <path d='M3.5 1.75h6l3 3v9.5h-9z' />
      <path d='M9.5 1.75v3h3M5.75 8h4.5M5.75 10.75h4.5' />
    </>,
  )
/** ☰ navigation stack */
export const StackIcon = () => svg(<path d='M2.5 4h11M2.5 8h11M2.5 12h11' />)
/** 🝗 structure */
export const StructureIcon = () =>
  svg(
    <>
      <rect x='1.75' y='1.75' width='5' height='3.5' rx='0.75' />
      <rect x='9.25' y='6.25' width='5' height='3.5' rx='0.75' />
      <rect x='9.25' y='10.75' width='5' height='3.5' rx='0.75' />
      <path d='M4.25 5.25v7.25h5M4.25 8h5' />
    </>,
  )
/** 🔎 navigation search list */
export const SearchListIcon = () =>
  svg(
    <>
      <circle cx='6.75' cy='6.75' r='4.25' />
      <path d='M10 10l4.25 4.25' />
    </>,
  )
/** ▥ entity details */
export const DetailsIcon = () =>
  svg(
    <>
      <rect x='1.75' y='2.25' width='12.5' height='11.5' rx='1' />
      <path d='M4.5 5.5h3M4.5 8h7M4.5 10.5h7' />
    </>,
  )
/** ← back */
export const BackIcon = () => svg(<path d='M13.5 8h-11M6.5 4l-4 4 4 4' />)
/** ⮌ entities referring to a lookup entity (looks different from the sub entity folders) */
export const ReferrerIcon = () =>
  svg(
    <>
      <path d='M1.75 4.25h4l1.5 1.5h7v7.5H1.75z' strokeDasharray='2 1.5' />
      <path d='M10.5 11.25H6.5M8 9.5l-1.75 1.75L8 13' />
    </>,
  )
