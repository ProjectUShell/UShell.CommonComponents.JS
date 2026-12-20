import React, { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  confirmDialog,
  Dialog,
  Drawer,
  FormField,
  ProgressBar,
  Select,
  showToast,
  TextInput,
} from '../../../index'
import { TrashIcon } from './icons'

// #region DialogBasic
export const DialogBasic = () => {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Anna Müller')
  const [department, setDepartment] = useState<string | null>('pay')
  return (
    <>
      <Button variant='primary' onClick={() => setOpen(true)}>
        Edit employee
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title='Edit employee'
        description='Changes are saved for all modules.'
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant='primary' onClick={() => setOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <div className='flex flex-col gap-3'>
          <FormField label='Name' required>
            <TextInput value={name} onChange={setName} data-autofocus />
          </FormField>
          <FormField label='Department'>
            <Select
              value={department}
              onChange={setDepartment}
              options={[
                { value: 'hr', label: 'Human Resources' },
                { value: 'pay', label: 'Payroll' },
                { value: 'fin', label: 'Finance' },
              ]}
            />
          </FormField>
        </div>
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogSizes
export const DialogSizes = () => {
  const [size, setSize] = useState<'small' | 'medium' | 'large' | 'xlarge' | null>(null)
  return (
    <>
      {(['small', 'medium', 'large', 'xlarge'] as const).map((s) => (
        <Button key={s} onClick={() => setSize(s)}>
          {s}
        </Button>
      ))}
      <Dialog
        open={size != null}
        size={size ?? 'medium'}
        onClose={() => setSize(null)}
        title={`Size: ${size}`}
        footer={<Button onClick={() => setSize(null)}>Close</Button>}
      >
        <p className='m-0 text-sm text-fg-muted'>
          small for confirmations, medium for short forms, large and xlarge for details and tables.
          Long content scrolls inside the dialog; header and footer stay visible.
        </p>
      </Dialog>
    </>
  )
}
// #endregion

// #region ConfirmExample
export const ConfirmExample = () => {
  const [result, setResult] = useState('')
  return (
    <>
      <Button
        variant='danger'
        icon={<TrashIcon />}
        onClick={async () => {
          const ok = await confirmDialog({
            title: "Delete employee 'Anna Müller'?",
            message: 'Contracts and payslips of this employee are deleted as well.',
            confirmLabel: 'Delete',
            danger: true,
          })
          setResult(ok ? 'deleted' : 'cancelled')
        }}
      >
        Delete
      </Button>
      {result && <span className='text-sm text-fg-muted'>Result: {result}</span>}
    </>
  )
}
// #endregion

// #region DrawerExample
export const DrawerExample = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Show details</Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title='Anna Müller'
        description='Payroll · since 01.04.2019'
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Close</Button>
            <Button variant='primary'>Open record</Button>
          </>
        }
      >
        <dl className='m-0 grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-sm'>
          <dt className='text-fg-muted'>Personnel no.</dt>
          <dd className='m-0'>EMP-00042</dd>
          <dt className='text-fg-muted'>Cost center</dt>
          <dd className='m-0'>4100 Payroll</dd>
          <dt className='text-fg-muted'>Gross salary</dt>
          <dd className='m-0'>4,250.50 EUR</dd>
        </dl>
      </Drawer>
    </>
  )
}
// #endregion

// #region ToastExample
export const ToastExample = () => (
  <>
    <Button onClick={() => showToast({ message: 'Employee saved', level: 'success' })}>
      Success
    </Button>
    <Button onClick={() => showToast({ message: 'Export started - you will be notified.' })}>
      Info
    </Button>
    <Button
      onClick={() =>
        showToast({
          level: 'warning',
          title: 'Saved with warnings',
          message: '2 records have no cost center.',
        })
      }
    >
      Warning
    </Button>
    <Button
      onClick={() =>
        showToast({
          level: 'danger',
          title: 'Saving failed',
          message: 'The server is not reachable.',
        })
      }
    >
      Error
    </Button>
    <Button
      onClick={() =>
        showToast({
          message: 'Record deleted',
          action: { label: 'Undo', onClick: () => showToast('Restored') },
        })
      }
    >
      With action
    </Button>
  </>
)
// #endregion

// #region AlertExample
export const AlertExample = () => {
  const [visible, setVisible] = useState(true)
  return (
    <div className='flex w-full max-w-xl flex-col gap-2'>
      <Alert level='info'>The payroll run for April starts on 25.04.</Alert>
      <Alert level='success' title='Import completed'>
        1,250 records imported.
      </Alert>
      <Alert
        level='warning'
        title='Record is locked'
        action={<Button size='small'>Request access</Button>}
      >
        Edited by M. Weber since 10:42.
      </Alert>
      {visible && (
        <Alert level='danger' title='3 fields need attention' onDismiss={() => setVisible(false)}>
          Name, entry date and cost center are required.
        </Alert>
      )}
    </div>
  )
}
// #endregion

// #region ProgressExample
export const ProgressExample = () => {
  const [value, setValue] = useState(312)
  useEffect(() => {
    const t = window.setInterval(() => setValue((v) => (v >= 1250 ? 0 : v + 47)), 400)
    return () => window.clearInterval(t)
  }, [])
  return (
    <div className='flex w-full max-w-md flex-col gap-4'>
      <ProgressBar
        label='Importing employees'
        value={value}
        max={1250}
        showValue
        description={`${value.toLocaleString('en')} of 1,250 records`}
      />
      <ProgressBar label='Preparing export' />
      <ProgressBar label='Storage' value={92} showValue level='warning' size='small' />
    </div>
  )
}
// #endregion
