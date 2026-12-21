import React from 'react'
import Icon from '../icons/Icon'
import Button from '../controls/Button'
import IconButton from '../controls/IconButton'
import ProgressBar from '../controls/ProgressBar'
import { cx } from '../controls/controlStyles'
import FileDropZone, { FileDropZoneProps } from './FileDropZone'
import { describeRules, fileIconOf, formatFileSize } from './fileModel'
import {
  FileUploadController,
  FileUploadItem,
  UseFileUploadOptions,
  useFileUpload,
} from './useFileUpload'

export interface FileUploadProps
  extends
    UseFileUploadOptions,
    Pick<
      FileDropZoneProps,
      'title' | 'description' | 'buttonLabel' | 'size' | 'pasteAnywhere' | 'disabled' | 'className'
    > {
  /** default true */
  multiple?: boolean
}

export interface FileUploadListProps {
  upload: FileUploadController
  className?: string
}

const stateTexts: { [s in FileUploadItem['state']]: string } = {
  waiting: 'Waiting',
  uploading: 'Uploading',
  done: 'Uploaded',
  failed: 'Failed',
  rejected: 'Not accepted',
  cancelled: 'Cancelled',
}

const UploadRow: React.FC<{ item: FileUploadItem; upload: FileUploadController }> = ({
  item,
  upload,
}) => {
  const bad: boolean = item.state == 'failed' || item.state == 'rejected'
  const running: boolean = item.state == 'uploading'
  const percent: number = Math.round(item.progress * 100)
  return (
    <li className='flex min-w-0 items-center gap-2 px-3 py-1.5'>
      <Icon
        name={
          bad
            ? 'circle-alert'
            : item.state == 'done'
              ? 'circle-check'
              : fileIconOf(item.name, item.file.type)
        }
        className={cx(
          'shrink-0',
          bad ? 'text-danger' : item.state == 'done' ? 'text-success' : 'text-fg-muted',
        )}
      />
      <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <div className='flex min-w-0 items-baseline gap-2 text-sm'>
          <span className='truncate text-fg' title={item.name}>
            {item.name}
          </span>
          <span className='shrink-0 text-xs text-fg-muted'>
            {formatFileSize(item.file.size)}
            {item.state != 'uploading' && !item.error && ` · ${stateTexts[item.state]}`}
          </span>
        </div>
        {running && (
          <ProgressBar size='small' value={percent} aria-label={`Upload of ${item.name}`} />
        )}
        {item.error && <span className='text-xs text-danger'>{item.error}</span>}
      </div>
      {(item.state == 'failed' || item.state == 'cancelled') && (
        <IconButton
          size='small'
          icon={<Icon name='refresh-cw' />}
          label={`Try ${item.name} again`}
          onClick={() => upload.retry(item.id)}
        />
      )}
      {running || item.state == 'waiting' ? (
        <IconButton
          size='small'
          icon={<Icon name='x' />}
          label={`Cancel ${item.name}`}
          onClick={() => upload.cancel(item.id)}
        />
      ) : (
        <IconButton
          size='small'
          icon={<Icon name='x' />}
          label={`Remove ${item.name} from the list`}
          onClick={() => upload.remove(item.id)}
        />
      )}
    </li>
  )
}

/** The files of a `useFileUpload` with progress, cancel, retry and remove. */
export const FileUploadList: React.FC<FileUploadListProps> = ({ upload, className }) => {
  const { items, busy } = upload
  const count = (state: FileUploadItem['state']) => items.filter((i) => i.state == state).length
  const open: number = count('waiting') + count('uploading')
  const problems: number = count('failed') + count('rejected')
  const summary: string = [
    open > 0 && `${open} of ${items.length} files open`,
    count('done') > 0 && `${count('done')} uploaded`,
    problems > 0 && `${problems} not uploaded`,
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <div className={className}>
      {/* always there: screen readers only announce changes of an existing region */}
      <div role='status' className='sr-only'>
        {summary}
      </div>
      {items.length > 0 && (
        <div className='rounded-panel border border-border bg-surface'>
          <ul
            aria-label='Files'
            className='m-0 max-h-72 list-none divide-y divide-border overflow-auto p-0'
          >
            {items.map((i) => (
              <UploadRow key={i.id} item={i} upload={upload} />
            ))}
          </ul>
          {!busy && items.length > 1 && (
            <div className='flex justify-end border-t border-border px-2 py-1'>
              <Button size='small' variant='subtle' onClick={upload.clear}>
                Clear list
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Uploads files at once: drop, choose or paste them; every file is checked first and has its own
 * progress, cancel and retry. Where the content goes is up to `upload` (e.g. a `FileStore`).
 *
 * @example
 * <FileUpload accept='.pdf,image/*' maxSize={10 * 1024 * 1024}
 *   upload={(file, task) => store.upload(file, { ...task, fileName: task.name })} />
 */
const FileUpload: React.FC<FileUploadProps> = (props) => {
  const { multiple = true, disabled, size, title, buttonLabel, pasteAnywhere, className } = props
  const upload = useFileUpload(props)
  const full: boolean =
    !!props.maxFiles &&
    (props.existingNames?.length ?? 0) +
      upload.items.filter((i) => i.state == 'waiting' || i.state == 'uploading').length >=
      props.maxFiles
  return (
    <div className={cx('flex min-w-0 flex-col gap-2', className)}>
      <FileDropZone
        accept={props.accept}
        multiple={multiple}
        disabled={disabled || full}
        size={size}
        title={title}
        description={
          full
            ? 'The maximal number of files is reached.'
            : (props.description ?? describeRules(props))
        }
        buttonLabel={buttonLabel}
        pasteAnywhere={pasteAnywhere}
        onFiles={(files) => upload.add(files)}
      />
      <FileUploadList upload={upload} />
    </div>
  )
}

export default FileUpload
