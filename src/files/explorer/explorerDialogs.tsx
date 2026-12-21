import React, { useState } from 'react'
import Icon from '../../icons/Icon'
import Button from '../../controls/Button'
import Checkbox from '../../controls/Checkbox'
import Dialog from '../../controls/Dialog'
import FormField from '../../controls/FormField'
import TextInput from '../../controls/TextInput'
import { formatCellValue } from '../../controls/dataTableModel'
import { fileIconOf, fileNameError, formatFileSize } from '../fileModel'
import {
  AfsConflict,
  AfsConflictAnswer,
  AfsItem,
  AfsOperationResult,
  isSameOrBelow,
  messageOf,
  parentOf,
  sameName,
} from './afsOperations'
import FolderTree, { Folders } from './FolderTree'

/** asks for the name of a new or existing file or folder */
export const NameDialog: React.FC<{
  title: string
  action: string
  initial?: string
  /** extension that stays */
  suffix?: string
  /** names that exist already */
  others: string[]
  onSave: (name: string) => Promise<void>
  onClose: () => void
}> = ({ title, action, initial = '', suffix = '', others, onSave, onClose }) => {
  const [text, setText] = useState(initial.slice(0, initial.length - suffix.length))
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const name: string = text.trim() + suffix
  const problem: string | null = !text.trim()
    ? null
    : (fileNameError(name) ??
      (others.some((o) => sameName(o, name)) ? `${name} exists already` : null))
  const possible: boolean = !!text.trim() && !problem && !saving
  const save = async () => {
    if (!possible) return
    if (name == initial) return onClose()
    setSaving(true)
    setFailure(null)
    try {
      await onSave(name)
      onClose()
    } catch (e) {
      setFailure(messageOf(e))
      setSaving(false)
    }
  }
  return (
    <Dialog
      open
      size='small'
      title={title}
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant='primary' loading={saving} disabled={!possible} onClick={save}>
            {action}
          </Button>
        </>
      }
    >
      <FormField label='Name' error={failure ?? problem ?? undefined}>
        <TextInput
          data-autofocus
          value={text}
          suffix={suffix || undefined}
          onChange={(v) => (setText(v), setFailure(null))}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => e.key == 'Enter' && void save()}
        />
      </FormField>
    </Dialog>
  )
}

/** asks for the folder to move or copy to */
export const TargetDialog: React.FC<{
  items: AfsItem[]
  mode: 'move' | 'copy'
  from: string
  tree: Folders
  rootLabel: string
  onChoose: (target: string) => void
  onClose: () => void
}> = ({ items, mode, from, tree, rootLabel, onChoose, onClose }) => {
  const [target, setTarget] = useState(from)
  const inside: boolean = items.some((i) => i.kind == 'folder' && isSameOrBelow(target, i.path))
  const stays: boolean = mode == 'move' && items.every((i) => parentOf(i.path) == target)
  const what: string = items.length == 1 ? `"${items[0].name}"` : `${items.length} items`
  const action: string = mode == 'move' ? 'Move' : 'Copy'
  return (
    <Dialog
      open
      size='small'
      title={`${action} ${what} to`}
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant='primary'
            disabled={inside || stays}
            onClick={() => (onClose(), onChoose(target))}
          >
            {action}
          </Button>
        </>
      }
    >
      <div className='flex flex-col gap-2'>
        <div className='h-64 overflow-auto rounded-control border border-border p-1'>
          <FolderTree
            aria-label='Target folder'
            tree={tree}
            rootLabel={rootLabel}
            value={target}
            reveal={from}
            onSelect={setTarget}
          />
        </div>
        <div role='status' className='min-h-5 text-xs text-fg-muted'>
          {inside ? 'A folder cannot be put into itself.' : ''}
        </div>
      </div>
    </Dialog>
  )
}

const describe = (file: AfsConflict['source'], locale?: string): string =>
  [
    formatFileSize(file.size, locale),
    file.modified ? formatCellValue(file.modified, 'datetime', { locale }) : '',
  ]
    .filter(Boolean)
    .join(' · ')

/** a file with the same name exists: replace it, keep both or skip */
export const ConflictDialog: React.FC<{
  conflict: AfsConflict
  folderName: string
  canReplace: boolean
  locale?: string
  /** null: cancel everything */
  onAnswer: (answer: AfsConflictAnswer | null, forAll: boolean) => void
}> = ({ conflict, folderName, canReplace, locale, onAnswer }) => {
  const [forAll, setForAll] = useState(false)
  const rows: [string, AfsConflict['source']][] = [
    ['New', conflict.source],
    ['Existing', conflict.existing],
  ]
  return (
    <Dialog
      open
      size='small'
      role='alertdialog'
      title={`"${conflict.name}" exists already in ${folderName}`}
      onClose={() => onAnswer(null, false)}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={() => onAnswer('skip', forAll)}>Skip</Button>
          {canReplace && (
            <Button variant='danger' onClick={() => onAnswer('replace', forAll)}>
              Replace
            </Button>
          )}
          <Button data-autofocus variant='primary' onClick={() => onAnswer('keepBoth', forAll)}>
            Keep both
          </Button>
        </>
      }
    >
      <div className='flex flex-col gap-3 text-sm'>
        <dl className='m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1'>
          {rows.map(([label, file]) => (
            <React.Fragment key={label}>
              <dt className='text-fg-muted'>{label}</dt>
              <dd className='m-0'>{describe(file, locale) || '–'}</dd>
            </React.Fragment>
          ))}
        </dl>
        <Checkbox
          label='The same for all further files'
          checked={forAll}
          onChange={(c) => setForAll(c)}
        />
      </div>
    </Dialog>
  )
}

/** what did not work */
export const FailuresDialog: React.FC<{
  title: string
  result: AfsOperationResult
  onClose: () => void
}> = ({ title, result, onClose }) => (
  <Dialog
    open
    title={title}
    description={`${result.done} done, ${result.failed.length} not done${
      result.skipped > 0 ? `, ${result.skipped} skipped` : ''
    }`}
    onClose={onClose}
    footer={
      <Button variant='primary' onClick={onClose}>
        Close
      </Button>
    }
  >
    <ul className='m-0 flex max-h-72 list-none flex-col gap-2 overflow-auto p-0 text-sm'>
      {result.failed.map((f, i) => (
        <li key={i} className='flex min-w-0 gap-2'>
          <Icon name={fileIconOf(f.name)} className='mt-0.5 shrink-0 text-fg-muted' />
          <span className='min-w-0'>
            <span className='block break-words'>{f.name}</span>
            <span className='block text-xs text-danger'>{f.message}</span>
          </span>
        </li>
      ))}
    </ul>
  </Dialog>
)
