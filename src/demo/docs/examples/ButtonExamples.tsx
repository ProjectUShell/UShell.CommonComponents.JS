import React, { useState } from 'react'
import { Button, IconButton, MenuButton, SplitButton } from '../../../index'
import {
  CopyIcon,
  DownloadIcon,
  EditIcon,
  FilterIcon,
  PlusIcon,
  SaveIcon,
  TrashIcon,
} from './icons'

// #region Variants
export const ButtonVariants = () => (
  <>
    <Button variant='primary'>Save</Button>
    <Button>Cancel</Button>
    <Button variant='subtle'>Details</Button>
    <Button variant='danger'>Delete</Button>
  </>
)
// #endregion

// #region Icons
export const ButtonIcons = () => (
  <>
    <Button variant='primary' icon={<PlusIcon />}>
      New employee
    </Button>
    <Button icon={<DownloadIcon />}>Export</Button>
    <Button variant='subtle' icon={<FilterIcon />} iconPosition='end'>
      Filter
    </Button>
  </>
)
// #endregion

// #region Sizes
export const ButtonSizes = () => (
  <>
    <Button size='small'>Small</Button>
    <Button size='medium'>Medium</Button>
    <Button size='large'>Large</Button>
  </>
)
// #endregion

// #region Loading
export const ButtonLoading = () => {
  const [saving, setSaving] = useState(false)
  return (
    <Button
      variant='primary'
      icon={<SaveIcon />}
      loading={saving}
      onClick={() => {
        setSaving(true)
        setTimeout(() => setSaving(false), 1500)
      }}
    >
      {saving ? 'Saving…' : 'Save'}
    </Button>
  )
}
// #endregion

// #region IconButtons
export const IconButtons = () => {
  const [filterOn, setFilterOn] = useState(false)
  return (
    <>
      <IconButton icon={<EditIcon />} label='Edit' />
      <IconButton icon={<CopyIcon />} label='Duplicate' />
      <IconButton icon={<TrashIcon />} label='Delete' variant='danger' />
      <IconButton
        icon={<FilterIcon />}
        label='Show filter'
        pressed={filterOn}
        onClick={() => setFilterOn((f) => !f)}
      />
      <IconButton icon={<PlusIcon />} label='Add' variant='primary' />
    </>
  )
}
// #endregion

// #region Menu
export const MenuButtons = () => (
  <>
    <MenuButton
      label='Export'
      icon={<DownloadIcon />}
      items={[
        { label: 'CSV', onClick: () => console.log('csv') },
        { label: 'Excel', onClick: () => console.log('xlsx'), hint: 'Ctrl+E' },
        { label: 'PDF', disabled: true },
        {
          label: 'Delete export history',
          danger: true,
          separatorBefore: true,
          icon: <TrashIcon />,
        },
      ]}
    />
    <MenuButton label='Columns' variant='subtle'>
      {(close) => (
        <div className='flex w-56 flex-col gap-2 p-1 text-sm'>
          <span className='text-fg-muted'>Any content, e.g. a small form.</span>
          <Button size='small' variant='primary' onClick={close}>
            Apply
          </Button>
        </div>
      )}
    </MenuButton>
  </>
)
// #endregion

// #region Split
export const SplitButtons = () => (
  <>
    <SplitButton
      variant='primary'
      label='Save'
      icon={<SaveIcon />}
      onClick={() => console.log('save')}
      items={[
        { label: 'Save and close', onClick: () => console.log('save and close') },
        { label: 'Save as copy', onClick: () => console.log('copy') },
      ]}
    />
    <SplitButton
      label='Approve'
      onClick={() => console.log('approve')}
      items={[
        { label: 'Approve with comment' },
        { label: 'Reject', danger: true, separatorBefore: true },
      ]}
    />
  </>
)
// #endregion
