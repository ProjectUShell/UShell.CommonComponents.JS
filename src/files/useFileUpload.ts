import { useCallback, useEffect, useRef, useState } from 'react'
import { newGuid } from '../utils/Guid'
import { FileRules, checkFile, uniqueFileName } from './fileModel'
import { FileTransferOptions, isAbortError } from './fileStore'

export type FileUploadState = 'waiting' | 'uploading' | 'done' | 'failed' | 'rejected' | 'cancelled'

export interface FileUploadItem {
  id: string
  file: File
  /** the name it is stored with (differs from the file with `duplicates: 'rename'`) */
  name: string
  state: FileUploadState
  /** 0 .. 1 */
  progress: number
  /** why it was rejected or failed */
  error?: string
  /** the `context` when the file was added */
  context?: unknown
}

export interface FileUploadTask extends FileTransferOptions {
  /** the name to store */
  name: string
  /** the `context` when the file was added */
  context?: unknown
}

export interface UseFileUploadOptions extends FileRules {
  /** stores one file; a rejection marks it as failed, the user can try again */
  upload: (file: File, task: FileUploadTask) => Promise<unknown>
  /** names of the files that exist already (for duplicates and `maxFiles`) */
  existingNames?: string[]
  /** where new files belong to, e.g. the open folder; waiting files keep the one they were added with */
  context?: unknown
  /** files at the same time (default 3) */
  parallel?: number
  /** after every stored file */
  onUploaded?: (item: FileUploadItem) => void
  /** when nothing is running any more */
  onFinished?: (items: FileUploadItem[]) => void
  /** false: stored files disappear from the list, e.g. because a document list shows them (default true) */
  keepDone?: boolean
}

export interface FileUploadController {
  items: FileUploadItem[]
  /** files are waiting or being uploaded */
  busy: boolean
  /** `context`: instead of the one of the options */
  add: (files: ArrayLike<File>, context?: unknown) => void
  cancel: (id: string) => void
  retry: (id: string) => void
  /** removes a finished, failed or rejected entry from the list */
  remove: (id: string) => void
  /** removes all entries that are not running */
  clear: () => void
}

const isActive = (i: FileUploadItem) => i.state == 'waiting' || i.state == 'uploading'
const includesName = (names: string[] | undefined, name: string): boolean =>
  !!names?.some((n) => n.toLowerCase() == name.toLowerCase())

/**
 * The queue behind `FileUpload`: checks, a few uploads at the same time, progress, cancel and retry
 * per file. Uploads still running when the component is removed are cancelled.
 */
export function useFileUpload(options: UseFileUploadOptions): FileUploadController {
  const optionsRef = useRef(options)
  optionsRef.current = options
  // the ref is the truth (several changes between two renders), the state shows it
  const itemsRef = useRef<FileUploadItem[]>([])
  const [items, setItems] = useState<FileUploadItem[]>([])
  const running = useRef(new Map<string, AbortController>())
  const mounted = useRef(true)

  const update = useCallback((next: FileUploadItem[]) => {
    itemsRef.current = next
    if (mounted.current) setItems(next)
  }, [])
  const patch = useCallback(
    (id: string, changes: Partial<FileUploadItem>) =>
      update(itemsRef.current.map((i) => (i.id == id ? { ...i, ...changes } : i))),
    [update],
  )

  const startNext = useCallback(() => {
    const parallel: number = Math.max(1, optionsRef.current.parallel ?? 3)
    while (mounted.current && running.current.size < parallel) {
      const item = itemsRef.current.find((i) => i.state == 'waiting')
      if (!item) return
      const controller = new AbortController()
      running.current.set(item.id, controller)
      patch(item.id, { state: 'uploading', progress: 0, error: undefined })
      const run = async () => {
        try {
          await optionsRef.current.upload(item.file, {
            name: item.name,
            context: item.context,
            signal: controller.signal,
            onProgress: (progress) => patch(item.id, { progress }),
          })
          patch(item.id, { state: 'done', progress: 1 })
          if (mounted.current)
            optionsRef.current.onUploaded?.({ ...item, state: 'done', progress: 1 })
          if (optionsRef.current.keepDone === false)
            update(itemsRef.current.filter((i) => i.id != item.id))
        } catch (e: any) {
          if (controller.signal.aborted || isAbortError(e)) patch(item.id, { state: 'cancelled' })
          else
            patch(item.id, {
              state: 'failed',
              error: String((typeof e == 'string' ? e : e?.message) || 'The upload failed'),
            })
        }
        running.current.delete(item.id)
        startNext()
        if (mounted.current && !itemsRef.current.some(isActive))
          optionsRef.current.onFinished?.(itemsRef.current)
      }
      void run()
    }
  }, [patch, update])

  useEffect(() => {
    mounted.current = true
    const active = running.current
    return () => {
      mounted.current = false
      active.forEach((c) => c.abort())
    }
  }, [])

  const add = useCallback(
    (files: ArrayLike<File>, context?: unknown) => {
      const o = optionsRef.current
      const added: FileUploadItem[] = []
      Array.from(files).forEach((file) => {
        // stored ones are part of existingNames as soon as the list was loaded again
        const names: string[] = [
          ...(o.existingNames ?? []),
          ...[...itemsRef.current, ...added]
            .filter((i) => isActive(i) || i.state == 'done')
            .map((i) => i.name)
            .filter((n) => !includesName(o.existingNames, n)),
        ]
        const error: string | null = checkFile(file, o, names)
        added.push({
          id: newGuid(),
          file,
          name: o.duplicates == 'rename' ? uniqueFileName(file.name, names) : file.name,
          state: error ? 'rejected' : 'waiting',
          progress: 0,
          error: error ?? undefined,
          context: context ?? o.context,
        })
      })
      update([...itemsRef.current, ...added])
      startNext()
    },
    [startNext, update],
  )

  const cancel = useCallback(
    (id: string) => {
      const controller = running.current.get(id)
      if (controller) controller.abort()
      else if (itemsRef.current.find((i) => i.id == id)?.state == 'waiting')
        patch(id, { state: 'cancelled' })
    },
    [patch],
  )
  const retry = useCallback(
    (id: string) => {
      const state = itemsRef.current.find((i) => i.id == id)?.state
      // a rejected file would be rejected again
      if (state != 'failed' && state != 'cancelled') return
      patch(id, { state: 'waiting', progress: 0, error: undefined })
      startNext()
    },
    [startNext, patch],
  )
  const remove = useCallback(
    (id: string) => update(itemsRef.current.filter((i) => i.id != id || isActive(i))),
    [update],
  )
  const clear = useCallback(() => update(itemsRef.current.filter(isActive)), [update])

  return { items, busy: items.some(isActive), add, cancel, retry, remove, clear }
}
