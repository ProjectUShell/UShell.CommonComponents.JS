import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import Alert from '../controls/Alert'
import Breadcrumb from '../controls/Breadcrumb'
import Button from '../controls/Button'
import { copyToClipboard } from '../controls/clipboard'
import confirmDialog from '../controls/confirmDialog'
import { DataTableColumn, getColumnValue, toDate } from '../controls/dataTableModel'
import IconButton from '../controls/IconButton'
import { EmptyState, Skeleton } from '../controls/LayoutBits'
import { MenuItem } from '../controls/MenuButton'
import ProgressBar from '../controls/ProgressBar'
import SearchInput from '../controls/SearchInput'
import SplitPane from '../controls/SplitPane'
import TextInput from '../controls/TextInput'
import { showToast } from '../controls/Toast'
import { cx } from '../controls/controlStyles'
import { loadJson, saveJson } from '../_Utilities/SafeStorage'
import { AfsAttributes, AfsCapabilities, AfsFileStore, afsPath } from './afsFileStore'
import { DocumentListProps } from './DocumentList'
import { filesOfDrop } from './FileDropZone'
import FilePreview, { downloadDocument } from './FilePreview'
import { FileUploadList } from './FileUpload'
import {
  FileRules,
  checkFile,
  describeRules,
  fileExtension,
  fileKindOf,
  formatFileSize,
  uniqueFileName,
} from './fileModel'
import { isAbortError } from './fileStore'
import { FileUploadTask, useFileUpload } from './useFileUpload'
import ContextMenu, { ContextMenuState } from './explorer/ContextMenu'
import ExplorerList, {
  ExplorerListHandle,
  ExplorerSort,
  ExplorerView,
  typeText,
} from './explorer/ExplorerList'
import {
  ConflictDialog,
  FailuresDialog,
  NameDialog,
  TargetDialog,
} from './explorer/explorerDialogs'
import FolderTree, { useFolders } from './explorer/FolderTree'
import {
  AfsConflict,
  AfsConflictAnswer,
  AfsDocument,
  AfsItem,
  AfsOperation,
  AfsOperationResult,
  AfsScan,
  deleteScan,
  fileItem,
  folderItem,
  isSameOrBelow,
  messageOf,
  parentOf,
  pathsTo,
  replaceFile,
  sameName,
  scanItems,
  searchItems,
  transferItems,
} from './explorer/afsOperations'

export interface AfsExplorerProps
  extends
    Pick<FileRules, 'accept' | 'maxSize' | 'check'>,
    Pick<
      DocumentListProps<AfsAttributes>,
      | 'preview'
      | 'renderPreview'
      | 'view'
      | 'defaultView'
      | 'onViewChange'
      | 'columns'
      | 'locale'
      | 'aria-label'
      | 'className'
    > {
  /** `createAfsFileStore(service, { uniqueFolders: false })` - keep it (`useMemo`) */
  store: AfsFileStore
  /** the folder the user starts in and cannot leave (default: the root of the store) */
  directory?: string
  /** name of the start folder (default "Files") */
  rootLabel?: string
  /** the open folder, relative to `directory`, e.g. `/2026/invoices` */
  path?: string
  defaultPath?: string
  onPathChange?: (path: string) => void
  /** the selected files and folders */
  onSelectionChange?: (items: AfsItem[]) => void
  /** only show and download */
  readOnly?: boolean
  /** further entries of the menu of a file */
  actions?: (document: AfsDocument) => MenuItem[]
  /** false: the file can neither be renamed, moved nor deleted */
  canChange?: (document: AfsDocument) => boolean
  /** search field, also for the folders below (default true) */
  showSearch?: boolean
  /** switch between list and tiles (default true) */
  showViewSwitch?: boolean
  /** title of an empty folder */
  emptyTitle?: string
  /** pictures of images in the tiles are loaded up to this size (default 2 MB, 0: only icons) */
  maxThumbnailSize?: number
  /** files uploaded at the same time (default 3) */
  parallel?: number
  /** after something was stored, renamed, moved or deleted */
  onChanged?: () => void
  /** remembers view, sorting and the width of the tree */
  storageKey?: string
  /** height of the explorer (default 480) */
  height?: number | string
}

/** where an upload goes to */
interface UploadTarget {
  folder: string
  name: string
  replaced?: AfsDocument
}
interface Job {
  title: string
  done: number
  total: number
  name: string
  cancel: () => void
}
type Mode = 'move' | 'copy'

const isInput = (target: EventTarget): boolean =>
  !!(target as HTMLElement).closest?.('input, textarea, select, [contenteditable="true"]')

/**
 * File explorer over an `IAfsRepository` (AbstractFileSystem): folder tree, list or tiles with multiple
 * selection, search below the open folder, upload, preview, download, and rename, move, copy and delete
 * of files and folders - by mouse, keyboard, menu, clipboard and drag and drop. What the repository does
 * not support is not offered. `directory` only limits what is shown: the server has to protect
 * everything else.
 *
 * @example
 * const store = useMemo(() => createAfsFileStore(service, { uniqueFolders: false }), [service])
 * <AfsExplorer store={store} directory='/shared' rootLabel='Shared' />
 */
const AfsExplorer: React.FC<AfsExplorerProps> = (props) => {
  const { store, directory, readOnly = false, rootLabel = 'Files', locale, storageKey } = props
  const { preview = 'dialog', height = 480, showSearch = true, showViewSwitch = true } = props
  const { maxThumbnailSize = 2 * 1024 * 1024, canChange, columns } = props
  const label: string = props['aria-label'] ?? 'Files'
  const at = useCallback((p: string) => afsPath(directory, p), [directory])

  // ---------------------------------------------------------------- where we are
  const [ownPath, setOwnPath] = useState(afsPath(props.defaultPath))
  const path: string = props.path === undefined ? ownPath : afsPath(props.path)
  const pathRef = useRef(path)
  pathRef.current = path
  const [back, setBack] = useState<string[]>([])
  const [forward, setForward] = useState<string[]>([])
  const nameOf = (p: string): string => (p == '/' ? rootLabel : p.slice(p.lastIndexOf('/') + 1))
  const show = (next: string) => {
    setOwnPath(next)
    if (next != path) props.onPathChange?.(next)
    setSearch('')
  }
  const go = (next: string) => {
    if (next != path) {
      setBack([...back, path])
      setForward([])
    }
    show(next)
  }
  const goBack = () => {
    if (back.length == 0) return
    setForward([path, ...forward])
    setBack(back.slice(0, -1))
    show(back[back.length - 1])
  }
  const goForward = () => {
    if (forward.length == 0) return
    setBack([...back, path])
    setForward(forward.slice(1))
    show(forward[0])
  }

  // ---------------------------------------------------------------- content
  const tree = useFolders(store, directory)
  const { folders, load, refresh } = tree
  const expanded = useRef<string[]>([])
  const [capabilities, setCapabilities] = useState<AfsCapabilities>({})
  const [content, setContent] = useState<{ path: string; documents: AfsDocument[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let current = true
    setCapabilities({})
    store
      .getCapabilities()
      .then((c) => current && setCapabilities(c))
      // the list shows the problem
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [store])
  useEffect(() => setContent(null), [store, directory])
  // also with a collapsed tree
  useEffect(() => pathsTo(path).forEach((p) => void load(p)), [path, load])
  useEffect(() => {
    let current = true
    setLoading(true)
    setError(null)
    store
      .list(at(path))
      .then((documents) => current && setContent({ path, documents }))
      .catch((e) => current && setError(messageOf(e)))
      .finally(() => current && setLoading(false))
    return () => {
      current = false
    }
  }, [store, at, path, version])
  const reload = useCallback(() => {
    refresh(Array.from(new Set([...pathsTo(pathRef.current), ...expanded.current])))
    setVersion((v) => v + 1)
  }, [refresh])
  const changed = () => {
    reload()
    props.onChanged?.()
  }

  // ---------------------------------------------------------------- search
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<{ items: AfsItem[]; busy: boolean; more: boolean }>({
    items: [],
    busy: false,
    more: false,
  })
  const searching: boolean = !!search.trim()
  const searchInput = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!searching) return
    const controller = new AbortController()
    setResults((r) => ({ ...r, busy: true }))
    const timer = setTimeout(async () => {
      setResults({ items: [], busy: true, more: false })
      let more = false
      try {
        const operation: AfsOperation = { store, directory, signal: controller.signal }
        more = await searchItems(path, search, operation, (found) =>
          setResults((r) => ({ ...r, items: [...r.items, ...found] })),
        )
      } catch (e) {
        if (isAbortError(e)) return
        showToast({ level: 'danger', title: 'The search failed', message: messageOf(e) })
      }
      setResults((r) => ({ ...r, busy: false, more }))
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search, path, store, directory, version, searching])

  // ---------------------------------------------------------------- view and sorting
  const stored = useRef<{ view?: ExplorerView; sort?: ExplorerSort }>(
    storageKey ? loadJson(storageKey, {}) : {},
  )
  const [ownView, setOwnView] = useState<ExplorerView>(
    stored.current?.view ?? props.defaultView ?? 'list',
  )
  const view: ExplorerView = props.view ?? ownView
  const [sort, setSort] = useState<ExplorerSort>(
    stored.current?.sort ?? { key: 'name', descending: false },
  )
  useEffect(() => {
    if (storageKey) saveJson(storageKey, { view: ownView, sort })
  }, [storageKey, ownView, sort])

  const documents: AfsDocument[] = content?.path == path ? content.documents : []
  const folderNames: string[] = folders[path]?.names ?? []
  const items: AfsItem[] = useMemo(() => {
    const all: AfsItem[] = searching
      ? results.items
      : [
          ...folderNames.map((n) => folderItem(afsPath(path, n))),
          ...documents.map((d) => fileItem(path, d)),
        ]
    const column: DataTableColumn<AfsDocument> | undefined = columns?.find((c) => c.key == sort.key)
    const valueOf = (i: AfsItem): any => {
      if (sort.key == 'folder') return parentOf(i.path)
      if (sort.key == 'type') return typeText(i)
      if (i.kind == 'folder') return ''
      if (sort.key == 'size') return i.document.size ?? -1
      if (sort.key == 'modified') return toDate(i.document.modified)?.getTime() ?? 0
      return column ? (getColumnValue(column, i.document) ?? '') : ''
    }
    const compare = (a: any, b: any): number =>
      typeof a == 'string' && typeof b == 'string'
        ? a.localeCompare(b, locale, { numeric: true, sensitivity: 'base' })
        : Number(a) - Number(b)
    const direction: number = sort.descending ? -1 : 1
    return [...all].sort(
      (a, b) =>
        // folders are always above the files
        Number(b.kind == 'folder') - Number(a.kind == 'folder') ||
        (sort.key == 'name' ? 0 : direction * compare(valueOf(a), valueOf(b))) ||
        (sort.key == 'name' ? direction : 1) * compare(a.name, b.name),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching, results.items, folders, content, path, sort, locale, columns])

  // ---------------------------------------------------------------- selection
  const list = useRef<ExplorerListHandle>(null)
  const [selectedPaths, setSelectedPaths] = useState<string[]>([])
  useEffect(() => setSelectedPaths([]), [path, searching, store, directory])
  const selection: AfsItem[] = useMemo(() => {
    const paths = new Set(selectedPaths)
    return items.filter((i) => paths.has(i.path))
  }, [items, selectedPaths])
  const selected: string[] = useMemo(() => selection.map((i) => i.path), [selection])
  const selectedKey: string = selected.join('|')
  useEffect(() => {
    props.onSelectionChange?.(selection)
  }, [selectedKey])

  // ---------------------------------------------------------------- what is possible
  const can = (c: keyof AfsCapabilities): boolean => !!capabilities[c]
  const foldersWritable: boolean = !readOnly && folders[path]?.readOnly === false
  const canUpload: boolean = !readOnly && can('canCreateNewFile')
  const canMove: boolean = !readOnly && can('canUpdateAttributes')
  const canCopy: boolean = canUpload && can('canDownloadFileContent')
  const canDelete: boolean = !readOnly && can('canDeleteFile')
  const canDownload: boolean = can('canDownloadFileContent')
  const canReplace: boolean = canMove && canDelete
  const editable = (list: AfsItem[], allowed: boolean, foldersToo = allowed): boolean =>
    list.length > 0 &&
    list.every((i) =>
      i.kind == 'folder'
        ? i.path != '/' && foldersToo && foldersWritable
        : allowed && (canChange?.(i.document) ?? true),
    )
  const movable = (list: AfsItem[]) => editable(list, canMove)
  const deletable = (list: AfsItem[]) => editable(list, canDelete)
  const copyable = (list: AfsItem[]): boolean =>
    canCopy && list.length > 0 && list.every((i) => i.kind == 'file' || foldersWritable)

  // ---------------------------------------------------------------- operations
  const [job, setJob] = useState<Job | null>(null)
  const running = useRef<AbortController | null>(null)
  const [failures, setFailures] = useState<{ title: string; result: AfsOperationResult } | null>(
    null,
  )
  const [conflict, setConflict] = useState<{
    conflict: AfsConflict
    answer: (answer: AfsConflictAnswer | null, forAll: boolean) => void
  } | null>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      running.current?.abort()
    }
  }, [])
  /** asks once per conflict, or once for all */
  const createResolver = () => {
    let forAll: AfsConflictAnswer | null = null
    return (c: AfsConflict): Promise<AfsConflictAnswer | null> => {
      if (forAll) return Promise.resolve(forAll)
      return new Promise((resolve) =>
        setConflict({
          conflict: c,
          answer: (answer, all) => {
            if (all) forAll = answer
            setConflict(null)
            resolve(answer)
          },
        }),
      )
    }
  }
  const run = async (
    title: string,
    work: (o: AfsOperation) => Promise<AfsOperationResult | null>,
    success?: (result: AfsOperationResult) => string,
  ): Promise<AfsOperationResult | null> => {
    if (running.current) {
      showToast({ level: 'warning', message: 'Another operation is still running' })
      return null
    }
    const controller = new AbortController()
    running.current = controller
    setJob({ title, done: 0, total: 0, name: '', cancel: () => controller.abort() })
    let result: AfsOperationResult | null = null
    try {
      result = await work({
        store,
        directory,
        canChange,
        signal: controller.signal,
        resolve: createResolver(),
        onProgress: (done, total, name) =>
          mounted.current && setJob((j) => j && { ...j, done, total, name }),
      })
    } catch (e) {
      if (!isAbortError(e))
        showToast({ level: 'danger', title: `${title} failed`, message: messageOf(e) })
    }
    running.current = null
    if (!mounted.current) return result
    setJob(null)
    if (!result) return null
    if (result.failed.length > 0) setFailures({ title, result })
    else if (result.cancelled)
      showToast({ level: 'warning', message: `Cancelled, ${filesText(result.done)} done before` })
    else if (success && (result.done > 0 || result.skipped == 0))
      showToast({ level: 'success', message: success(result) })
    changed()
    return result
  }
  /** the open folder may be inside something that has a new place */
  const follow = (from: string, to: string | null) => {
    const current: string = pathRef.current
    if (!isSameOrBelow(current, from)) return
    show(to === null ? parentOf(from) : afsPath(to, current.slice(from.length)))
    setBack([])
    setForward([])
  }
  const whatOf = (list: AfsItem[]): string =>
    list.length == 1 ? `"${list[0].name}"` : `${list.length} items`

  const transfer = async (list: AfsItem[], target: string, mode: Mode) => {
    const result = await run(
      `${mode == 'move' ? 'Moving' : 'Copying'} ${whatOf(list)}`,
      (o) => transferItems(list, target, mode, o),
      () => `${whatOf(list)} ${mode == 'move' ? 'moved' : 'copied'} to ${nameOf(target)}`,
    )
    if (mode == 'move' && result && !result.cancelled && result.failed.length == 0)
      list.forEach((i) => {
        if (i.kind == 'folder' && result.skipped == 0) follow(i.path, afsPath(target, i.name))
      })
  }
  const remove = async (list: AfsItem[]) => {
    let removed = false
    await run(`Deleting ${whatOf(list)}`, async (o) => {
      const scan: AfsScan = await scanItems(list, o)
      const inside: string = [
        scan.files.length > 0 && filesText(scan.files.length),
        scan.folders.length > 0 && countText(scan.folders.length, 'folder'),
      ]
        .filter(Boolean)
        .join(' and ')
      const ok: boolean = await confirmDialog({
        title: `Delete ${whatOf(list)}?`,
        message:
          list.length == 1 && list[0].kind == 'file'
            ? 'The file cannot be restored.'
            : `${inside} will be deleted. This cannot be undone.`,
        confirmLabel: 'Delete',
        danger: true,
      })
      if (!ok || o.signal?.aborted) return null
      removed = true
      return deleteScan(scan, o)
    }).then((result) => {
      if (removed && result && !result.cancelled && result.failed.length == 0)
        list.forEach((i) => i.kind == 'folder' && follow(i.path, null))
    })
    focusList()
  }
  const rename = async (item: AfsItem, name: string) => {
    if (item.kind == 'file') {
      await store.rename(item.document.key!, name)
      changed()
    } else {
      const result = await run(`Renaming ${whatOf([item])}`, (o) =>
        transferItems([item], parentOf(item.path), 'move', o, name),
      )
      if (!result || result.cancelled || result.failed.length > 0) return
      follow(item.path, afsPath(parentOf(item.path), name))
    }
    setSelectedPaths([afsPath(parentOf(item.path), name)])
  }
  const createFolder = async (parent: string, name: string) => {
    await store.createFolder(afsPath(directory, parent, name))
    changed()
    if (parent == path) setSelectedPaths([afsPath(parent, name)])
  }
  const download = async (list: AfsItem[]) => {
    for (const i of list) {
      if (i.kind == 'file') await downloadDocument(i.document, (d, o) => store.download(d.key!, o))
    }
  }
  const focusList = () => setTimeout(() => mounted.current && list.current?.focus(), 0)

  // ---------------------------------------------------------------- upload
  const rules: FileRules = {
    accept: props.accept,
    maxSize: props.maxSize,
    check: props.check,
    // the user is asked
    duplicates: 'allow',
  }
  const uploaded = useRef<ReturnType<typeof setTimeout>>()
  const changedRef = useRef(changed)
  changedRef.current = changed
  useEffect(() => () => clearTimeout(uploaded.current), [])
  const upload = useFileUpload({
    ...rules,
    parallel: props.parallel,
    keepDone: false,
    upload: async (file: File, task: FileUploadTask) => {
      const target = task.context as UploadTarget
      const put = () =>
        store.upload(file, {
          signal: task.signal,
          onProgress: task.onProgress,
          fileName: target.name,
          contentType: file.type,
          directory: at(target.folder),
        })
      if (target.replaced) await replaceFile(store, target.replaced, put)
      else await put()
    },
    onUploaded: () => {
      // many small files: one refresh for all that finish in this time
      uploaded.current ??= setTimeout(() => {
        uploaded.current = undefined
        changedRef.current()
      }, 250)
    },
  })
  const uploadFolder = useRef('/')
  const fileInput = useRef<HTMLInputElement>(null)
  const chooseFiles = (folder: string) => {
    uploadFolder.current = folder
    fileInput.current?.click()
  }
  const addFiles = async (files: File[], folder: string) => {
    if (!canUpload || files.length == 0) return
    let existing: AfsDocument[]
    try {
      existing = await store.list(at(folder))
    } catch (e) {
      showToast({ level: 'danger', title: 'The upload is not possible', message: messageOf(e) })
      return
    }
    const names: string[] = [
      ...existing.map((d) => d.name),
      // on their way
      ...upload.items
        .filter((i) => (i.context as UploadTarget)?.folder == folder)
        .map((i) => (i.context as UploadTarget).name),
    ]
    const resolve = createResolver()
    for (const file of files) {
      const target: UploadTarget = { folder, name: file.name }
      const taken: boolean = names.some((n) => sameName(n, file.name))
      if (taken && !checkFile(file, rules)) {
        const found = existing.find((d) => sameName(d.name, file.name))
        const answer: AfsConflictAnswer | null = found
          ? await resolve({
              name: file.name,
              folder,
              source: { size: file.size, modified: new Date(file.lastModified) },
              existing: found,
            })
          : 'keepBoth'
        if (!answer) return
        if (answer == 'skip') continue
        if (answer == 'replace') target.replaced = found
        else target.name = uniqueFileName(file.name, names)
      }
      names.push(target.name)
      upload.add([file], target)
    }
  }

  // ---------------------------------------------------------------- clipboard
  const [clipboard, setClipboard] = useState<{ items: AfsItem[]; mode: Mode } | null>(null)
  const cut: string[] = clipboard?.mode == 'move' ? clipboard.items.map((i) => i.path) : []
  const paste = (target: string) => {
    if (!clipboard || !canDrop(clipboard.items, target, clipboard.mode)) return
    if (clipboard.mode == 'move') setClipboard(null)
    void transfer(clipboard.items, target, clipboard.mode)
  }
  const copyPaths = async (list: AfsItem[]) => {
    const text: string = list.map((i) => at(i.path)).join('\n')
    if (await copyToClipboard(text)) showToast({ level: 'success', message: 'Path copied' })
  }

  // ---------------------------------------------------------------- drag and drop
  const dragged = useRef<AfsItem[] | null>(null)
  const [target, setTarget] = useState<string | null>(null)
  const canDrop = (list: AfsItem[], to: string, mode: Mode): boolean =>
    !list.some((i) => i.kind == 'folder' && isSameOrBelow(to, i.path)) &&
    (mode == 'copy' ? copyable(list) : movable(list) && list.some((i) => parentOf(i.path) != to))
  const startDrag = (e: React.DragEvent, list: AfsItem[]) => {
    if (!movable(list) && !copyable(list)) return e.preventDefault()
    dragged.current = list
    e.dataTransfer.effectAllowed = 'copyMove'
    e.dataTransfer.setData('text/plain', list.map((i) => i.name).join('\n'))
  }
  const endDrag = () => {
    dragged.current = null
    setTarget(null)
  }
  const dropFolder = (e: React.DragEvent): string => {
    const element = (e.target as HTMLElement).closest?.<HTMLElement>(
      '[data-tree-id],[data-folder-path]',
    )
    return element?.dataset.treeId ?? element?.dataset.folderPath ?? path
  }
  const onDragOver = (e: React.DragEvent) => {
    const folder: string = dropFolder(e)
    const mode: Mode = e.ctrlKey ? 'copy' : 'move'
    const external: boolean = Array.from(e.dataTransfer.types ?? []).includes('Files')
    if (dragged.current ? canDrop(dragged.current, folder, mode) : external && canUpload) {
      e.preventDefault()
      e.dataTransfer.dropEffect = dragged.current && mode == 'move' ? 'move' : 'copy'
      setTarget(folder)
    } else {
      // otherwise the browser opens the file and leaves the page
      if (external) {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'none'
      }
      setTarget(null)
    }
  }
  const onDrop = (e: React.DragEvent) => {
    const list: AfsItem[] | null = dragged.current
    const folder: string = dropFolder(e)
    const mode: Mode = e.ctrlKey ? 'copy' : 'move'
    endDrag()
    if (list) {
      e.preventDefault()
      if (canDrop(list, folder, mode)) void transfer(list, folder, mode)
    } else if (Array.from(e.dataTransfer.types ?? []).includes('Files')) {
      e.preventDefault()
      const { files, folders: count } = filesOfDrop(e.dataTransfer)
      if (count > 0)
        showToast({ level: 'warning', message: 'Folders cannot be uploaded, only the files' })
      void addFiles(files, folder)
    }
  }

  // ---------------------------------------------------------------- preview
  const [openId, setOpenId] = useState<string | null>(null)
  useEffect(() => setOpenId(null), [path, store, directory])
  const shownFiles: AfsDocument[] = useMemo(
    () => items.flatMap((i) => (i.kind == 'file' ? [i.document] : [])),
    [items],
  )
  const loadContent = useCallback((d: AfsDocument, o: any) => store.download(d.key!, o), [store])
  // the open panel follows the selection
  useEffect(() => {
    if (preview == 'panel' && openId && selection.length == 1 && selection[0].kind == 'file')
      setOpenId(selection[0].document.id)
  }, [selectedKey])
  const open = (item: AfsItem) => {
    if (item.kind == 'folder') go(item.path)
    else if (!canDownload) return
    else if (preview == 'none') void download([item])
    else {
      setSelectedPaths([item.path])
      setOpenId(item.document.id)
    }
  }
  const panelOpen: boolean = preview == 'panel' && shownFiles.some((d) => d.id == openId)

  // ---------------------------------------------------------------- dialogs and menus
  const [creating, setCreating] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<AfsItem | null>(null)
  const [sending, setSending] = useState<{ items: AfsItem[]; mode: Mode } | null>(null)
  const [menu, setMenu] = useState<ContextMenuState | null>(null)
  const [editingPath, setEditingPath] = useState<string | null>(null)

  const menuOf = (list: AfsItem[]): MenuItem[] => {
    const single: AfsItem | null = list.length == 1 ? list[0] : null
    const files: AfsItem[] = list.filter((i) => i.kind == 'file')
    const entries: (MenuItem | false)[] = [
      !!single &&
        (single.kind == 'folder' || canDownload) && {
          label: 'Open',
          hint: 'Enter',
          icon: <Icon name={single.kind == 'folder' ? 'folder-open' : 'eye'} />,
          onClick: () => open(single),
        },
      files.length > 0 &&
        canDownload && {
          label: 'Download',
          icon: <Icon name='download' />,
          onClick: () => void download(files),
        },
      searching &&
        !!single && {
          label: 'Open containing folder',
          icon: <Icon name='folder-open' />,
          onClick: () => go(parentOf(single.path)),
        },
      ...(single?.kind == 'file' ? (props.actions?.(single.document) ?? []) : []),
      movable(list) && {
        label: 'Cut',
        hint: 'Ctrl+X',
        separatorBefore: true,
        onClick: () => setClipboard({ items: list, mode: 'move' }),
      },
      copyable(list) && {
        label: 'Copy',
        hint: 'Ctrl+C',
        icon: <Icon name='copy' />,
        separatorBefore: !movable(list),
        onClick: () => setClipboard({ items: list, mode: 'copy' }),
      },
      single?.kind == 'folder' &&
        !!clipboard && {
          label: 'Paste into',
          icon: <Icon name='clipboard' />,
          disabled: !canDrop(clipboard.items, single.path, clipboard.mode),
          onClick: () => paste(single.path),
        },
      movable(list) && {
        label: 'Move to…',
        icon: <Icon name='folder-symlink' />,
        onClick: () => setSending({ items: list, mode: 'move' }),
      },
      copyable(list) && {
        label: 'Copy to…',
        onClick: () => setSending({ items: list, mode: 'copy' }),
      },
      { label: 'Copy path', hint: 'Ctrl+Shift+C', onClick: () => void copyPaths(list) },
      !!single &&
        movable(list) && {
          label: 'Rename',
          hint: 'F2',
          icon: <Icon name='pencil' />,
          separatorBefore: true,
          onClick: () => setRenaming(single),
        },
      deletable(list) && {
        label: 'Delete',
        hint: 'Del',
        icon: <Icon name='trash-2' />,
        danger: true,
        separatorBefore: true,
        onClick: () => void remove(list),
      },
    ]
    return entries
      .filter((e): e is MenuItem => !!e)
      .map((e, i) => (i == 0 ? { ...e, separatorBefore: false } : e))
  }
  const folderEntries = (folder: string): MenuItem[] => [
    ...(foldersWritable
      ? [
          {
            label: 'New folder',
            icon: <Icon name='plus' />,
            onClick: () => setCreating(folder),
          },
        ]
      : []),
    ...(canUpload
      ? [
          {
            label: 'Upload files…',
            icon: <Icon name='upload' />,
            onClick: () => chooseFiles(folder),
          },
        ]
      : []),
  ]
  const menuOfFolder = (folder: string): MenuItem[] => [
    ...folderEntries(folder),
    ...(clipboard
      ? [
          {
            label: 'Paste',
            hint: 'Ctrl+V',
            icon: <Icon name='clipboard' />,
            disabled: !canDrop(clipboard.items, folder, clipboard.mode),
            onClick: () => paste(folder),
          },
        ]
      : []),
    {
      label: 'Select all',
      hint: 'Ctrl+A',
      icon: <Icon name='list-checks' />,
      disabled: items.length == 0,
      onClick: () => setSelectedPaths(items.map((i) => i.path)),
    },
    { label: 'Refresh', hint: 'F5', icon: <Icon name='refresh-cw' />, onClick: reload },
  ]
  const openItemMenu = (item: AfsItem | null, x: number, y: number) => {
    if (!item) return setMenu({ x, y, items: menuOfFolder(path) })
    const inside: boolean = selected.includes(item.path)
    if (!inside) setSelectedPaths([item.path])
    setMenu({ x, y, items: menuOf(inside ? selection : [item]) })
  }

  // ---------------------------------------------------------------- keyboard
  /** the folder with the focus in the tree, otherwise the selection */
  const acting = (e: { target: EventTarget }): AfsItem[] => {
    const element = (e.target as HTMLElement).closest?.<HTMLElement>('[data-tree-id]')
    const id: string | undefined = element?.dataset.treeId
    if (id) return id == '/' ? [] : [folderItem(id)]
    return selection
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const ctrl: boolean = e.ctrlKey || e.metaKey
    const key: string = e.key.toLowerCase()
    let handled = true
    if (e.altKey && key == 'arrowleft') goBack()
    else if (e.altKey && key == 'arrowright') goForward()
    else if (e.altKey && key == 'arrowup') go(parentOf(path))
    else if (key == 'f5') reload()
    else if (ctrl && key == 'f' && showSearch) searchInput.current?.querySelector('input')?.focus()
    else if (ctrl && key == 'l') setEditingPath(at(path))
    else if (isInput(e.target) || e.altKey) handled = false
    else if (ctrl && key == 'a') setSelectedPaths(items.map((i) => i.path))
    else if (ctrl && e.shiftKey && key == 'c' && selection.length > 0) void copyPaths(selection)
    else if (key == 'delete' && deletable(acting(e))) void remove(acting(e))
    else if (key == 'f2' && acting(e).length == 1 && movable(acting(e))) setRenaming(acting(e)[0])
    else if (key == 'backspace') go(parentOf(path))
    else if (key == 'escape' && (clipboard || selected.length > 0)) {
      setClipboard(null)
      setSelectedPaths([])
    } else handled = false
    if (handled) {
      e.preventDefault()
      e.stopPropagation()
    }
  }
  /** Ctrl+C and Ctrl+X; a marked text is copied as usual */
  const onCopy = (e: React.ClipboardEvent, mode: Mode) => {
    const list: AfsItem[] = acting(e)
    if (isInput(e.target) || window.getSelection()?.toString()) return
    if (mode == 'move' ? !movable(list) : !copyable(list)) return
    e.preventDefault()
    e.clipboardData?.setData('text/plain', list.map((i) => at(i.path)).join('\n'))
    setClipboard({ items: list, mode })
  }
  const onPaste = (e: React.ClipboardEvent) => {
    if (isInput(e.target)) return
    const files: File[] = Array.from(e.clipboardData?.files ?? [])
    if (files.length == 0 && !clipboard) return
    e.preventDefault()
    // files of another program (e.g. a screenshot) are newer than what was copied here
    if (files.length > 0) void addFiles(files, path)
    else paste(path)
  }
  const openPath = async (text: string) => {
    const base: string = at('/')
    const wanted: string = afsPath(text)
    // with or without the start folder
    const next: string =
      base != '/' && isSameOrBelow(wanted, base) ? afsPath(wanted.slice(base.length)) : wanted
    setEditingPath(null)
    try {
      const { names } = await store.folders(at(parentOf(next)))
      const name = names.find((n) => sameName(n, next.slice(next.lastIndexOf('/') + 1)))
      if (next == '/' || name) return go(next == '/' ? '/' : afsPath(parentOf(next), name))
    } catch {
      // the same message
    }
    showToast({ level: 'warning', message: `The folder ${next} does not exist` })
  }

  // ---------------------------------------------------------------- render
  const failure: string | undefined = error ?? tree.errors[path]
  const busy: boolean = loading || (searching && results.busy)
  const selectedSize: number = selection.reduce(
    (sum, i) => sum + (i.kind == 'file' ? (i.document.size ?? 0) : 0),
    0,
  )
  const count: string = searching
    ? `${items.length}${results.more ? '+' : ''} found${results.busy ? ' …' : ''}`
    : [
        folderNames.length > 0 && countText(folderNames.length, 'folder'),
        filesText(documents.length),
      ]
        .filter(Boolean)
        .join(', ')
  const selectionText: string =
    selection.length == 0
      ? ''
      : `${selection.length} selected` +
        (selectedSize > 0 ? ` (${formatFileSize(selectedSize, locale)})` : '')
  const empty: React.ReactNode = failure ? (
    <EmptyState
      kind='error'
      title='The folder could not be loaded'
      description={failure}
      actions={
        <Button size='small' onClick={reload}>
          Try again
        </Button>
      }
    />
  ) : searching ? (
    results.busy ? (
      <Skeleton variant='text' lines={4} />
    ) : (
      <EmptyState kind='search' title={`Nothing found below ${nameOf(path)}`} />
    )
  ) : loading || !folders[path] ? (
    <Skeleton variant='text' lines={4} />
  ) : (
    <EmptyState
      kind='empty'
      title={props.emptyTitle ?? 'This folder is empty'}
      description={
        canUpload
          ? ['Drop files here or choose them.', describeRules(rules, locale)]
              .filter(Boolean)
              .join(' ')
          : undefined
      }
      actions={
        canUpload ? (
          <Button size='small' onClick={() => chooseFiles(path)}>
            Choose files
          </Button>
        ) : undefined
      }
    />
  )
  const renamed: string[] = renaming
    ? (parentOf(renaming.path) == path && !searching
        ? items.map((i) => i.name)
        : (folders[parentOf(renaming.path)]?.names ?? [])
      ).filter((n) => n != renaming.name)
    : []
  const extension: string = renaming?.kind == 'file' ? fileExtension(renaming.name) : ''

  return (
    <>
      <div
        role='region'
        aria-label={label}
        className={cx(
          'flex min-w-0 flex-col overflow-hidden rounded-panel border border-border bg-surface',
          props.className,
        )}
        style={{ height }}
        onKeyDown={onKeyDown}
        onCopy={(e) => onCopy(e, 'copy')}
        onCut={(e) => onCopy(e, 'move')}
        onPaste={onPaste}
        onDragOver={onDragOver}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setTarget(null)
        }}
        onDrop={onDrop}
      >
        <div className='flex min-w-0 flex-wrap items-center gap-2 border-b border-border px-2 py-1.5'>
          <div className='flex'>
            <IconButton
              size='small'
              icon={<Icon name='arrow-left' />}
              label='Back (Alt+Left)'
              disabled={back.length == 0}
              onClick={goBack}
            />
            <IconButton
              size='small'
              icon={<Icon name='arrow-right' />}
              label='Forward (Alt+Right)'
              disabled={forward.length == 0}
              onClick={goForward}
            />
            <IconButton
              size='small'
              icon={<Icon name='arrow-up' />}
              label='Up (Alt+Up)'
              disabled={path == '/'}
              onClick={() => go(parentOf(path))}
            />
            <IconButton
              size='small'
              icon={<Icon name='refresh-cw' />}
              label='Refresh (F5)'
              onClick={reload}
            />
          </div>
          {editingPath === null ? (
            <div className='flex min-w-40 flex-1 items-center gap-1'>
              <Breadcrumb
                aria-label='Folder'
                items={pathsTo(path).map((p) => ({
                  id: p,
                  label: nameOf(p),
                  onClick: () => go(p),
                }))}
              />
              <IconButton
                size='small'
                icon={<Icon name='pencil' />}
                label='Enter a path (Ctrl+L)'
                onClick={() => setEditingPath(at(path))}
              />
            </div>
          ) : (
            <TextInput
              size='small'
              autoFocus
              aria-label='Path'
              className='min-w-40 flex-1'
              value={editingPath}
              onChange={setEditingPath}
              onFocus={(e) => e.target.select()}
              onBlur={() => setEditingPath(null)}
              onKeyDown={(e) => {
                if (e.key == 'Enter') void openPath(editingPath)
                else if (e.key == 'Escape') setEditingPath(null)
              }}
            />
          )}
          {showSearch && (
            <div
              ref={searchInput}
              className='w-52'
              onKeyDown={(e) => {
                if (e.key == 'Escape') (setSearch(''), list.current?.focus())
                else if (e.key == 'ArrowDown') (e.preventDefault(), list.current?.focus())
              }}
            >
              <SearchInput
                size='small'
                aria-label={`Search in ${nameOf(path)}`}
                placeholder={`Search in ${nameOf(path)}`}
                className='w-full'
                value={search}
                onChange={setSearch}
              />
            </div>
          )}
          {showViewSwitch && (
            <div role='group' aria-label='View' className='flex'>
              {(['list', 'tiles'] as ExplorerView[]).map((v) => (
                <IconButton
                  key={v}
                  size='small'
                  icon={<Icon name={v == 'list' ? 'list' : 'layout-grid'} />}
                  label={v == 'list' ? 'List' : 'Tiles'}
                  pressed={view == v}
                  onClick={() => {
                    setOwnView(v)
                    props.onViewChange?.(v)
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <div
          role='toolbar'
          aria-label='Actions'
          className='flex min-w-0 flex-wrap items-center gap-1 border-b border-border px-2 py-1 empty:hidden'
        >
          {canUpload && (
            <Button
              size='small'
              variant='subtle'
              icon={<Icon name='upload' />}
              title={describeRules(rules, locale) || undefined}
              onClick={() => chooseFiles(path)}
            >
              Upload
            </Button>
          )}
          {foldersWritable && (
            <Button
              size='small'
              variant='subtle'
              icon={<Icon name='plus' />}
              onClick={() => setCreating(path)}
            >
              New folder
            </Button>
          )}
          {canDownload && (
            <Button
              size='small'
              variant='subtle'
              icon={<Icon name='download' />}
              disabled={!selection.some((i) => i.kind == 'file')}
              onClick={() => void download(selection)}
            >
              Download
            </Button>
          )}
          {canMove && (
            <Button
              size='small'
              variant='subtle'
              icon={<Icon name='folder-symlink' />}
              disabled={!movable(selection)}
              onClick={() => setSending({ items: selection, mode: 'move' })}
            >
              Move
            </Button>
          )}
          {canCopy && (
            <Button
              size='small'
              variant='subtle'
              icon={<Icon name='copy' />}
              disabled={!copyable(selection)}
              onClick={() => setSending({ items: selection, mode: 'copy' })}
            >
              Copy
            </Button>
          )}
          {canMove && (
            <Button
              size='small'
              variant='subtle'
              icon={<Icon name='pencil' />}
              disabled={selection.length != 1 || !movable(selection)}
              onClick={() => setRenaming(selection[0])}
            >
              Rename
            </Button>
          )}
          {canDelete && (
            <Button
              size='small'
              variant='subtle'
              icon={<Icon name='trash-2' />}
              disabled={!deletable(selection)}
              onClick={() => void remove(selection)}
            >
              Delete
            </Button>
          )}
        </div>
        <SplitPane
          className='min-h-0 flex-1'
          defaultSize={220}
          minSize={140}
          collapsible
          collapsedLabel='Folders'
          aria-label='Resize folders'
          storageKey={storageKey && `${storageKey}.folders`}
          primaryClassName='p-2'
          secondaryClassName='flex overflow-hidden'
        >
          <FolderTree
            aria-label='Folders'
            tree={tree}
            rootLabel={rootLabel}
            value={path}
            reveal={path}
            target={target}
            cut={cut}
            onSelect={go}
            onExpandedChange={(e) => (expanded.current = e)}
            onDragStart={(e, p) => startDrag(e, [folderItem(p)])}
            onDragEnd={endDrag}
            onContextMenu={(e, p) => {
              e.preventDefault()
              setMenu({
                x: e.clientX,
                y: e.clientY,
                items:
                  p == '/'
                    ? menuOfFolder('/').filter((i) => i.label != 'Select all')
                    : [
                        ...menuOf([folderItem(p)]),
                        ...folderEntries(p).map((i, index) => ({
                          ...i,
                          separatorBefore: index == 0,
                        })),
                      ],
              })
            }}
          />
          <div
            className={cx(
              'flex min-h-0 min-w-0 flex-1',
              target == path && 'outline-2 -outline-offset-2 outline-primary',
            )}
          >
            <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
              {failure && items.length > 0 && (
                <Alert level='danger' title='The folder could not be loaded'>
                  {failure}
                </Alert>
              )}
              <ExplorerList
                ref={list}
                aria-label={searching ? 'Search results' : `Content of ${nameOf(path)}`}
                items={items}
                view={view}
                sort={sort}
                onSort={(key) =>
                  setSort((s) => ({ key, descending: s.key == key && !s.descending }))
                }
                selected={selected}
                onSelect={setSelectedPaths}
                onOpen={open}
                onMenu={openItemMenu}
                onDragStart={
                  canMove || canCopy
                    ? (e, item) => {
                        if (selected.includes(item.path)) return startDrag(e, selection)
                        setSelectedPaths([item.path])
                        startDrag(e, [item])
                      }
                    : undefined
                }
                onDragEnd={endDrag}
                cut={cut}
                target={target == path ? null : target}
                folderLabel={searching ? (p) => pathsTo(p).map(nameOf).join(' / ') : undefined}
                loadThumbnail={
                  maxThumbnailSize > 0 && (canDownload || can('canLoadThumnails'))
                    ? async (d) => {
                        if (can('canLoadThumnails')) return store.thumbnail(d.key!, 256)
                        return fileKindOf(d.name, d.contentType) == 'image' &&
                          (d.size ?? Infinity) <= maxThumbnailSize
                          ? store.download(d.key!)
                          : null
                      }
                    : undefined
                }
                columns={columns}
                busy={busy && items.length > 0}
                empty={empty}
                locale={locale}
              />
            </div>
            {canDownload && preview != 'none' && (
              <div
                className={
                  panelOpen
                    ? 'min-h-0 w-1/2 shrink-0 overflow-auto border-l border-border p-2'
                    : undefined
                }
              >
                <FilePreview<AfsAttributes>
                  mode={preview == 'panel' ? 'panel' : 'dialog'}
                  documents={shownFiles}
                  documentId={openId}
                  onChange={(id) => {
                    setOpenId(id)
                    const shown = items.find((i) => i.kind == 'file' && i.document.id == id)
                    if (shown) setSelectedPaths([shown.path])
                    else focusList()
                  }}
                  loadContent={loadContent}
                  renderPreview={props.renderPreview}
                />
              </div>
            )}
          </div>
        </SplitPane>
        {upload.items.length > 0 && (
          <FileUploadList upload={upload} className='max-h-40 overflow-auto p-2' />
        )}
        <div className='flex min-h-8 min-w-0 items-center gap-3 border-t border-border px-3 py-1 text-xs text-fg-muted'>
          <span className='shrink-0'>{count}</span>
          <span role='status' className='shrink-0'>
            {selectionText}
          </span>
          {clipboard && !job && (
            <span className='truncate'>
              {whatOf(clipboard.items)} {clipboard.mode == 'move' ? 'cut' : 'copied'}
            </span>
          )}
          {job && (
            <div className='ml-auto flex min-w-0 items-center gap-2'>
              <span className='truncate'>
                {job.title}
                {job.total > 0 && ` · ${job.done} of ${job.total}`}
              </span>
              <ProgressBar
                size='small'
                className='w-28 shrink-0'
                aria-label={job.title}
                value={job.total > 0 ? job.done : undefined}
                max={Math.max(1, job.total)}
              />
              <Button size='small' variant='subtle' onClick={job.cancel}>
                Cancel
              </Button>
            </div>
          )}
        </div>
        <input
          ref={fileInput}
          type='file'
          hidden
          multiple
          data-testid='file-input'
          accept={props.accept}
          disabled={!canUpload}
          onChange={(e) => {
            const files: File[] = Array.from(e.target.files ?? [])
            // the same file can be chosen again
            e.target.value = ''
            void addFiles(files, uploadFolder.current)
          }}
        />
      </div>
      {/* outside: the keys of a dialog must not reach the explorer */}
      {menu && <ContextMenu {...menu} label={`Menu of ${label}`} onClose={() => setMenu(null)} />}
      {creating !== null && (
        <NameDialog
          title={creating == path ? 'New folder' : `New folder in ${nameOf(creating)}`}
          action='Create'
          others={creating == path && !searching ? items.map((i) => i.name) : []}
          onSave={(name) => createFolder(creating, name)}
          onClose={() => setCreating(null)}
        />
      )}
      {renaming && (
        <NameDialog
          title={`Rename ${renaming.kind}`}
          action='Rename'
          initial={renaming.name}
          suffix={extension ? renaming.name.slice(-extension.length - 1) : ''}
          others={renamed}
          onSave={(name) => rename(renaming, name)}
          onClose={() => setRenaming(null)}
        />
      )}
      {sending && (
        <TargetDialog
          items={sending.items}
          mode={sending.mode}
          from={path}
          tree={tree}
          rootLabel={rootLabel}
          onChoose={(to) => void transfer(sending.items, to, sending.mode)}
          onClose={() => setSending(null)}
        />
      )}
      {conflict && (
        <ConflictDialog
          key={conflict.conflict.folder + '/' + conflict.conflict.name}
          conflict={conflict.conflict}
          folderName={nameOf(conflict.conflict.folder)}
          canReplace={canReplace && canChange?.(conflict.conflict.existing) !== false}
          locale={locale}
          onAnswer={conflict.answer}
        />
      )}
      {failures && (
        <FailuresDialog
          title={failures.title}
          result={failures.result}
          onClose={() => setFailures(null)}
        />
      )}
    </>
  )
}

const countText = (n: number, word: string): string => `${n} ${word}${n == 1 ? '' : 's'}`
const filesText = (n: number): string => countText(n, 'file')

export default AfsExplorer
