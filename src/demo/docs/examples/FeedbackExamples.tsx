import React, { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Button,
  confirmDialog,
  DateInput,
  Dialog,
  DialogSize,
  dismissToast,
  Drawer,
  DrawerSize,
  FormField,
  MenuButton,
  NumberInput,
  ProgressBar,
  Select,
  showToast,
  TextArea,
  TextInput,
  ToastView,
  Tooltip,
} from '../../../index'
import { DownloadIcon, SaveIcon, TrashIcon } from './icons'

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

// #region DialogMinimal
export const DialogMinimal = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Show cost center</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title='Cost center 4100' size='small'>
        <p className='m-0 text-sm'>
          Payroll · responsible: M. Weber · 14 employees. Close with the ×, Escape or a click beside
          the dialog.
        </p>
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogSizes
export const DialogSizes = () => {
  const [size, setSize] = useState<DialogSize | null>(null)
  return (
    <>
      {(['small', 'medium', 'large', 'xlarge', 'full', 'auto'] as const).map((s) => (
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
          small for confirmations, medium for short forms, large and xlarge for details and tables,
          full for editors, auto fits the content. Long content scrolls inside the dialog; header
          and footer stay visible.
        </p>
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogCustomSize
export const DialogCustomSize = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>width 640px, height 360px</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title='Explicit size'
        width='640px'
        height='360px'
        footer={<Button onClick={() => setOpen(false)}>Close</Button>}
      >
        <p className='m-0 text-sm text-fg-muted'>width and height take any CSS value.</p>
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogFooter
export const DialogFooter = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit contract</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title='Contract C-2019-0042'
        description='Permanent · since 01.04.2019'
        footer={
          <>
            <Button variant='subtle' icon={<TrashIcon />} className='mr-auto'>
              Delete contract
            </Button>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => setOpen(false)}>Save as draft</Button>
            <Button variant='primary' icon={<SaveIcon />} onClick={() => setOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <FormField label='Weekly hours'>
          <NumberInput defaultValue={40} unit='h' />
        </FormField>
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogDanger
export const DialogDanger = () => {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const cancelRef = useRef<HTMLButtonElement>(null)
  return (
    <>
      <Button variant='danger' onClick={() => setOpen(true)}>
        Cancel invoice
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        role='alertdialog'
        size='small'
        closeOnBackdrop={false}
        initialFocusRef={cancelRef}
        title="Cancel invoice 'INV-2024-0815'?"
        description='A credit note is created and sent to Müller GmbH.'
        footer={
          <>
            <Button ref={cancelRef} onClick={() => setOpen(false)}>
              Keep invoice
            </Button>
            <Button variant='danger' disabled={!reason} onClick={() => setOpen(false)}>
              Cancel invoice
            </Button>
          </>
        }
      >
        <FormField label='Reason' required>
          <TextArea rows={2} value={reason} onChange={setReason} />
        </FormField>
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogNotDismissible
export const DialogNotDismissible = () => {
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    if (!open) return
    setProgress(0)
    const t = window.setInterval(() => setProgress((p) => Math.min(100, p + 10)), 300)
    return () => window.clearInterval(t)
  }, [open])
  return (
    <>
      <Button variant='primary' onClick={() => setOpen(true)}>
        Start payroll run
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        dismissible={false}
        size='small'
        title='Payroll run 04/2024'
        footer={
          <Button variant='primary' disabled={progress < 100} onClick={() => setOpen(false)}>
            Done
          </Button>
        }
      >
        <ProgressBar label='Calculating salaries' value={progress} showValue />
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogBackdrop
export const DialogBackdrop = () => {
  const [open, setOpen] = useState<'backdrop' | 'noBackdrop' | 'noClose' | null>(null)
  return (
    <>
      <Button onClick={() => setOpen('backdrop')}>Backdrop closes (default)</Button>
      <Button onClick={() => setOpen('noBackdrop')}>closeOnBackdrop=false</Button>
      <Button onClick={() => setOpen('noClose')}>hideCloseButton</Button>
      <Dialog
        open={open != null}
        onClose={() => setOpen(null)}
        closeOnBackdrop={open != 'noBackdrop'}
        hideCloseButton={open == 'noClose'}
        title='New employee'
        footer={
          <>
            <Button onClick={() => setOpen(null)}>Cancel</Button>
            <Button variant='primary' onClick={() => setOpen(null)}>
              Create
            </Button>
          </>
        }
      >
        <FormField label='Name'>
          <TextInput data-autofocus />
        </FormField>
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogLongContent
export const DialogLongContent = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Show change log</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title='Change log of Anna Müller'
        size='large'
        bodyClassName=''
        footer={<Button onClick={() => setOpen(false)}>Close</Button>}
      >
        <table className='w-full border-collapse text-left text-sm'>
          <thead className='sticky top-0 bg-surface-sunken text-xs text-fg-muted'>
            <tr>
              <th className='px-4 py-2 font-semibold'>Date</th>
              <th className='px-4 py-2 font-semibold'>Field</th>
              <th className='px-4 py-2 font-semibold'>New value</th>
              <th className='px-4 py-2 font-semibold'>By</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 40 }, (_, i) => (
              <tr key={i} className='border-t border-border'>
                <td className='px-4 py-1.5'>{`${String((i % 28) + 1).padStart(2, '0')}.03.2024`}</td>
                <td className='px-4 py-1.5'>{['Salary', 'Cost center', 'Address'][i % 3]}</td>
                <td className='px-4 py-1.5'>{['4,250.50 EUR', '4100', 'Hauptstr. 1'][i % 3]}</td>
                <td className='px-4 py-1.5 text-fg-muted'>M. Weber</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Dialog>
    </>
  )
}
// #endregion

// #region DialogOverlays
export const DialogOverlays = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Dialog with lists and menus</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title='New contract'
        description='Select, MenuButton, Tooltip and DateInput work inside; Escape closes the open list first.'
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant='primary' onClick={() => setOpen(false)}>
              Create
            </Button>
          </>
        }
      >
        <div className='flex flex-col gap-3'>
          <FormField label='Employees'>
            <Select
              multiple
              showSelectAll
              defaultValue={[42]}
              options={[
                { value: 42, label: 'Anna Müller' },
                { value: 43, label: 'Jonas Weber' },
                { value: 57, label: 'Lea Schmidt' },
              ]}
            />
          </FormField>
          <FormField label='Start'>
            <DateInput defaultValue='2024-05-01' />
          </FormField>
          <div className='flex gap-2'>
            <MenuButton
              label='Template'
              items={[{ label: 'Permanent' }, { label: 'Fixed-term' }, { label: 'Mini job' }]}
            />
            <Tooltip content='Loads the contract of the previous year'>
              <Button variant='subtle'>Copy last contract</Button>
            </Tooltip>
          </div>
        </div>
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

// #region ConfirmNeutral
export const ConfirmNeutral = () => {
  const [result, setResult] = useState('')
  return (
    <>
      <Button
        variant='primary'
        onClick={async () => {
          const ok = await confirmDialog({
            title: 'Approve 12 invoices?',
            message: 'They are transferred to accounting with today as booking date.',
            confirmLabel: 'Approve',
            cancelLabel: 'Not yet',
          })
          setResult(ok ? 'approved' : 'not approved')
        }}
      >
        Approve
      </Button>
      <Button
        onClick={async () => {
          const ok = await confirmDialog({ title: 'Discard changes?' })
          setResult(ok ? 'discarded' : 'kept')
        }}
      >
        Title only, default labels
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

// #region DrawerPlacementSizes
export const DrawerPlacementSizes = () => {
  const [state, setState] = useState<{ placement: 'left' | 'right'; size: DrawerSize } | null>(null)
  return (
    <div className='flex flex-col gap-3'>
      {(['right', 'left'] as const).map((placement) => (
        <div key={placement} className='flex flex-wrap items-center gap-2'>
          <span className='w-12 text-sm text-fg-muted'>{placement}</span>
          {(['small', 'medium', 'large'] as const).map((size) => (
            <Button key={size} size='small' onClick={() => setState({ placement, size })}>
              {size}
            </Button>
          ))}
        </div>
      ))}
      <Drawer
        open={state != null}
        onClose={() => setState(null)}
        placement={state?.placement}
        size={state?.size}
        title={`placement='${state?.placement}', size='${state?.size}'`}
        description='small 20rem, medium 30rem, large 45rem - at most the viewport width.'
      >
        <p className='m-0 text-sm text-fg-muted'>
          Use left for navigation-like panels, right (default) for details and forms.
        </p>
      </Drawer>
    </div>
  )
}
// #endregion

// #region DrawerForm
export const DrawerForm = () => {
  const [open, setOpen] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <Button variant='primary' onClick={() => setOpen(true)}>
        New invoice
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title='New invoice'
        size='large'
        closeOnBackdrop={false}
        initialFocusRef={nameRef}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant='primary' onClick={() => setOpen(false)}>
              Create invoice
            </Button>
          </>
        }
      >
        <div className='flex flex-col gap-3'>
          <FormField label='Customer' required>
            <TextInput ref={nameRef} placeholder='e.g. Müller GmbH' />
          </FormField>
          <FormField label='Invoice date'>
            <DateInput defaultValue='2024-04-30' />
          </FormField>
          <FormField label='Amount'>
            <NumberInput decimals={2} unit='EUR' />
          </FormField>
          <FormField label='Remarks'>
            <TextArea rows={3} />
          </FormField>
        </div>
      </Drawer>
    </>
  )
}
// #endregion

// #region DrawerLongContent
export const DrawerLongContent = () => {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Show payslips (no footer)</Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title='Payslips 2023'
        size='small'
        bodyClassName='p-0'
      >
        <ul className='m-0 flex list-none flex-col p-0 text-sm'>
          {Array.from({ length: 24 }, (_, i) => (
            <li
              key={i}
              className='flex items-center justify-between border-b border-border px-4 py-2'
            >
              <span>{`Payslip ${String((i % 12) + 1).padStart(2, '0')}/${i < 12 ? 2023 : 2022}`}</span>
              <Button size='small' variant='subtle' icon={<DownloadIcon />}>
                PDF
              </Button>
            </li>
          ))}
        </ul>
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

// #region ToastGallery
export const ToastGallery = () => (
  <div className='grid w-full grid-cols-1 gap-3 md:grid-cols-2'>
    <ToastView level='info' message='Export started - you will be notified.' />
    <ToastView level='success' message='Invoice INV-2024-0815 sent.' />
    <ToastView
      level='warning'
      title='Saved with warnings'
      message='2 records have no cost center.'
    />
    <ToastView level='danger' title='Saving failed' message='The server is not reachable.' />
    <ToastView
      level='info'
      message='Contract deleted'
      action={{ label: 'Undo', onClick: () => {} }}
      onClose={() => {}}
    />
    <ToastView
      level='success'
      title='Import completed'
      message='1,250 records'
      onClose={() => {}}
    />
  </div>
)
// #endregion

// #region ToastLevels
export const ToastLevels = () => (
  <>
    {(['info', 'success', 'warning', 'danger'] as const).map((level) => (
      <Button key={level} onClick={() => showToast({ level, message: `A ${level} message` })}>
        {level}
      </Button>
    ))}
    <Button variant='subtle' onClick={() => showToast('Saved')}>
      showToast(&apos;Saved&apos;)
    </Button>
  </>
)
// #endregion

// #region ToastDuration
export const ToastDuration = () => (
  <>
    <Button onClick={() => showToast({ message: 'Gone after 1.5 s', duration: 1500 })}>
      1.5 s
    </Button>
    <Button onClick={() => showToast({ message: 'Default: 4 s (danger 8 s)' })}>Default</Button>
    <Button onClick={() => showToast({ message: 'Stays 10 s', duration: 10000 })}>10 s</Button>
    <Button
      onClick={() =>
        showToast({
          level: 'warning',
          title: 'Persistent',
          message: 'duration 0 - stays until closed.',
          duration: 0,
        })
      }
    >
      Persistent
    </Button>
  </>
)
// #endregion

// #region ToastProgrammatic
export const ToastProgrammatic = () => {
  const [id, setId] = useState<string | null>(null)
  return (
    <>
      <Button
        icon={<DownloadIcon />}
        disabled={id != null}
        onClick={() => {
          const toastId = showToast({ message: 'Exporting 1,250 employees…', duration: 0 })
          setId(toastId)
          window.setTimeout(() => {
            dismissToast(toastId)
            setId(null)
            showToast({ level: 'success', message: 'Export ready: employees.xlsx' })
          }, 2500)
        }}
      >
        Export
      </Button>
      <span className='text-sm text-fg-muted'>
        showToast returns an id; dismissToast(id) removes the toast.
      </span>
    </>
  )
}
// #endregion

// #region ToastCustom
export const ToastCustom = () => (
  <Button
    onClick={() =>
      showToast({
        message: '',
        duration: 6000,
        content: (
          <div className='flex flex-col gap-2 rounded-panel border border-border bg-surface-raised p-3 text-sm shadow-overlay'>
            <span className='font-semibold'>Payroll run finished</span>
            <ProgressBar value={100} level='success' size='small' />
            <span className='text-fg-muted'>14 payslips created</span>
          </div>
        ),
      })
    }
  >
    Custom content
  </Button>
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

// #region AlertLevels
export const AlertLevels = () => (
  <div className='flex w-full max-w-xl flex-col gap-2'>
    <Alert level='info'>Info: the payroll run for April starts on 25.04.</Alert>
    <Alert level='success'>Success: 1,250 records imported.</Alert>
    <Alert level='warning'>Warning: 2 employees have no cost center.</Alert>
    <Alert level='danger'>Danger: the invoice could not be booked.</Alert>
  </div>
)
// #endregion

// #region AlertTitles
export const AlertTitles = () => (
  <div className='flex w-full max-w-xl flex-col gap-2'>
    <Alert level='info' title='Payroll run scheduled'>
      Starts on 25.04. at 18:00; bookings are locked from then on.
    </Alert>
    <Alert level='success' title='Invoice sent' />
    <Alert level='warning' title='Contract ends in 14 days'>
      The fixed-term contract of Jonas Weber ends on 30.04.2024.
    </Alert>
    <Alert level='danger' title='No permission'>
      You may view, but not change salaries.
    </Alert>
  </div>
)
// #endregion

// #region AlertDismiss
export const AlertDismiss = () => {
  const [alerts, setAlerts] = useState(['info', 'warning'] as ('info' | 'warning')[])
  return (
    <div className='flex w-full max-w-xl flex-col gap-2'>
      {alerts.includes('info') && (
        <Alert level='info' onDismiss={() => setAlerts((a) => a.filter((x) => x != 'info'))}>
          New: payslips can now be sent by e-mail.
        </Alert>
      )}
      {alerts.includes('warning') && (
        <Alert
          level='warning'
          title='Bank holidays missing'
          onDismiss={() => setAlerts((a) => a.filter((x) => x != 'warning'))}
        >
          The calendar for 2025 is not maintained yet.
        </Alert>
      )}
      {alerts.length < 2 && (
        <Button size='small' variant='subtle' onClick={() => setAlerts(['info', 'warning'])}>
          Show again
        </Button>
      )}
    </div>
  )
}
// #endregion

// #region AlertActions
export const AlertActions = () => (
  <div className='flex w-full max-w-xl flex-col gap-2'>
    <Alert level='info' action={<Button size='small'>Open calendar</Button>}>
      3 absences wait for approval.
    </Alert>
    <Alert
      level='danger'
      title='Booking failed'
      action={
        <Button size='small' variant='subtle'>
          Retry
        </Button>
      }
      onDismiss={() => {}}
    >
      The account 4100 is locked for April.
    </Alert>
  </div>
)
// #endregion

// #region AlertNoIcon
export const AlertNoIcon = () => (
  <div className='flex w-full max-w-xl flex-col gap-2'>
    <Alert level='info' showIcon={false}>
      Without icon, e.g. for a quiet hint inside a dense form.
    </Alert>
    <Alert level='warning' showIcon={false} title='Draft'>
      This contract is not signed yet.
    </Alert>
  </div>
)
// #endregion

// #region AlertInForm
export const AlertInForm = () => {
  const [submitted, setSubmitted] = useState(false)
  const [name, setName] = useState('')
  const [iban, setIban] = useState('')
  const errors: string[] = [!name && 'Name', !iban && 'IBAN'].filter(Boolean) as string[]
  return (
    <form
      className='flex w-full max-w-md flex-col gap-3'
      onSubmit={(e) => {
        e.preventDefault()
        setSubmitted(true)
      }}
    >
      {submitted && errors.length > 0 && (
        <Alert level='danger' title={`${errors.length} fields need attention`}>
          {errors.join(', ')} {errors.length == 1 ? 'is' : 'are'} required.
        </Alert>
      )}
      {submitted && errors.length == 0 && <Alert level='success'>Bank details saved.</Alert>}
      <FormField label='Account holder' required error={submitted && !name && 'Enter the name.'}>
        <TextInput value={name} onChange={setName} />
      </FormField>
      <FormField label='IBAN' required error={submitted && !iban && 'Enter the IBAN.'}>
        <TextInput value={iban} onChange={setIban} />
      </FormField>
      <div className='flex justify-end'>
        <Button type='submit' variant='primary'>
          Save
        </Button>
      </div>
    </form>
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

// #region ProgressValues
export const ProgressValues = () => (
  <div className='flex w-full max-w-md flex-col gap-3'>
    {[0, 25, 50, 75, 100].map((v) => (
      <ProgressBar key={v} label={`value={${v}}`} value={v} showValue />
    ))}
  </div>
)
// #endregion

// #region ProgressMax
export const ProgressMax = () => (
  <div className='flex w-full max-w-md flex-col gap-3'>
    <ProgressBar
      label='Payslips created'
      value={9}
      max={14}
      showValue
      description='9 of 14 employees'
    />
    <ProgressBar label='Invoices booked' value={1830} max={2400} showValue />
  </div>
)
// #endregion

// #region ProgressIndeterminate
export const ProgressIndeterminate = () => (
  <div className='flex w-full max-w-md flex-col gap-3'>
    <ProgressBar label='Connecting to the bank…' />
    <ProgressBar label='Small' size='small' description='Duration unknown' />
    <ProgressBar level='success' />
  </div>
)
// #endregion

// #region ProgressSizes
export const ProgressSizes = () => (
  <div className='flex w-full max-w-md flex-col gap-3'>
    <ProgressBar label='medium (default)' value={60} />
    <ProgressBar label='small' value={60} size='small' />
  </div>
)
// #endregion

// #region ProgressLevels
export const ProgressLevels = () => (
  <div className='flex w-full max-w-md flex-col gap-3'>
    <ProgressBar label='primary' value={45} showValue />
    <ProgressBar label='success' value={100} showValue level='success' />
    <ProgressBar label='warning' value={85} showValue level='warning' />
    <ProgressBar label='danger' value={98} showValue level='danger' />
  </div>
)
// #endregion

// #region ProgressLabels
export const ProgressLabels = () => (
  <div className='flex w-full max-w-md flex-col gap-4'>
    <ProgressBar value={40} />
    <ProgressBar value={40} label='Label only' />
    <ProgressBar value={40} showValue />
    <ProgressBar value={40} label='Label and value' showValue />
    <ProgressBar
      value={40}
      label='Label, value and description'
      showValue
      description='About 2 minutes left'
    />
  </div>
)
// #endregion

// #region ProgressFlow
export const ProgressFlow = () => {
  const [phase, setPhase] = useState<'idle' | 'prepare' | 'run' | 'done' | 'failed'>('idle')
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (phase == 'prepare') {
      const t = window.setTimeout(() => setPhase('run'), 1200)
      return () => window.clearTimeout(t)
    }
    if (phase == 'run') {
      setValue(0)
      const t = window.setInterval(
        () =>
          setValue((v) => {
            if (v >= 100) {
              setPhase('done')
              return 100
            }
            return v + 5
          }),
        150,
      )
      return () => window.clearInterval(t)
    }
    return undefined
  }, [phase])
  return (
    <div className='flex w-full max-w-md flex-col gap-3'>
      <div className='flex gap-2'>
        <Button
          size='small'
          variant='primary'
          disabled={phase == 'prepare' || phase == 'run'}
          onClick={() => setPhase('prepare')}
        >
          Start export
        </Button>
        <Button
          size='small'
          variant='subtle'
          disabled={phase != 'run'}
          onClick={() => setPhase('failed')}
        >
          Simulate error
        </Button>
      </div>
      {phase != 'idle' && (
        <ProgressBar
          label='Export employees.xlsx'
          value={phase == 'prepare' ? undefined : value}
          showValue
          level={phase == 'done' ? 'success' : phase == 'failed' ? 'danger' : 'primary'}
          description={
            phase == 'prepare'
              ? 'Preparing…'
              : phase == 'done'
                ? 'Finished'
                : phase == 'failed'
                  ? 'Aborted: connection lost'
                  : 'Writing rows…'
          }
        />
      )}
    </div>
  )
}
// #endregion

// #region DrawerNotDismissible
export const DrawerNotDismissible = () => {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Anna Müller')
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit (not dismissible)</Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        dismissible={false}
        title='Edit person'
        description='Closes only with Save or Discard - no close button, Escape or backdrop.'
        footer={
          <>
            <Button variant='subtle' onClick={() => setOpen(false)}>
              Discard
            </Button>
            <Button variant='primary' onClick={() => setOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <FormField label='Name'>
          <TextInput value={name} onChange={setName} />
        </FormField>
      </Drawer>
    </>
  )
}
// #endregion
