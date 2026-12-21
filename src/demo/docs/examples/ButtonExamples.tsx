import React, { useState } from 'react'
import {
  Icon,
  Button,
  Checkbox,
  IconButton,
  MenuButton,
  SplitButton,
  TextInput,
} from '../../../index'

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
    <Button variant='primary' icon={<Icon name='plus' />}>
      New employee
    </Button>
    <Button icon={<Icon name='download' />}>Export</Button>
    <Button variant='subtle' icon={<Icon name='funnel' />} iconPosition='end'>
      Filter
    </Button>
  </>
)
// #endregion

// #region IconPositions
export const ButtonIconPositions = () => (
  <>
    <Button icon={<Icon name='mail' />}>Send payslip</Button>
    <Button icon={<Icon name='mail' />} iconPosition='end'>
      Send payslip
    </Button>
  </>
)
// #endregion

// #region IconOnly
export const ButtonIconOnly = () => (
  <>
    <Button variant='primary' icon={<Icon name='plus' />} aria-label='New employee' />
    <Button icon={<Icon name='pencil' />} aria-label='Edit contract' />
    <Button variant='subtle' icon={<Icon name='settings' />} aria-label='Settings' />
    <Button variant='danger' icon={<Icon name='trash-2' />} aria-label='Delete invoice' />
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

// #region SizesWithIcon
export const ButtonSizesWithIcon = () => (
  <>
    <Button size='small' variant='primary' icon={<Icon name='save' />}>
      Save
    </Button>
    <Button size='medium' variant='primary' icon={<Icon name='save' />}>
      Save
    </Button>
    <Button size='large' variant='primary' icon={<Icon name='save' />}>
      Save
    </Button>
  </>
)
// #endregion

// #region Disabled
export const ButtonDisabled = () => (
  <>
    <Button variant='primary' disabled>
      Save
    </Button>
    <Button disabled>Cancel</Button>
    <Button variant='subtle' disabled>
      Details
    </Button>
    <Button variant='danger' icon={<Icon name='trash-2' />} disabled>
      Delete
    </Button>
  </>
)
// #endregion

// #region Loading
export const ButtonLoading = () => {
  const [saving, setSaving] = useState(false)
  return (
    <Button
      variant='primary'
      icon={<Icon name='save' />}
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

// #region LoadingVariants
export const ButtonLoadingVariants = () => (
  <>
    <Button variant='primary' loading>
      Saving…
    </Button>
    <Button loading>Exporting…</Button>
    <Button variant='subtle' loading>
      Refreshing…
    </Button>
    <Button variant='danger' loading>
      Deleting…
    </Button>
  </>
)
// #endregion

// #region FullWidth
export const ButtonFullWidth = () => (
  <div className='flex w-72 flex-col gap-2'>
    <Button variant='primary' fullWidth>
      Sign in
    </Button>
    <Button fullWidth icon={<Icon name='download' />}>
      Download all payslips
    </Button>
  </div>
)
// #endregion

// #region FormTypes
export const ButtonFormTypes = () => {
  const [result, setResult] = useState('')
  return (
    <form
      className='flex flex-wrap items-center gap-3'
      onSubmit={(e) => {
        e.preventDefault()
        setResult('Form submitted')
      }}
      onReset={() => setResult('Form reset')}
    >
      <TextInput aria-label='Invoice no.' defaultValue='INV-2024-0815' className='w-48' />
      <Button type='submit' variant='primary'>
        Submit
      </Button>
      <Button type='reset'>Reset</Button>
      <Button onClick={() => setResult('Plain button: nothing submitted')}>Preview</Button>
      {result && <span className='text-sm text-fg-muted'>{result}</span>}
    </form>
  )
}
// #endregion

// #region ActionRow
export const ButtonActionRow = () => (
  <div className='flex w-full max-w-xl items-center gap-2 border-t border-border pt-3'>
    <Button variant='subtle' icon={<Icon name='trash-2' />}>
      Delete draft
    </Button>
    <span className='flex-1' />
    <Button>Cancel</Button>
    <Button variant='primary' icon={<Icon name='save' />}>
      Save contract
    </Button>
  </div>
)
// #endregion

// #region IconButtons
export const IconButtons = () => {
  const [filterOn, setFilterOn] = useState(false)
  return (
    <>
      <IconButton icon={<Icon name='pencil' />} label='Edit' />
      <IconButton icon={<Icon name='copy' />} label='Duplicate' />
      <IconButton icon={<Icon name='trash-2' />} label='Delete' variant='danger' />
      <IconButton
        icon={<Icon name='funnel' />}
        label='Show filter'
        pressed={filterOn}
        onClick={() => setFilterOn((f) => !f)}
      />
      <IconButton icon={<Icon name='plus' />} label='Add' variant='primary' />
    </>
  )
}
// #endregion

// #region IconButtonVariants
export const IconButtonVariants = () => (
  <>
    <IconButton icon={<Icon name='plus' />} label='Add employee' variant='primary' />
    <IconButton icon={<Icon name='pencil' />} label='Edit employee' variant='secondary' />
    <IconButton icon={<Icon name='copy' />} label='Duplicate employee' variant='subtle' />
    <IconButton icon={<Icon name='trash-2' />} label='Delete employee' variant='danger' />
  </>
)
// #endregion

// #region IconButtonSizes
export const IconButtonSizes = () => (
  <>
    <IconButton icon={<Icon name='settings' />} label='Settings (small)' size='small' />
    <IconButton icon={<Icon name='settings' />} label='Settings (medium)' size='medium' />
    <IconButton icon={<Icon name='settings' />} label='Settings (large)' size='large' />
    <IconButton
      icon={<Icon name='settings' />}
      label='Settings (small, secondary)'
      size='small'
      variant='secondary'
    />
    <IconButton
      icon={<Icon name='settings' />}
      label='Settings (medium, secondary)'
      variant='secondary'
    />
    <IconButton
      icon={<Icon name='settings' />}
      label='Settings (large, secondary)'
      size='large'
      variant='secondary'
    />
  </>
)
// #endregion

// #region IconButtonToggle
export const IconButtonToggle = () => {
  const [notify, setNotify] = useState(true)
  const [filter, setFilter] = useState(false)
  return (
    <>
      <IconButton
        icon={<Icon name='funnel' />}
        label={filter ? 'Hide filter' : 'Show filter'}
        pressed={filter}
        onClick={() => setFilter((f) => !f)}
      />
      <IconButton
        icon={<Icon name='mail' />}
        label='Notify by e-mail'
        variant='secondary'
        pressed={notify}
        onClick={() => setNotify((n) => !n)}
      />
      <span className='text-sm text-fg-muted'>
        Filter {filter ? 'on' : 'off'}, e-mail {notify ? 'on' : 'off'}
      </span>
    </>
  )
}
// #endregion

// #region IconButtonDisabled
export const IconButtonDisabled = () => (
  <>
    <IconButton icon={<Icon name='plus' />} label='Add' variant='primary' disabled />
    <IconButton icon={<Icon name='pencil' />} label='Edit' variant='secondary' disabled />
    <IconButton icon={<Icon name='copy' />} label='Duplicate' disabled />
    <IconButton icon={<Icon name='trash-2' />} label='Delete' variant='danger' disabled />
  </>
)
// #endregion

// #region IconButtonNoTooltip
export const IconButtonNoTooltip = () => (
  <>
    <IconButton icon={<Icon name='pencil' />} label='Edit (with tooltip)' />
    <IconButton icon={<Icon name='pencil' />} label='Edit (no tooltip)' showTooltip={false} />
  </>
)
// #endregion

// #region IconButtonRow
export const IconButtonRow = () => (
  <div className='flex w-full max-w-xl flex-col divide-y divide-border rounded-control border border-border text-sm'>
    {[
      { no: 'INV-2024-0815', customer: 'Müller GmbH' },
      { no: 'INV-2024-0816', customer: 'Weber & Co. KG' },
    ].map((invoice) => (
      <div key={invoice.no} className='flex items-center gap-3 px-3 py-1'>
        <span className='w-32 font-mono text-xs'>{invoice.no}</span>
        <span className='flex-1'>{invoice.customer}</span>
        <IconButton icon={<Icon name='pencil' />} label={`Edit ${invoice.no}`} size='small' />
        <IconButton icon={<Icon name='download' />} label={`Download ${invoice.no}`} size='small' />
        <IconButton
          icon={<Icon name='trash-2' />}
          label={`Delete ${invoice.no}`}
          size='small'
          variant='danger'
        />
      </div>
    ))}
  </div>
)
// #endregion

// #region Menu
export const MenuButtons = () => (
  <>
    <MenuButton
      label='Export'
      icon={<Icon name='download' />}
      items={[
        { label: 'CSV', onClick: () => console.log('csv') },
        { label: 'Excel', onClick: () => console.log('xlsx'), hint: 'Ctrl+E' },
        { label: 'PDF', disabled: true },
        {
          label: 'Delete export history',
          danger: true,
          separatorBefore: true,
          icon: <Icon name='trash-2' />,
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

// #region MenuBasic
export const MenuBasic = () => {
  const [last, setLast] = useState('')
  return (
    <>
      <MenuButton
        label='Contract'
        items={[
          { label: 'Extend', onClick: () => setLast('Extend') },
          { label: 'Change salary', onClick: () => setLast('Change salary') },
          { label: 'Terminate', onClick: () => setLast('Terminate') },
        ]}
      />
      {last && <span className='text-sm text-fg-muted'>Chosen: {last}</span>}
    </>
  )
}
// #endregion

// #region MenuItemKinds
export const MenuItemKinds = () => (
  <MenuButton
    label='Invoice'
    items={[
      { label: 'Edit', icon: <Icon name='pencil' />, hint: 'F2' },
      { label: 'Duplicate', icon: <Icon name='copy' />, hint: 'Ctrl+D' },
      { label: 'Send by e-mail', icon: <Icon name='mail' /> },
      { label: 'Download PDF', icon: <Icon name='download' />, disabled: true },
      {
        label: 'Cancel invoice',
        icon: <Icon name='trash-2' />,
        danger: true,
        separatorBefore: true,
      },
    ]}
  />
)
// #endregion

// #region MenuVariants
export const MenuVariants = () => {
  const items = [{ label: 'CSV' }, { label: 'Excel' }, { label: 'PDF' }]
  return (
    <>
      <MenuButton label='Primary' variant='primary' items={items} />
      <MenuButton label='Secondary' items={items} />
      <MenuButton label='Subtle' variant='subtle' items={items} />
      <MenuButton label='Danger' variant='danger' items={items} />
      <MenuButton label='With icon' icon={<Icon name='download' />} items={items} />
    </>
  )
}
// #endregion

// #region MenuSizes
export const MenuSizes = () => {
  const items = [{ label: 'This month' }, { label: 'Last month' }, { label: 'This year' }]
  return (
    <>
      <MenuButton label='Small' size='small' items={items} />
      <MenuButton label='Medium' size='medium' items={items} />
      <MenuButton label='Large' size='large' items={items} />
    </>
  )
}
// #endregion

// #region MenuStates
export const MenuStates = () => (
  <>
    <MenuButton label='Disabled' disabled items={[{ label: 'Approve' }]} />
    <MenuButton
      label='Actions'
      icon={<Icon name='settings' />}
      hideChevron
      variant='subtle'
      items={[{ label: 'Recalculate' }, { label: 'Lock period' }]}
    />
  </>
)
// #endregion

// #region MenuPlacements
export const MenuPlacements = () => {
  const items = [{ label: 'Employee' }, { label: 'Contract' }, { label: 'Invoice' }]
  return (
    <>
      <MenuButton label='bottom-start' items={items} />
      <MenuButton label='bottom-end' placement='bottom-end' items={items} />
      <MenuButton label='top-start' placement='top-start' items={items} />
      <MenuButton label='right-start' placement='right-start' items={items} />
    </>
  )
}
// #endregion

// #region MenuPanel
export const MenuPanel = () => {
  const [columns, setColumns] = useState(['Name', 'Department'])
  const all = ['Name', 'Department', 'Cost center', 'Entry date', 'Salary']
  return (
    <MenuButton label={`Columns (${columns.length})`} variant='subtle'>
      {(close) => (
        <div className='flex w-56 flex-col gap-2 p-1 text-sm'>
          {all.map((c) => (
            <Checkbox
              key={c}
              label={c}
              checked={columns.includes(c)}
              onChange={(checked) =>
                setColumns(checked ? [...columns, c] : columns.filter((x) => x != c))
              }
            />
          ))}
          <Button size='small' variant='primary' onClick={close}>
            Done
          </Button>
        </div>
      )}
    </MenuButton>
  )
}
// #endregion

// #region Split
export const SplitButtons = () => (
  <>
    <SplitButton
      variant='primary'
      label='Save'
      icon={<Icon name='save' />}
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

// #region SplitActions
export const SplitActions = () => {
  const [last, setLast] = useState('')
  return (
    <>
      <SplitButton
        variant='primary'
        label='Save'
        icon={<Icon name='save' />}
        onClick={() => setLast('Save')}
        items={[
          { label: 'Save and close', hint: 'Ctrl+Enter', onClick: () => setLast('Save and close') },
          { label: 'Save and new', onClick: () => setLast('Save and new') },
          {
            label: 'Save as template',
            icon: <Icon name='copy' />,
            onClick: () => setLast('Template'),
          },
          { label: 'Save as PDF', icon: <Icon name='download' />, disabled: true },
        ]}
      />
      {last && <span className='text-sm text-fg-muted'>Action: {last}</span>}
    </>
  )
}
// #endregion

// #region SplitVariants
export const SplitVariants = () => {
  const items = [{ label: 'Send later' }, { label: 'Send as test' }]
  return (
    <>
      <SplitButton variant='primary' label='Primary' onClick={() => {}} items={items} />
      <SplitButton label='Secondary' onClick={() => {}} items={items} />
      <SplitButton variant='subtle' label='Subtle' onClick={() => {}} items={items} />
      <SplitButton variant='danger' label='Danger' onClick={() => {}} items={items} />
    </>
  )
}
// #endregion

// #region SplitSizes
export const SplitSizes = () => {
  const items = [{ label: 'Send later' }]
  return (
    <>
      <SplitButton
        size='small'
        label='Small'
        icon={<Icon name='mail' />}
        onClick={() => {}}
        items={items}
      />
      <SplitButton label='Medium' icon={<Icon name='mail' />} onClick={() => {}} items={items} />
      <SplitButton
        size='large'
        label='Large'
        icon={<Icon name='mail' />}
        onClick={() => {}}
        items={items}
      />
    </>
  )
}
// #endregion

// #region SplitStates
export const SplitStates = () => (
  <>
    <SplitButton
      variant='primary'
      label='Disabled'
      disabled
      onClick={() => {}}
      items={[{ label: 'Save and close' }]}
    />
    <SplitButton label='No items = plain button' onClick={() => {}} items={[]} />
    <SplitButton
      label='Book'
      menuLabel='More booking options'
      onClick={() => {}}
      items={[{ label: 'Book and print' }, { label: 'Book with date…' }]}
    />
  </>
)
// #endregion

// #region ButtonLinks
export const ButtonLinks = () => (
  <>
    <Button href='#/button' variant='primary'>
      Open page
    </Button>
    <Button href='https://github.com/ProjectUShell' target='_blank'>
      External (new tab)
    </Button>
    <Button
      href='data:text/csv;charset=utf-8,Name;Amount%0AAnna;25'
      download='export.csv'
      icon={<Icon name='download' />}
    >
      Download CSV
    </Button>
    <Button href='#/button' variant='subtle' disabled>
      Disabled link
    </Button>
  </>
)
// #endregion
