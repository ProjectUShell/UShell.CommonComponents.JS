import React, { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import Dialog from './Dialog'
import Drawer from './Drawer'
import Alert from './Alert'
import ProgressBar from './ProgressBar'
import { confirmDialog } from './confirmDialog'
import { dismissToast, showToast } from './Toast'
import Modal3 from '../_Atoms/Modal3'
import { showDialog2 } from '../_Molecules/Dialog'

afterEach(() => {
  vi.useRealTimers()
})

describe('Dialog', () => {
  it('renders title, description and footer with dialog semantics', () => {
    render(
      <Dialog
        title='Edit'
        description='Change the name'
        onClose={() => {}}
        footer={<button>Save</button>}
      >
        body
      </Dialog>,
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleName('Edit')
    expect(dialog).toHaveAccessibleDescription('Change the name')
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('closes on Escape, the close button and the backdrop', () => {
    const onClose = vi.fn()
    render(
      <Dialog title='T' onClose={onClose}>
        x
      </Dialog>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.mouseDown(document.querySelector('.UShell_Modal')!)
    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('ignores Escape already handled by an inner control and backdrop when disabled', () => {
    const onClose = vi.fn()
    render(
      <Dialog title='T' onClose={onClose} closeOnBackdrop={false}>
        <input
          aria-label='inner'
          onKeyDown={(e) => {
            if (e.key == 'Escape') e.preventDefault()
          }}
        />
      </Dialog>,
    )
    fireEvent.keyDown(screen.getByLabelText('inner'), { key: 'Escape' })
    fireEvent.mouseDown(document.querySelector('.UShell_Modal')!)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('only the top-most dialog reacts to Escape', () => {
    const outer = vi.fn()
    const inner = vi.fn()
    render(
      <>
        <Dialog title='Outer' onClose={outer}>
          o
        </Dialog>
        <Dialog title='Inner' onClose={inner}>
          i
        </Dialog>
      </>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
  })

  it('keeps Tab inside and returns the focus to the opener', async () => {
    const Host = () => {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button onClick={() => setOpen(true)}>open</button>
          <Dialog open={open} title='T' onClose={() => setOpen(false)}>
            <button>first</button>
            <button>last</button>
          </Dialog>
        </>
      )
    }
    vi.useFakeTimers()
    render(<Host />)
    const opener = screen.getByRole('button', { name: 'open' })
    opener.focus()
    fireEvent.click(opener)
    act(() => {
      vi.runAllTimers()
    })
    const last = screen.getByRole('button', { name: 'last' })
    last.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    // focus wraps to the first focusable (the close button)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('locks the page scroll while open', () => {
    const { unmount } = render(<Dialog title='T'>x</Dialog>)
    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('legacy buttons/onResult: button row and Escape answers Cancel', () => {
    const onResult = vi.fn()
    render(
      <Dialog title='Delete?' buttons={['Cancel', 'Ok']} onResult={onResult}>
        x
      </Dialog>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onResult.mock.calls).toEqual([['Ok'], ['Cancel']])
  })
})

describe('legacy shells', () => {
  it('Modal3 without terminate cannot be closed, with terminate by Escape but not the backdrop', () => {
    const terminate = vi.fn()
    const { rerender } = render(<Modal3 title='M'>x</Modal3>)
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
    rerender(
      <Modal3 title='M' terminate={terminate}>
        x
      </Modal3>,
    )
    fireEvent.mouseDown(document.querySelector('.UShell_Modal')!)
    expect(terminate).not.toHaveBeenCalled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(terminate).toHaveBeenCalledTimes(1)
  })

  it('showDialog2 shows a global dialog and removes it after the answer', () => {
    const onResult = vi.fn()
    act(() => {
      showDialog2('Delete task?', ['Cancel', 'Ok'], <span>Task 1</span>, onResult)
    })
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Delete task?')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    })
    expect(onResult).toHaveBeenCalledWith('Ok')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('confirmDialog', () => {
  it('resolves true on confirm and false on cancel', async () => {
    let p: Promise<boolean>
    act(() => {
      p = confirmDialog({ title: 'Delete?', confirmLabel: 'Delete', danger: true })
    })
    expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Delete?')
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    })
    await expect(p!).resolves.toBe(true)

    act(() => {
      p = confirmDialog({ title: 'Leave?' })
    })
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    })
    await expect(p!).resolves.toBe(false)
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})

describe('Drawer', () => {
  it('is a modal dialog that closes on Escape', () => {
    const onClose = vi.fn()
    render(
      <Drawer open title='Details' onClose={onClose}>
        x
      </Drawer>,
    )
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Details')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})

describe('Toast', () => {
  it('shows, pauses while hovered, and disappears', () => {
    vi.useFakeTimers()
    let id = ''
    act(() => {
      id = showToast({ message: 'Saved', level: 'success', duration: 1000 })
    })
    const toast = screen.getByRole('status', { name: '' })
    expect(toast).toHaveTextContent('Saved')
    fireEvent.mouseEnter(toast)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText('Saved')).toBeInTheDocument()
    fireEvent.mouseLeave(toast)
    act(() => {
      vi.advanceTimersByTime(1100)
    })
    expect(screen.queryByText('Saved')).toBeNull()
    act(() => dismissToast(id)) // no error for an already removed toast
  })

  it('runs the action and closes the toast', () => {
    const undo = vi.fn()
    act(() => {
      showToast({ message: 'Deleted', action: { label: 'Undo', onClick: undo }, duration: 0 })
    })
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    })
    expect(undo).toHaveBeenCalled()
    expect(screen.queryByText('Deleted')).toBeNull()
  })
})

describe('Alert and ProgressBar', () => {
  it('Alert: role by level and dismiss button', () => {
    const onDismiss = vi.fn()
    render(
      <Alert level='warning' title='Locked' onDismiss={onDismiss}>
        by M. Weber
      </Alert>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Lockedby M. Weber')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalled()
  })

  it('ProgressBar: determinate values and indeterminate state', () => {
    const { rerender } = render(<ProgressBar label='Import' value={25} max={50} showValue />)
    const bar = screen.getByRole('progressbar', { name: 'Import' })
    expect(bar).toHaveAttribute('aria-valuenow', '25')
    expect(screen.getByText('50%')).toBeInTheDocument()
    rerender(<ProgressBar label='Import' />)
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-busy', 'true')
  })
})
