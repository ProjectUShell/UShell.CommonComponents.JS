import React, { useState } from 'react'
import {
  Button,
  EmptyState,
  Icon,
  IconButton,
  iconGroups,
  MenuButton,
  registerIcons,
  SearchInput,
  Tabs,
  TextInput,
} from '../../../index'
import { iconAliases } from '../../../icons/iconAliases'

/** names of other libraries that lead to an icon, for the search */
const aliasesOf: { [name: string]: string } = {}
Object.keys(iconAliases).forEach((a) => {
  const name: string = iconAliases[a]
  aliasesOf[name] = `${aliasesOf[name] ?? ''} ${a}`
})

export const IconGallery = () => {
  const [search, setSearch] = useState('')
  const [copied, setCopied] = useState('')
  const term: string = search
    .trim()
    .toLowerCase()
    .replace(/^(fa|pi)-/, '')
  const groups = Object.entries(iconGroups)
    .map(([title, icons]) => ({
      title,
      names: Object.keys(icons).filter((n) => `${n} ${aliasesOf[n] ?? ''}`.includes(term)),
    }))
    .filter((g) => g.names.length > 0)
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center gap-3'>
        <div className='w-72'>
          <SearchInput
            aria-label='Search icons'
            placeholder='Search, e.g. edit, money, fa-gear'
            value={search}
            onChange={setSearch}
          />
        </div>
        <span role='status' className='text-sm text-fg-muted'>
          {copied ? `Copied: ${copied}` : 'Click an icon to copy its name.'}
        </span>
      </div>
      {groups.length == 0 && <EmptyState kind='search' size='small' title='No icon found' />}
      {groups.map((g) => (
        <section key={g.title} aria-label={g.title}>
          <h4 className='m-0 mb-1 text-sm font-semibold text-fg'>{g.title}</h4>
          <div className='grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-1'>
            {g.names.map((name) => (
              <button
                key={name}
                type='button'
                title={aliasesOf[name] ? `also:${aliasesOf[name]}` : undefined}
                onClick={() => {
                  navigator.clipboard?.writeText(name).catch(() => undefined)
                  setCopied(name)
                }}
                className='flex min-w-0 flex-col items-center gap-1.5 rounded-control px-1 py-2 text-fg hover:bg-hover focus-visible:ushell-focus'
              >
                <Icon name={name} size='large' />
                <span className='max-w-full truncate text-xs text-fg-muted'>{name}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

// #region IconSizes
export const IconSizes = () => (
  <div className='flex items-end gap-4'>
    <Icon name='calendar' size='small' />
    <Icon name='calendar' size='medium' />
    <Icon name='calendar' size='large' />
    <Icon name='calendar' size={32} />
    <Icon name='calendar' size={48} />
  </div>
)
// #endregion

// #region IconColors
export const IconColors = () => (
  <div className='flex items-center gap-4'>
    <Icon name='info' />
    <Icon name='info' className='text-fg-muted' />
    <Icon name='info' className='text-primary' />
    <Icon name='triangle-alert' className='text-warning' label='Overdue' />
    <Icon name='circle-x' className='text-danger' label='Failed' />
  </div>
)
// #endregion

// #region IconVariants
export const IconVariants = () => (
  <div className='flex items-center gap-4'>
    <Icon name='star' size='large' />
    <Icon name='star' size='large' filled />
    <Icon name='star' size='large' strokeWidth={1} />
    <Icon name='star' size='large' strokeWidth={3} />
  </div>
)
// #endregion

// #region IconInControls
export const IconInControls = () => (
  <div className='flex w-full flex-col gap-4'>
    <div className='flex flex-wrap items-center gap-2'>
      <Button variant='primary' icon={<Icon name='save' />}>
        Save
      </Button>
      <IconButton icon={<Icon name='trash-2' />} label='Delete' variant='danger' />
      <MenuButton
        label='Export'
        icon={<Icon name='download' />}
        items={[
          { label: 'Excel', icon: <Icon name='file-spreadsheet' />, onClick: () => undefined },
          { label: 'PDF', icon: <Icon name='file-text' />, onClick: () => undefined },
        ]}
      />
      <TextInput aria-label='E-mail' prefix={<Icon name='mail' />} placeholder='E-mail' />
    </div>
    <Tabs
      aria-label='Customer'
      items={[
        { id: 'data', label: 'Data', icon: <Icon name='user' />, content: 'Data' },
        { id: 'contracts', label: 'Contracts', icon: <Icon name='files' />, content: 'Contracts' },
      ]}
    />
  </div>
)
// #endregion

// #region IconOtherNames
export const IconOtherNames = () => (
  <div className='flex flex-wrap gap-x-6 gap-y-2 text-sm'>
    {['fa-user', 'fa-solid fa-gear', 'pi pi-pencil', 'ChartLine', 'moneystack'].map((name) => (
      <span key={name} className='flex items-center gap-2'>
        <Icon name={name} /> <code>{name}</code>
      </span>
    ))}
  </div>
)
// #endregion

// #region IconFallback
export const IconFallback = () => (
  <span className='flex items-center gap-2 text-sm'>
    <Icon name='no-such-icon' fallback={<Icon name='circle-question-mark' />} />
    There is no icon with this name.
  </span>
)
// #endregion

// #region IconRegister
// a component, e.g. import { Tractor } from 'lucide-react', or a finished svg element
registerIcons({
  'acme-logo': (props) => (
    <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' {...props}>
      <path d='M3 20 12 4l9 16M7.5 13h9' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  ),
  'acme-dot': (
    <svg viewBox='0 0 24 24' fill='currentColor'>
      <rect x='4' y='4' width='16' height='16' rx='5' />
    </svg>
  ),
})

export const IconRegister = () => (
  <div className='flex items-center gap-4'>
    <Icon name='acme-logo' size='large' />
    <Icon name='acme-dot' size='large' className='text-primary' />
    <Button icon={<Icon name='acme-logo' />}>Acme</Button>
  </div>
)
// #endregion
