import React, { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../../icons/Icon'
import Spinner from '../../controls/Spinner'
import TreeView, { TreeItem } from '../../controls/TreeView'
import { cx } from '../../controls/controlStyles'
import { AfsFileStore, AfsFolders, afsPath } from '../afsFileStore'
import { messageOf, pathsTo } from './afsOperations'

/** subfolders by path, loaded when they are needed */
export function useFolders(store: AfsFileStore, directory?: string) {
  const [folders, setFolders] = useState<{ [path: string]: AfsFolders }>({})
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
        const folder: AfsFolders = await store.folders(afsPath(directory, path))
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
  const refresh = useCallback(
    (paths: string[]) => {
      known.current = new Set(paths)
      setFolders((f) => Object.fromEntries(Object.entries(f).filter(([p]) => paths.includes(p))))
      paths.forEach((p) => void load(p, true))
    },
    [load],
  )
  return { folders, loading, errors, load, refresh }
}
export type Folders = ReturnType<typeof useFolders>

export interface FolderTreeProps {
  tree: Folders
  rootLabel: string
  value: string
  onSelect: (path: string) => void
  /** its parents are open as soon as it changes */
  reveal: string
  /** something is dragged over this folder; after a moment it opens */
  target?: string | null
  onExpandedChange?: (paths: string[]) => void
  onContextMenu?: (e: React.MouseEvent, path: string) => void
  /** makes folders (not the root) draggable */
  onDragStart?: (e: React.DragEvent, path: string) => void
  onDragEnd?: () => void
  /** shown faded */
  cut?: string[]
  'aria-label': string
}

/** The folders of an explorer. */
const FolderTree: React.FC<FolderTreeProps> = (props) => {
  const { tree, rootLabel, value, reveal, target, cut = [], onExpandedChange } = props
  const [expanded, setExpanded] = useState<string[]>([])
  const { load } = tree
  const expand = useCallback(
    (paths: string[]) => {
      setExpanded((e) => Array.from(new Set([...e, ...paths])))
      paths.forEach((p) => void load(p))
    },
    [load],
  )
  useEffect(() => {
    expand(['/', ...pathsTo(reveal).slice(0, -1)])
    void load(reveal)
  }, [reveal, load, expand])
  useEffect(() => {
    onExpandedChange?.(expanded)
  }, [expanded])
  useEffect(() => {
    if (!target) return
    const timer = setTimeout(() => expand([target]), 800)
    return () => clearTimeout(timer)
  }, [target, expand])

  const itemOf = (path: string, label: string): TreeItem => {
    const folder: AfsFolders | undefined = tree.folders[path]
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
      onSelect={props.onSelect}
      expanded={expanded}
      onExpandedChange={(e) => {
        setExpanded(e)
        e.forEach((p) => void load(p))
      }}
      onItemContextMenu={
        props.onContextMenu ? (e, item) => props.onContextMenu!(e, item.id) : undefined
      }
      renderLabel={(item) => (
        <span
          title={String(item.label)}
          draggable={!!props.onDragStart && item.id != '/'}
          onDragStart={(e) => props.onDragStart?.(e, item.id)}
          onDragEnd={props.onDragEnd}
          className={cx(
            'block truncate rounded-control',
            target == item.id && 'outline-2 outline-primary',
            cut.includes(item.id) && 'opacity-50',
          )}
        >
          {item.label}
        </span>
      )}
    />
  )
}

export default FolderTree
