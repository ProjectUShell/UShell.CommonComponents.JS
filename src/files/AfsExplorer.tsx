import React, { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import Alert from '../controls/Alert'
import Breadcrumb from '../controls/Breadcrumb'
import Button from '../controls/Button'
import confirmDialog from '../controls/confirmDialog'
import Dialog from '../controls/Dialog'
import FormField from '../controls/FormField'
import IconButton from '../controls/IconButton'
import Spinner from '../controls/Spinner'
import SplitPane from '../controls/SplitPane'
import TextInput from '../controls/TextInput'
import { showToast } from '../controls/Toast'
import TreeView, { TreeItem } from '../controls/TreeView'
import { cx } from '../controls/controlStyles'
import { AfsAttributes, AfsCapabilities, AfsFileStore, afsPath } from './afsFileStore'
import AfsDocuments, { AfsDocumentsProps } from './AfsDocuments'
import { DocumentInfo, fileNameError } from './fileModel'

export interface AfsExplorerProps extends Omit<
  AfsDocumentsProps,
  'directory' | 'reloadKey' | 'onDragStart' | 'onDragEnd'
> {
  /** the folder the user starts in and cannot leave (default: the root of the store) */
  directory?: string
  /** name of the start folder (default "Files") */
  rootLabel?: string
  /** the open folder, relative to `directory`, e.g. `/2026/invoices` */
  path?: string
  defaultPath?: string
  onPathChange?: (path: string) => void
  /** height of the explorer (default 480) */
  height?: number | string
}

type Document = DocumentInfo<AfsAttributes>

/** the loaded subfolders of a folder */
interface Folder {
  names: string[]
  readOnly: boolean
}

const parentOf = (path: string): string => path.slice(0, path.lastIndexOf('/')) || '/'
/** the folder itself and everything above, from the root */
const pathsTo = (path: string): string[] =>
  path == '/' ? ['/'] : [...pathsTo(parentOf(path)), path]
const messageOf = (e: any): string => String(e?.message ?? e)

/** subfolders by path, loaded when they are needed */
function useFolders(store: AfsFileStore, directory?: string) {
  const [folders, setFolders] = useState<{ [path: string]: Folder }>({})
  const [loading, setLoading] = useState<string[]>([])
  const [errors, setErrors] = useState<{ [path: string]: string }>({})
  const known = useRef(new Set<string>())
  // answers for another store or start folder are ignored
  const source = useRef({})

  const load = useCallback(
    async (path: string, again = false) => {
      if (known.current.has(path) && !again) return
      known.current.add(path)
      const current = source.current
      setLoading((l) => [...l, path])
      try {
        const folder: Folder = await store.folders(afsPath(directory, path))
        if (current !== source.current) return
        setFolders((f) => ({ ...f, [path]: folder }))
        setErrors(({ [path]: _, ...others }) => others)
      } catch (e) {
        if (current !== source.current) return
        // the next time it is needed it is tried again
        known.current.delete(path)
        setErrors((o) => ({ ...o, [path]: messageOf(e) }))
      }
      setLoading((l) => l.filter((p) => p != path))
    },
    [store, directory],
  )
  useEffect(
    () => () => {
      source.current = {}
      known.current.clear()
      setFolders({})
      setLoading([])
      setErrors({})
    },
    [store, directory],
  )
  /** loads the given folders again, all others when they are needed */
  const refresh = (paths: string[]) => {
    known.current = new Set(paths)
    setFolders((f) => Object.fromEntries(Object.entries(f).filter(([p]) => paths.includes(p))))
    paths.forEach((p) => void load(p, true))
  }
  return { folders, loading, errors, load, refresh }
}
type Folders = ReturnType<typeof useFolders>

const FolderTree: React.FC<{
  tree: Folders
  rootLabel: string
  value: string | null
  onSelect: (path: string) => void
  /** these are open as soon as the value changes */
  reveal: string
  /** a file is dragged over this folder */
  target?: string | null
  'aria-label': string
}> = ({ tree, rootLabel, value, onSelect, reveal, target, ...props }) => {
  const [expanded, setExpanded] = useState<string[]>([])
  const { load } = tree
  useEffect(() => {
    const above: string[] = pathsTo(reveal).slice(0, -1)
    setExpanded((e) => Array.from(new Set([...e, '/', ...above])))
    pathsTo(reveal).forEach((p) => void load(p))
  }, [reveal, load])

  const itemOf = (path: string, label: string): TreeItem => {
    const folder: Folder | undefined = tree.folders[path]
    return {
      id: path,
      label,
      icon:
        tree.loading.includes(path) && !folder ? (
          <Spinner size='small' label='Loading' />
        ) : (
          <Icon name={path == value ? 'folder-open' : 'folder'} />
        ),
      // whether there are subfolders is only known after loading
      hasChildren: !folder,
      children: folder?.names.map((n) => itemOf(afsPath(path, n), n)),
    }
  }
  return (
    <TreeView
      aria-label={props['aria-label']}
      size='small'
      expandTrigger='icon'
      items={[itemOf('/', rootLabel)]}
      value={value}
      onSelect={onSelect}
      expanded={expanded}
      onExpandedChange={(e) => {
        setExpanded(e)
        e.forEach((p) => void load(p))
      }}
      renderLabel={(item) => (
        <span
          title={String(item.label)}
          className={cx(
            'block truncate rounded-control',
            target == item.id && 'outline-2 outline-primary',
          )}
        >
          {item.label}
        </span>
      )}
    />
  )
}

const NewFolderDialog: React.FC<{
  others: string[]
  onCreate: (name: string) => Promise<void>
  onClose: () => void
}> = ({ others, onCreate, onClose }) => {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const name: string = text.trim()
  const problem: string | null = !name
    ? null
    : (fileNameError(name) ??
      (others.some((o) => o.toLowerCase() == name.toLowerCase())
        ? 'A folder with this name exists already'
        : null))
  const save = async () => {
    if (!name || problem || saving) return
    setSaving(true)
    setFailure(null)
    try {
      await onCreate(name)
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
      title='New folder'
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant='primary' loading={saving} disabled={!name || !!problem} onClick={save}>
            Create
          </Button>
        </>
      }
    >
      <FormField label='Name' error={failure ?? problem ?? undefined}>
        <TextInput
          data-autofocus
          value={text}
          onChange={(v) => (setText(v), setFailure(null))}
          onKeyDown={(e) => e.key == 'Enter' && void save()}
        />
      </FormField>
    </Dialog>
  )
}

const MoveDialog: React.FC<{
  document: Document
  from: string
  tree: Folders
  rootLabel: string
  onMove: (target: string) => Promise<void>
  onClose: () => void
}> = ({ document, from, tree, rootLabel, onMove, onClose }) => {
  const [target, setTarget] = useState(from)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const move = async () => {
    setSaving(true)
    setFailure(null)
    try {
      await onMove(target)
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
      title={`Move "${document.name}"`}
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant='primary' loading={saving} disabled={target == from} onClick={move}>
            Move
          </Button>
        </>
      }
    >
      <div className='flex flex-col gap-3'>
        {failure && <Alert level='danger'>{failure}</Alert>}
        <div className='h-64 overflow-auto rounded-control border border-border p-1'>
          <FolderTree
            aria-label='Target folder'
            tree={tree}
            rootLabel={rootLabel}
            value={target}
            reveal={from}
            onSelect={(p) => (setTarget(p), setFailure(null))}
          />
        </div>
      </div>
    </Dialog>
  )
}

/**
 * File explorer over an `IAfsRepository` (AbstractFileSystem): the folders as tree, the files of the open
 * folder with upload, preview, download, rename, move (menu or drag and drop) and delete; folders can be
 * created and removed when they are empty. What the repository does not support is not offered.
 * `directory` only limits what is shown: the server has to protect everything else.
 *
 * @example
 * const store = useMemo(() => createAfsFileStore(service, { uniqueFolders: false }), [service])
 * <AfsExplorer store={store} directory='/shared' rootLabel='Shared' />
 */
const AfsExplorer: React.FC<AfsExplorerProps> = (props) => {
  const {
    directory,
    rootLabel = 'Files',
    path: givenPath,
    defaultPath,
    onPathChange,
    height = 480,
    storageKey,
    className,
    'aria-label': label = 'Files',
    ...documents
  } = props
  const { store, readOnly = false, onChanged } = props
  const [ownPath, setOwnPath] = useState(afsPath(defaultPath))
  const path: string = givenPath === undefined ? ownPath : afsPath(givenPath)
  const tree = useFolders(store, directory)
  const { folders, load } = tree
  const [capabilities, setCapabilities] = useState<AfsCapabilities>({})
  const [version, setVersion] = useState(0)
  const [creating, setCreating] = useState(false)
  const [moved, setMoved] = useState<Document | null>(null)
  const dragged = useRef<Document | null>(null)
  const [target, setTarget] = useState<string | null>(null)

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
  // also with a collapsed tree
  useEffect(() => pathsTo(path).forEach((p) => void load(p)), [path, load])

  const go = (next: string) => {
    if (next == path) return
    setOwnPath(next)
    onPathChange?.(next)
  }
  const nameOf = (p: string): string => (p == '/' ? rootLabel : p.slice(p.lastIndexOf('/') + 1))
  const names: string[] = folders[path]?.names ?? []
  const canEditFolders: boolean = !readOnly && folders[path]?.readOnly === false
  const canMove: boolean = !readOnly && !!capabilities.canUpdateAttributes

  const create = async (name: string) => {
    await store.createFolder(afsPath(directory, path, name))
    await load(path, true)
    onChanged?.()
  }
  const remove = async () => {
    const ok: boolean = await confirmDialog({
      title: `Delete the folder "${nameOf(path)}"?`,
      message: 'Only an empty folder can be deleted.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try {
      await store.deleteFolder(afsPath(directory, path))
      go(parentOf(path))
      await load(parentOf(path), true)
      onChanged?.()
    } catch (e) {
      showToast({
        level: 'danger',
        title: `${nameOf(path)} could not be deleted`,
        message: messageOf(e),
      })
    }
  }
  const move = async (d: Document, to: string) => {
    await store.move(d.key!, afsPath(directory, to))
    setVersion((v) => v + 1)
    showToast({ level: 'success', message: `${d.name} moved to ${nameOf(to)}` })
    onChanged?.()
  }
  const endDrag = () => {
    dragged.current = null
    setTarget(null)
  }
  const folderAt = (e: React.DragEvent): string | null => {
    const element = (e.target as HTMLElement).closest?.<HTMLElement>(
      '[data-tree-id],[data-folder-path]',
    )
    const p: string | undefined = element?.dataset.treeId ?? element?.dataset.folderPath
    return p && p != path ? p : null
  }

  return (
    <div
      role='region'
      aria-label={label}
      className={cx('min-w-0 rounded-panel border border-border bg-surface', className)}
      style={{ height }}
      onDragOver={(e) => {
        if (!dragged.current) return
        const p: string | null = folderAt(e)
        setTarget(p)
        if (!p) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
      }}
      onDrop={(e) => {
        const d: Document | null = dragged.current
        const p: string | null = d && folderAt(e)
        endDrag()
        if (!d || !p) return
        e.preventDefault()
        move(d, p).catch((error) =>
          showToast({
            level: 'danger',
            title: `${d.name} could not be moved`,
            message: messageOf(error),
          }),
        )
      }}
    >
      <SplitPane
        className='h-full'
        defaultSize={240}
        minSize={140}
        collapsible
        collapsedLabel='Folders'
        aria-label='Resize folders'
        storageKey={storageKey && `${storageKey}.folders`}
        primaryClassName='p-2'
        secondaryClassName='overflow-auto'
      >
        <FolderTree
          aria-label='Folders'
          tree={tree}
          rootLabel={rootLabel}
          value={path}
          reveal={path}
          target={target}
          onSelect={go}
        />
        <div className='flex min-w-0 flex-col gap-3 p-3'>
          <div className='flex min-w-0 flex-wrap items-center gap-2'>
            <Breadcrumb
              aria-label='Folder'
              className='flex-1'
              items={pathsTo(path).map((p) => ({ id: p, label: nameOf(p), onClick: () => go(p) }))}
            />
            {canEditFolders && (
              <Button size='small' icon={<Icon name='plus' />} onClick={() => setCreating(true)}>
                New folder
              </Button>
            )}
            {canEditFolders && path != '/' && (
              <IconButton
                size='small'
                icon={<Icon name='trash-2' />}
                label='Delete folder'
                onClick={() => void remove()}
              />
            )}
            <IconButton
              size='small'
              icon={<Icon name='refresh-cw' />}
              label='Refresh'
              onClick={() => {
                tree.refresh(pathsTo(path))
                setVersion((v) => v + 1)
              }}
            />
          </div>
          {tree.errors[path] && (
            <Alert level='danger' title='The folders could not be loaded'>
              {tree.errors[path]}
            </Alert>
          )}
          {names.length > 0 && (
            <ul aria-label='Subfolders' className='m-0 flex list-none flex-wrap gap-2 p-0'>
              {names.map((n) => {
                const p: string = afsPath(path, n)
                return (
                  <li key={p} className='min-w-0 max-w-full'>
                    <button
                      type='button'
                      data-folder-path={p}
                      title={n}
                      onClick={() => go(p)}
                      className={cx(
                        'flex max-w-60 min-w-0 items-center gap-2 rounded-control border bg-surface px-3 py-1.5 text-sm text-fg hover:bg-hover focus-visible:ushell-focus',
                        target == p ? 'border-primary bg-primary-subtle' : 'border-border',
                      )}
                    >
                      <Icon name='folder' className='shrink-0 text-fg-muted' />
                      <span className='truncate'>{n}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <AfsDocuments
            {...documents}
            aria-label={`Files in ${nameOf(path)}`}
            emptyTitle={props.emptyTitle ?? 'No files in this folder'}
            storageKey={storageKey && `${storageKey}.files`}
            directory={afsPath(directory, path)}
            reloadKey={version}
            onDragStart={canMove ? (d) => (dragged.current = d) : undefined}
            onDragEnd={endDrag}
            actions={(d) => [
              ...(canMove && (props.canChange?.(d) ?? true)
                ? [
                    {
                      label: 'Move to…',
                      icon: <Icon name='folder-symlink' />,
                      onClick: () => setMoved(d),
                    },
                  ]
                : []),
              ...(props.actions?.(d) ?? []),
            ]}
          />
        </div>
      </SplitPane>
      {creating && (
        <NewFolderDialog others={names} onCreate={create} onClose={() => setCreating(false)} />
      )}
      {moved && (
        <MoveDialog
          document={moved}
          from={path}
          tree={tree}
          rootLabel={rootLabel}
          onMove={(to) => move(moved, to)}
          onClose={() => setMoved(null)}
        />
      )}
    </div>
  )
}

export default AfsExplorer
