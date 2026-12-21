import React, { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import Button from '../controls/Button'
import { cx } from '../controls/controlStyles'

export interface FileDropZoneProps {
  /** the dropped, chosen or pasted files (not checked yet, see `checkFile`) */
  onFiles: (files: File[]) => void
  /** filters the file dialog of the browser: `.pdf,image/*` */
  accept?: string
  /** default true */
  multiple?: boolean
  disabled?: boolean
  /** default "Drop files here or" */
  title?: React.ReactNode
  /** e.g. the allowed types */
  description?: React.ReactNode
  /** default "Choose files" */
  buttonLabel?: string
  /** 'large' (default): icon and text below each other; 'small': one line */
  size?: 'small' | 'large'
  /**
   * takes files from the clipboard (e.g. a screenshot) wherever the focus is, except in inputs.
   * Default false: only while the focus is in the area
   */
  pasteAnywhere?: boolean
  /** replaces the content: the area only adds dropping (e.g. around a list) */
  children?: React.ReactNode
  invalid?: boolean
  /** id of the button (label of a FormField) */
  id?: string
  'aria-describedby'?: string
  className?: string
}

/** files of a drop without folders: the browser gives folders as unreadable files */
export function filesOfDrop(data: DataTransfer): { files: File[]; folders: number } {
  const entries: DataTransferItem[] = Array.from(data.items ?? []).filter((i) => i.kind == 'file')
  if (entries.length == 0) return { files: Array.from(data.files ?? []), folders: 0 }
  const files: File[] = []
  let folders = 0
  entries.forEach((i) => {
    if (i.webkitGetAsEntry?.()?.isDirectory) folders++
    else {
      const file: File | null = i.getAsFile()
      if (file) files.push(file)
    }
  })
  return { files, folders }
}

function isTextInput(target: EventTarget | null): boolean {
  const e = target as HTMLElement | null
  return !!e?.closest?.('input, textarea, [contenteditable="true"]')
}

/**
 * Area to drop, choose or paste files. It only delivers the files; `FileUpload` stores them,
 * `FileInput` keeps them as value of a form.
 *
 * @example
 * <FileDropZone accept='.csv,.xlsx' multiple={false} onFiles={([file]) => read(file)} />
 */
const FileDropZone: React.FC<FileDropZoneProps> = ({
  onFiles,
  accept,
  multiple = true,
  disabled = false,
  title,
  description,
  buttonLabel,
  size = 'large',
  pasteAnywhere = false,
  children,
  invalid = false,
  id,
  'aria-describedby': describedBy,
  className,
}) => {
  const inputRef = useRef<HTMLInputElement>(null)
  // enter and leave also fire for the elements inside
  const depth = useRef(0)
  const [over, setOver] = useState(false)
  const [message, setMessage] = useState('')

  const take = useCallback(
    (files: File[], folders = 0) => {
      const used: File[] = multiple ? files : files.slice(0, 1)
      setMessage(
        folders > 0
          ? 'Folders are not possible, choose the files inside.'
          : files.length > used.length
            ? 'Only one file is possible, the first one was taken.'
            : '',
      )
      if (used.length > 0) onFiles(used)
    },
    [multiple, onFiles],
  )
  const paste = useCallback(
    (e: { clipboardData: DataTransfer | null; preventDefault: () => void }) => {
      const files: File[] = Array.from(e.clipboardData?.files ?? [])
      if (disabled || files.length == 0) return
      e.preventDefault()
      take(files)
    },
    [disabled, take],
  )
  useEffect(() => {
    if (!pasteAnywhere) return
    const listener = (e: ClipboardEvent) => {
      if (!isTextInput(e.target)) paste(e)
    }
    document.addEventListener('paste', listener)
    return () => document.removeEventListener('paste', listener)
  }, [pasteAnywhere, paste])

  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')
  const small: boolean = size == 'small'
  return (
    <div
      className={cx(
        'relative min-w-0 rounded-panel transition-colors',
        !children && 'border border-dashed',
        !children && (invalid ? 'border-danger' : 'border-border-strong'),
        !children && (small ? 'px-3 py-2' : 'px-6 py-6'),
        !children && !disabled && 'bg-surface',
        over && 'bg-primary-subtle outline-2 -outline-offset-2 outline-primary',
        disabled && 'opacity-60',
        className,
      )}
      onDragEnter={(e) => {
        if (!hasFiles(e)) return
        depth.current++
        if (!disabled) setOver(true)
      }}
      onDragLeave={(e) => {
        if (!hasFiles(e)) return
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current == 0) setOver(false)
      }}
      onDragOver={(e) => {
        if (!hasFiles(e)) return
        // also when disabled: otherwise the browser opens the file and leaves the page
        e.preventDefault()
        e.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return
        e.preventDefault()
        depth.current = 0
        setOver(false)
        if (disabled) return
        const { files, folders } = filesOfDrop(e.dataTransfer)
        take(files, folders)
      }}
      onPaste={pasteAnywhere ? undefined : paste}
    >
      {children ?? (
        <div
          className={cx(
            'flex min-w-0 items-center',
            small ? 'flex-wrap gap-x-3 gap-y-1' : 'flex-col gap-2 text-center',
          )}
        >
          <Icon name='upload' size={small ? 18 : 28} className='shrink-0 text-fg-muted' />
          <span className='flex flex-wrap items-center justify-center gap-2 text-sm text-fg'>
            {title ?? (multiple ? 'Drop files here or' : 'Drop a file here or')}
            <Button
              id={id}
              size='small'
              disabled={disabled}
              aria-describedby={describedBy}
              onClick={() => inputRef.current?.click()}
            >
              {buttonLabel ?? (multiple ? 'Choose files' : 'Choose file')}
            </Button>
          </span>
          {description && <span className='text-xs text-fg-muted'>{description}</span>}
        </div>
      )}
      {!children && (
        <input
          ref={inputRef}
          type='file'
          hidden
          data-testid='file-input'
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            const files: File[] = Array.from(e.target.files ?? [])
            // the same file can be chosen again
            e.target.value = ''
            take(files)
          }}
        />
      )}
      <div role='status' className={cx('text-xs text-warning', message && 'mt-1')}>
        {message}
      </div>
    </div>
  )
}

export default FileDropZone
