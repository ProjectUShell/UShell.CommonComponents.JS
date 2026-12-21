import React, { useState } from 'react'
import Icon from '../icons/Icon'
import IconButton from '../controls/IconButton'
import { useControlA11y, useFieldReport, useFormFieldContext } from '../controls/FormField'
import { cx, messageClassName } from '../controls/controlStyles'
import FileDropZone from './FileDropZone'
import {
  FileRules,
  checkFile,
  describeRules,
  fileIconOf,
  formatFileSize,
  uniqueFileName,
} from './fileModel'

export interface FileInputProps extends FileRules {
  /** the selected files (also for a single file: a list with one entry) */
  value?: File[]
  defaultValue?: File[]
  onChange?: (files: File[]) => void
  /** several files (default false: a new file replaces the selected one) */
  multiple?: boolean
  disabled?: boolean
  readOnly?: boolean
  /** 'small' (default): one line; 'large': big area */
  size?: 'small' | 'large'
  /** default: the rules ("PDF, up to 10 MB") */
  description?: React.ReactNode
  buttonLabel?: string
  invalid?: boolean
  required?: boolean
  id?: string
  'aria-describedby'?: string
  className?: string
}

/**
 * Selects files in a form. Nothing is uploaded: the files are the value and are sent when the form is
 * saved (see `saveDocuments`). Files that are not accepted are named with the reason.
 *
 * @example
 * <FormField label='Contract' required>
 *   <FileInput value={files} onChange={setFiles} accept='.pdf' maxSize={10 * 1024 * 1024} />
 * </FormField>
 */
const FileInput: React.FC<FileInputProps> = (props) => {
  const { multiple = false, readOnly = false, size = 'small', className } = props
  const a11y = useControlA11y(props)
  const inField: boolean = !!useFormFieldContext()
  const [own, setOwn] = useState<File[]>(props.defaultValue ?? [])
  const files: File[] = props.value ?? own
  const [problem, setProblem] = useState<string | null>(null)
  useFieldReport(problem)

  const change = (next: File[]) => {
    if (props.value === undefined) setOwn(next)
    props.onChange?.(next)
  }
  const add = (added: File[]) => {
    const next: File[] = multiple ? [...files] : []
    const problems: string[] = []
    added.forEach((file) => {
      const names: string[] = next.map((f) => f.name)
      const error: string | null = checkFile(file, props, names)
      if (error) {
        problems.push(`${file.name}: ${error}`)
        return
      }
      const name: string =
        props.duplicates == 'rename' ? uniqueFileName(file.name, names) : file.name
      next.push(name == file.name ? file : new File([file], name, { type: file.type }))
    })
    setProblem(problems.join('\n') || null)
    // a rejected replacement keeps the selected file
    if (problems.length < added.length) change(next)
  }

  const full: boolean = multiple && !!props.maxFiles && files.length >= props.maxFiles
  return (
    <div className={cx('flex min-w-0 flex-col gap-2', className)}>
      {!readOnly && (
        <FileDropZone
          id={a11y.id}
          accept={props.accept}
          multiple={multiple}
          disabled={a11y.disabled || full}
          size={size}
          invalid={a11y.invalid}
          aria-describedby={a11y.describedBy}
          description={props.description ?? describeRules(props)}
          buttonLabel={
            props.buttonLabel ?? (!multiple && files.length > 0 ? 'Replace file' : undefined)
          }
          onFiles={add}
        />
      )}
      {problem && !inField && (
        <span role='alert' className={cx(messageClassName(true), 'whitespace-pre-line')}>
          {problem}
        </span>
      )}
      {readOnly && files.length == 0 && <span className='text-sm text-fg-muted'>No file</span>}
      {files.length > 0 && (
        <ul
          aria-label='Selected files'
          className='m-0 list-none divide-y divide-border rounded-panel border border-border bg-surface p-0'
        >
          {files.map((file, i) => (
            <li key={i + file.name} className='flex min-w-0 items-center gap-2 px-3 py-1.5 text-sm'>
              <Icon name={fileIconOf(file.name, file.type)} className='shrink-0 text-fg-muted' />
              <span className='min-w-0 truncate' title={file.name}>
                {file.name}
              </span>
              <span className='shrink-0 text-xs text-fg-muted'>{formatFileSize(file.size)}</span>
              {!readOnly && !a11y.disabled && (
                <IconButton
                  size='small'
                  className='ml-auto'
                  icon={<Icon name='x' />}
                  label={`Remove ${file.name}`}
                  onClick={() => {
                    setProblem(null)
                    change(files.filter((_, x) => x != i))
                  }}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default FileInput
