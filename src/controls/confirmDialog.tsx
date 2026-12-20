import React, { useRef } from 'react'
import { addGlobalElement2, removeGlobalElement } from '../GlobalElementsContainer'
import { newGuid } from '../utils/Guid'
import Button from './Button'
import Dialog from './Dialog'

export interface ConfirmDialogOptions {
  title: React.ReactNode
  /** what happens - name the object ("Delete 'Anna Müller'?" + consequences) */
  message?: React.ReactNode
  /** label of the confirming button, a verb ("Delete", "Approve"); default 'OK' */
  confirmLabel?: string
  /** default 'Cancel' */
  cancelLabel?: string
  /** destructive action: red confirm button, the focus starts on Cancel */
  danger?: boolean
}

const ConfirmDialogView: React.FC<ConfirmDialogOptions & { onAnswer: (ok: boolean) => void }> = ({
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  danger = false,
  onAnswer,
}) => {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  return (
    <Dialog
      role='alertdialog'
      size='small'
      title={title}
      onClose={() => onAnswer(false)}
      closeOnBackdrop={false}
      initialFocusRef={danger ? cancelRef : confirmRef}
      footer={
        <>
          <Button ref={cancelRef} onClick={() => onAnswer(false)}>
            {cancelLabel}
          </Button>
          <Button
            ref={confirmRef}
            variant={danger ? 'danger' : 'primary'}
            onClick={() => onAnswer(true)}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {message && <div className='text-sm text-fg-muted'>{message}</div>}
    </Dialog>
  )
}

/**
 * Asks for a confirmation and resolves with true (confirmed) or false (cancelled, Escape).
 * Needs no state in the calling component.
 *
 * @example
 * if (await confirmDialog({ title: 'Delete employee?', message: name, confirmLabel: 'Delete', danger: true })) remove()
 */
export function confirmDialog(options: ConfirmDialogOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const id: string = 'UShell_Confirm_' + newGuid()
    addGlobalElement2(
      id,
      <ConfirmDialogView
        {...options}
        onAnswer={(ok) => {
          removeGlobalElement(id)
          resolve(ok)
        }}
      ></ConfirmDialogView>,
    )
  })
}

export default confirmDialog
