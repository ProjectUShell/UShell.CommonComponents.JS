import React, { useRef, useState } from 'react'
import {
  Button,
  Checkbox,
  FormField,
  IconButton,
  Popover,
  Select,
  Switch,
  TextInput,
  Tooltip,
} from '../../../index'
import { CopyIcon, DownloadIcon, EditIcon, FilterIcon, SettingsIcon, TrashIcon } from './icons'

// #region TooltipExample
export const TooltipExample = () => (
  <>
    <Tooltip content='Recalculates all salaries of the month'>
      <Button>Recalculate</Button>
    </Tooltip>
    <Tooltip content={'Multi-line\ncontent keeps its line breaks'} placement='bottom'>
      <Button variant='subtle'>Bottom</Button>
    </Tooltip>
    <Tooltip content='Right' placement='right'>
      <Button variant='subtle'>Right</Button>
    </Tooltip>
    <IconButton icon={<SettingsIcon />} label='IconButton brings its own tooltip' />
  </>
)
// #endregion

// #region TooltipPlacements
export const TooltipPlacements = () => (
  <div className='grid grid-cols-3 gap-3 sm:grid-cols-4'>
    {(
      [
        'top-start',
        'top',
        'top-end',
        'left',
        'right',
        'bottom-start',
        'bottom',
        'bottom-end',
      ] as const
    ).map((p) => (
      <Tooltip key={p} content={`placement='${p}'`} placement={p}>
        <Button size='small'>{p}</Button>
      </Tooltip>
    ))}
  </div>
)
// #endregion

// #region TooltipDelay
export const TooltipDelay = () => (
  <>
    <Tooltip content='Shown immediately' delay={0}>
      <Button variant='subtle'>delay 0</Button>
    </Tooltip>
    <Tooltip content='Shown after 400 ms'>
      <Button variant='subtle'>default (400)</Button>
    </Tooltip>
    <Tooltip content='Shown after 1.5 s' delay={1500}>
      <Button variant='subtle'>delay 1500</Button>
    </Tooltip>
  </>
)
// #endregion

// #region TooltipRichContent
export const TooltipRichContent = () => (
  <>
    <Tooltip
      content={
        <div className='flex flex-col gap-0.5'>
          <span className='font-semibold'>Anna Müller</span>
          <span className='text-fg-muted'>EMP-00042 · Payroll</span>
          <span className='text-fg-muted'>Entry 01.04.2019</span>
        </div>
      }
    >
      <span tabIndex={0} className='text-sm text-primary-text underline'>
        Anna Müller
      </span>
    </Tooltip>
    <Tooltip
      maxWidth={200}
      content='maxWidth={200}: long explanations wrap after 200 pixels instead of running across the page.'
    >
      <Button variant='subtle'>Narrow tooltip</Button>
    </Tooltip>
  </>
)
// #endregion

// #region TooltipInteractive
export const TooltipInteractive = () => (
  <Tooltip
    interactive
    content={
      <span>
        Cost center is missing.{' '}
        <a href='#/tooltip' className='text-primary-text underline'>
          Open master data
        </a>
      </span>
    }
  >
    <Button variant='subtle'>Hover, then move onto the tooltip</Button>
  </Tooltip>
)
// #endregion

// #region TooltipDisabledTrigger
export const TooltipDisabledTrigger = () => (
  // a disabled button gets no pointer events: wrap it in a focusable span
  <Tooltip content='The payroll period 04/2024 is locked.'>
    <span tabIndex={0} className='inline-flex rounded-control focus-visible:ushell-focus'>
      <Button variant='primary' disabled>
        Book salary
      </Button>
    </span>
  </Tooltip>
)
// #endregion

// #region TooltipToggle
export const TooltipToggle = () => {
  const [hints, setHints] = useState(true)
  return (
    <>
      <Switch label='Show hints' checked={hints} onChange={setHints} />
      <Tooltip content='Exports the invoices of the filter' disabled={!hints}>
        <Button icon={<DownloadIcon />}>Export</Button>
      </Tooltip>
    </>
  )
}
// #endregion

// #region TooltipReference
export const TooltipReference = () => {
  // the trigger is held by a ref, e.g. an element rendered by a third-party component
  const ref = useRef<HTMLSpanElement>(null)
  return (
    <>
      <span
        ref={ref}
        tabIndex={0}
        className='rounded-control border border-border px-2 py-1 font-mono text-xs'
      >
        INV-2024-0815
      </span>
      <Tooltip reference={ref} content='Invoice of Müller GmbH, due 30.04.2024' />
    </>
  )
}
// #endregion

// #region PopoverExample
export const PopoverExample = () => (
  <Popover
    content={(close) => (
      <div className='flex w-72 flex-col gap-3 p-1'>
        <FormField label='Name contains'>
          <TextInput placeholder='e.g. Müller' />
        </FormField>
        <FormField label='Department'>
          <Select
            options={[
              { value: 'hr', label: 'HR' },
              { value: 'fin', label: 'Finance' },
            ]}
          />
        </FormField>
        <div className='flex justify-end gap-2'>
          <Button size='small' variant='subtle' onClick={close}>
            Reset
          </Button>
          <Button size='small' variant='primary' onClick={close}>
            Apply
          </Button>
        </div>
      </div>
    )}
  >
    <Button icon={<FilterIcon />}>Filter</Button>
  </Popover>
)
// #endregion

// #region PopoverPlacements
export const PopoverPlacements = () => (
  <>
    {(['bottom-start', 'bottom-end', 'top', 'right', 'left'] as const).map((p) => (
      <Popover
        key={p}
        placement={p}
        content={<span className='text-sm'>placement=&apos;{p}&apos;</span>}
      >
        <Button size='small'>{p}</Button>
      </Popover>
    ))}
  </>
)
// #endregion

// #region PopoverControlled
export const PopoverControlled = () => {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState('')
  return (
    <>
      <Popover
        open={open}
        onOpenChange={setOpen}
        content={
          <div className='flex w-64 flex-col gap-2 p-1'>
            <FormField label='Comment on invoice INV-2024-0815'>
              <TextInput value={note} onChange={setNote} data-autofocus />
            </FormField>
            <Button
              size='small'
              variant='primary'
              onClick={() => {
                setSaved(note)
                setOpen(false)
              }}
            >
              Save comment
            </Button>
          </div>
        }
      >
        <Button icon={<EditIcon />}>Comment</Button>
      </Popover>
      <Button variant='subtle' onClick={() => setOpen(true)}>
        Open from outside
      </Button>
      <span className='text-sm text-fg-muted'>
        open = {String(open)}
        {saved && `, saved: "${saved}"`}
      </span>
    </>
  )
}
// #endregion

// #region PopoverMatchWidth
export const PopoverMatchWidth = () => (
  <>
    <Popover
      matchTriggerWidth
      content={<span className='text-sm'>At least as wide as the trigger.</span>}
    >
      <Button className='w-72'>matchTriggerWidth</Button>
    </Popover>
    <Popover content={<span className='text-sm'>Own width.</span>}>
      <Button className='w-72'>Default</Button>
    </Popover>
  </>
)
// #endregion

// #region PopoverUnstyled
export const PopoverUnstyled = () => (
  <Popover
    unstyled
    className='w-64 overflow-hidden rounded-panel border border-border bg-surface-raised shadow-overlay'
    content={
      <div className='flex flex-col text-sm'>
        <div className='border-b border-border bg-surface-sunken px-3 py-2 font-semibold'>
          Anna Müller
        </div>
        <div className='flex flex-col gap-1 px-3 py-2 text-fg-muted'>
          <span>EMP-00042 · Payroll</span>
          <span>Cost center 4100</span>
        </div>
      </div>
    }
  >
    <Button variant='subtle'>Unstyled panel</Button>
  </Popover>
)
// #endregion

// #region PopoverFocus
export const PopoverFocus = () => (
  <>
    <Popover
      focusPanel={false}
      content={
        <span className='text-sm'>
          Read-only info: the focus stays on the trigger (focusPanel=false).
        </span>
      }
    >
      <Button variant='subtle'>Info (no focus move)</Button>
    </Popover>
    <Popover
      role='menu'
      unstyled
      className='rounded-control border border-border bg-surface-raised py-1 shadow-overlay'
      content={(close) => (
        <div className='flex flex-col'>
          {[
            { label: 'Duplicate', icon: <CopyIcon /> },
            { label: 'Delete', icon: <TrashIcon /> },
          ].map((i) => (
            <button
              key={i.label}
              role='menuitem'
              type='button'
              className='mx-1 flex items-center gap-2 rounded-control px-2 py-1.5 text-left text-sm hover:bg-hover'
              onClick={close}
            >
              {i.icon}
              {i.label}
            </button>
          ))}
        </div>
      )}
    >
      <Button variant='subtle'>role=&apos;menu&apos;</Button>
    </Popover>
    <Popover
      content={(close) => (
        <div className='flex w-60 flex-col gap-2 p-1'>
          <Checkbox label='Only active employees' defaultChecked />
          <Checkbox label='Include external staff' />
          <Button size='small' variant='primary' onClick={close}>
            Apply
          </Button>
        </div>
      )}
    >
      <Button>Dialog panel (focus moves in)</Button>
    </Popover>
  </>
)
// #endregion
