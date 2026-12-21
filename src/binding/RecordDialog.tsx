import React, { useState } from 'react'
import Button from '../controls/Button'
import { confirmDialog } from '../controls/confirmDialog'
import Dialog from '../controls/Dialog'
import DataSourceForm, { DataSourceFormProps } from './DataSourceForm'
import { useDataSourceForm } from './useDataSourceForm'

export interface RecordDialogProps<T = any> extends DataSourceFormProps<T> {
  /** title; default 'New <entity>' */
  heading?: string
  canDelete: boolean
  /** true when the record was saved or deleted */
  onClose: (changed: boolean) => void
}

/** form for one record in a dialog, with "Delete" */
function RecordDialog<T = any>({ heading, canDelete, onClose, ...options }: RecordDialogProps<T>) {
  const dataSource = options.dataSource!
  const [busy, setBusy] = useState(false)
  const form = useDataSourceForm<T>(dataSource, {
    ...options,
    onSaved: (record, wasNew) => {
      options.onSaved?.(record, wasNew)
      onClose(true)
    },
  })
  const close = async () => {
    if (await form.confirmDiscard()) onClose(false)
  }
  const remove = async () => {
    const ok: boolean = await confirmDialog({
      title: `Delete "${heading}"?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    try {
      if (((await dataSource.entityDeleteMethod([options.record])) as unknown) === false)
        throw new Error('The data source did not accept the change.')
      onClose(true)
    } catch (e: any) {
      form.setFormError(String(e?.message ?? e))
      setBusy(false)
    }
  }
  return (
    <Dialog
      title={heading || `New ${dataSource.entitySchema?.name ?? 'record'}`}
      size='large'
      closeOnBackdrop={false}
      onClose={() => void close()}
      footer={
        <>
          {canDelete && (
            <Button variant='danger' disabled={busy} onClick={() => void remove()}>
              Delete
            </Button>
          )}
          <Button onClick={() => void close()}>{form.readOnly ? 'Close' : 'Cancel'}</Button>
          {!form.readOnly && (
            <Button
              variant='primary'
              disabled={busy || form.saving || (!form.isNew && !form.dirty)}
              onClick={() => void form.save()}
            >
              Save
            </Button>
          )}
        </>
      }
    >
      <DataSourceForm<T> {...options} form={form} toolbar='none' sectionsAs='plain' />
    </Dialog>
  )
}

export default RecordDialog
