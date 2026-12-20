import React from 'react'

/* small stroke icons for the examples (the library icon set follows in G9) */
const make =
  (d: string): React.FC<{ className?: string }> =>
  ({ className }) => (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className ?? 'h-4 w-4'}
      aria-hidden='true'
    >
      <path d={d}></path>
    </svg>
  )

export const PlusIcon = make('M12 5v14M5 12h14')
export const TrashIcon = make('M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14')
export const DownloadIcon = make('M12 3v12M7 10l5 5 5-5M5 21h14')
export const SaveIcon = make('M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7')
export const SearchIcon = make('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5')
export const FilterIcon = make('M3 5h18l-7 8v6l-4 2v-8z')
export const SettingsIcon = make(
  'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .5-1.5-1.5.5-2-3-1-1 2h-2l-1-2-3 1 .5 2L7 8.5 5 8 4 11l2 1v0l-2 1 1 3 2-.5 1.5 1.5-.5 2 3 1 1-2h2l1 2 3-1-.5-2 1.5-1.5 2 .5 1-3z',
)
export const MailIcon = make('M3 5h18v14H3zM3 6l9 7 9-7')
export const EditIcon = make('M4 20h4L19 9l-4-4L4 16zM14 6l4 4')
export const CopyIcon = make('M9 9h11v11H9zM5 15H4V4h11v1')
