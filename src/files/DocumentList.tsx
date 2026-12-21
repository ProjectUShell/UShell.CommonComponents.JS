import React, { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import Button from '../controls/Button'
import confirmDialog from '../controls/confirmDialog'
import DataTable from '../controls/DataTable'
import { DataTableColumn, formatCellValue, toDate } from '../controls/dataTableModel'
import Dialog from '../controls/Dialog'
import FormField from '../controls/FormField'
import IconButton from '../controls/IconButton'
import { EmptyState, Skeleton } from '../controls/LayoutBits'
import MenuButton, { MenuItem } from '../controls/MenuButton'
import SearchInput from '../controls/SearchInput'
import TextInput from '../controls/TextInput'
import { showToast } from '../controls/Toast'
import { cx } from '../controls/controlStyles'
import FilePreview, {
  FilePreviewProps,
  LoadFileContent,
  downloadDocument,
  viewUrlOf,
} from './FilePreview'
import {
  DocumentInfo,
  fileExtension,
  fileIconOf,
  fileKindOf,
  fileNameError,
  formatFileSize,
} from './fileModel'

export type DocumentListView = 'list' | 'tiles'

export interface DocumentListProps<T = any> {
  documents: DocumentInfo<T>[]
  loading?: boolean
  /** shown instead of the files */
  error?: React.ReactNode
  /** loads a content: enables preview and download, e.g. `(d, o) => store.download(d.key!, o)` */
  loadContent?: LoadFileContent<T>
  /** 'dialog' (default), 'panel': next to the list, 'none': a click downloads the file */
  preview?: 'dialog' | 'panel' | 'none'
  renderPreview?: FilePreviewProps<T>['renderPreview']
  /** enables "Rename"; a rejection is shown in the dialog */
  onRename?: (document: DocumentInfo<T>, newName: string) => Promise<unknown> | void
  /** enables "Delete" (asks first); a rejection is shown as message */
  onDelete?: (document: DocumentInfo<T>) => Promise<unknown> | void
  /** further entries of the menu of a file */
  actions?: (document: DocumentInfo<T>) => MenuItem[]
  /** false: the file can neither be renamed nor deleted */
  canChange?: (document: DocumentInfo<T>) => boolean
  /** files can be dragged (e.g. to a folder); not the ones with `canChange` false */
  onDragStart?: (document: DocumentInfo<T>) => void
  onDragEnd?: () => void
  view?: DocumentListView
  defaultView?: DocumentListView
  onViewChange?: (view: DocumentListView) => void
  /** search field (default true) */
  showSearch?: boolean
  /** switch between list and tiles (default true) */
  showViewSwitch?: boolean
  /** pictures of the tiles; null: the icon of the type */
  loadThumbnail?: (document: DocumentInfo<T>) => Promise<Blob | null>
  /** further columns of the list */
  columns?: DataTableColumn<DocumentInfo<T>>[]
  /** content left of the search field */
  toolbar?: React.ReactNode
  /** title without files (default "No documents") */
  emptyTitle?: string
  /** remembers column widths, sorting and page size of the list */
  storageKey?: string
  locale?: string
  'aria-label'?: string
  className?: string
}

/** name without extension: a changed extension would make the file unusable */
const RenameDialog: React.FC<{
  document: DocumentInfo
  others: string[]
  onRename: (newName: string) => Promise<unknown> | void
  onClose: () => void
}> = ({ document, others, onRename, onClose }) => {
  const extension: string = fileExtension(document.name)
  const suffix: string = extension ? document.name.slice(-extension.length - 1) : ''
  const [base, setBase] = useState(document.name.slice(0, document.name.length - suffix.length))
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const name: string = base.trim() + suffix
  const problem: string | null = base.trim()
    ? (fileNameError(name) ??
      (others.some((o) => o.toLowerCase() == name.toLowerCase())
        ? 'A file with this name exists already'
        : null))
    : 'Enter a name'
  const save = async () => {
    if (problem || saving) return
    if (name == document.name) return onClose()
    setSaving(true)
    setFailure(null)
    try {
      await onRename(name)
      onClose()
    } catch (e: any) {
      setFailure(String(e?.message ?? e))
      setSaving(false)
    }
  }
  return (
    <Dialog
      open
      size='small'
      title='Rename'
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant='primary' loading={saving} disabled={!!problem} onClick={save}>
            Rename
          </Button>
        </>
      }
    >
      <FormField label='Name' error={failure ?? problem}>
        <TextInput
          data-autofocus
          value={base}
          suffix={suffix}
          onChange={(v) => (setBase(v), setFailure(null))}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => e.key == 'Enter' && void save()}
        />
      </FormField>
    </Dialog>
  )
}

/** a picture of the file, loaded when it becomes visible, or the icon of its type */
export const Thumbnail: React.FC<{
  document: DocumentInfo
  load?: (document: DocumentInfo) => Promise<Blob | null>
}> = ({ document, load }) => {
  const [url, setUrl] = useState<string | null>(null)
  const isImage: boolean = fileKindOf(document.name, document.contentType) == 'image'
  const place = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(typeof IntersectionObserver == 'undefined')
  useEffect(() => {
    if (visible || !load || !place.current) return
    const observer = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setVisible(true),
      { rootMargin: '200px' },
    )
    observer.observe(place.current)
    return () => observer.disconnect()
  }, [visible, !load])
  useEffect(() => {
    if (!load || !visible) return
    let current = true
    let created: string | undefined
    load(document)
      .then(async (blob) => {
        if (!blob) return
        // a repository also gives pictures (PNG) of other files
        const made: string = await viewUrlOf(
          isImage ? document : { ...document, name: 'thumbnail.png' },
          blob,
        )
        if (!current) return URL.revokeObjectURL(made)
        created = made
        setUrl(made)
      })
      // the icon is good enough
      .catch(() => undefined)
    return () => {
      current = false
      setUrl(null)
      if (created) URL.revokeObjectURL(created)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [document.id, document.key, !load, visible])
  return url ? (
    <img
      src={url}
      alt=''
      draggable={false}
      onError={() => setUrl(null)}
      className={cx('h-full w-full', isImage ? 'object-cover' : 'object-contain')}
    />
  ) : (
    <span ref={place} className='flex'>
      <Icon
        name={fileIconOf(document.name, document.contentType)}
        size={36}
        className='text-fg-muted'
      />
    </span>
  )
}

/**
 * Files as list or tiles with search, sorting, preview, download, rename and delete. It gets the files
 * from outside; `DataSourceDocuments` (files of a record) and `AfsDocuments` (files of a folder) load
 * and store them as well.
 *
 * @example
 * <DocumentList documents={documents} loadContent={(d, o) => store.download(d.key!, o)}
 *   onDelete={(d) => remove(d)} />
 */
function DocumentList<T = any>(props: DocumentListProps<T>): React.ReactElement {
  const { documents, loading = false, error, loadContent, preview = 'dialog', locale } = props
  const { onRename, onDelete, showSearch = true, showViewSwitch = true } = props
  const [ownView, setOwnView] = useState<DocumentListView>(props.defaultView ?? 'list')
  const view: DocumentListView = props.view ?? ownView
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [renamed, setRenamed] = useState<DocumentInfo<T> | null>(null)
  // the order of the list, also used by the tiles and the preview
  const [sorting, setSorting] = useState([{ key: 'name', descending: false }])
  const label: string = props['aria-label'] ?? 'Documents'

  const words: string[] = search.toLowerCase().split(/\s+/).filter(Boolean)
  const found: DocumentInfo<T>[] = documents.filter((d) => {
    const text: string = `${d.name} ${d.category ?? ''}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })
  const hasPreview: boolean = !!loadContent && preview != 'none'
  const open = (d: DocumentInfo<T>) => {
    if (hasPreview) setOpenId(d.id)
    else if (loadContent) void downloadDocument(d, loadContent)
  }

  const remove = async (d: DocumentInfo<T>) => {
    const ok: boolean = await confirmDialog({
      title: `Delete "${d.name}"?`,
      message: 'The file cannot be restored.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try {
      await onDelete!(d)
      setOpenId((id) => (id == d.id ? null : id))
    } catch (e: any) {
      showToast({
        level: 'danger',
        title: `${d.name} could not be deleted`,
        message: String(e?.message ?? e),
      })
    }
  }
  const menuOf = (d: DocumentInfo<T>): MenuItem[] => {
    const changeable: boolean = props.canChange?.(d) ?? true
    const items: MenuItem[] = []
    if (hasPreview) items.push({ label: 'Open', icon: <Icon name='eye' />, onClick: () => open(d) })
    if (loadContent)
      items.push({
        label: 'Download',
        icon: <Icon name='download' />,
        onClick: () => void downloadDocument(d, loadContent),
      })
    if (onRename && changeable)
      items.push({ label: 'Rename', icon: <Icon name='pencil' />, onClick: () => setRenamed(d) })
    items.push(...(props.actions?.(d) ?? []))
    if (onDelete && changeable)
      items.push({
        label: 'Delete',
        icon: <Icon name='trash-2' />,
        danger: true,
        separatorBefore: items.length > 0,
        onClick: () => void remove(d),
      })
    return items
  }

  const dragOf = (d: DocumentInfo<T>): React.HTMLAttributes<HTMLElement> =>
    props.onDragStart && (props.canChange?.(d) ?? true)
      ? {
          draggable: true,
          onDragStart: (e) => {
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', d.name)
            props.onDragStart!(d)
          },
          onDragEnd: props.onDragEnd,
        }
      : {}

  const has = (get: (d: DocumentInfo<T>) => unknown) =>
    documents.some((d) => get(d) !== undefined && get(d) !== null && get(d) !== '')
  const hasCategory: boolean = has((d) => d.category)
  const hasSize: boolean = has((d) => d.size)
  const hasDate: boolean = has((d) => d.modified)
  const columns: DataTableColumn<DocumentInfo<T>>[] = [
    {
      key: 'name',
      header: 'Name',
      hideable: false,
      render: (_, d) => (
        <span className='flex min-w-0 items-center gap-2' {...dragOf(d)}>
          <Icon name={fileIconOf(d.name, d.contentType)} className='shrink-0 text-fg-muted' />
          {loadContent ? (
            <button
              type='button'
              title={d.name}
              className='min-w-0 truncate rounded-control text-left text-primary-text hover:underline focus-visible:ushell-focus'
              onClick={(e) => (e.stopPropagation(), open(d))}
            >
              {d.name}
            </button>
          ) : (
            <span className='truncate' title={d.name}>
              {d.name}
            </span>
          )}
        </span>
      ),
    },
    ...(hasCategory ? [{ key: 'category', header: 'Category', width: 150 }] : []),
    ...(props.columns ?? []),
    ...(hasSize
      ? [
          {
            key: 'size',
            header: 'Size',
            type: 'number' as const,
            width: 100,
            render: (_: unknown, d: DocumentInfo<T>) => formatFileSize(d.size, locale),
          },
        ]
      : []),
    ...(hasDate
      ? [
          {
            key: 'modified',
            header: 'Date',
            type: 'datetime' as const,
            width: 160,
            // DateTime of a server without zone would be compared as text
            value: (d: DocumentInfo<T>) => toDate(d.modified),
          },
        ]
      : []),
  ]
  // the tiles and the pages of the preview follow the sorting of the list
  const sorted: DocumentInfo<T>[] = useMemo(() => {
    const by = columns.find((c) => c.key == sorting[0]?.key)
    if (!by) return found
    const valueOf = (d: any) => (by.value ? by.value(d) : d[by.field ?? by.key])
    const direction: number = sorting[0].descending ? -1 : 1
    return [...found].sort((a, b) => {
      const x: any = valueOf(a) ?? ''
      const y: any = valueOf(b) ?? ''
      const order: number =
        typeof x == 'string' && typeof y == 'string'
          ? x.localeCompare(y, locale, { numeric: true, sensitivity: 'base' })
          : Number(x) - Number(y)
      return direction * order
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documents, search, sorting, locale])

  const emptyTitle: string =
    documents.length > 0 ? 'No documents match the search' : (props.emptyTitle ?? 'No documents')
  const tools: React.ReactNode = (props.toolbar || showSearch || showViewSwitch) && (
    <div className='flex min-w-0 flex-wrap items-center gap-2'>
      <div className='min-w-fit flex-1'>{props.toolbar}</div>
      {showSearch && (
        <SearchInput
          aria-label={`Search ${label}`}
          placeholder='Search'
          value={search}
          onChange={setSearch}
          className='w-56 shrink-0'
        />
      )}
      {showViewSwitch && (
        <div role='group' aria-label='View' className='flex'>
          {(['list', 'tiles'] as DocumentListView[]).map((v) => (
            <IconButton
              key={v}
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
  )

  const list: React.ReactNode =
    view == 'list' ? (
      <DataTable<DocumentInfo<T>>
        aria-label={label}
        records={sorted}
        columns={columns}
        getRowId={(d) => d.id}
        loading={loading}
        error={error}
        emptyTitle={emptyTitle}
        sorting={sorting}
        onSortingChange={(s) => setSorting(s as typeof sorting)}
        manualSorting
        multiSort={false}
        pagination={sorted.length > 20}
        defaultPageSize={20}
        activeId={preview == 'panel' ? openId : undefined}
        onRowOpen={loadContent ? open : undefined}
        rowActions={menuOf}
        storageKey={props.storageKey}
        locale={locale}
      />
    ) : error ? (
      <EmptyState
        kind='error'
        title='The documents could not be loaded'
        description={error}
        bordered
      />
    ) : loading && documents.length == 0 ? (
      <Skeleton variant='text' lines={4} />
    ) : sorted.length == 0 ? (
      <EmptyState kind={documents.length > 0 ? 'search' : 'empty'} title={emptyTitle} bordered />
    ) : (
      <ul
        aria-label={label}
        className='m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3 p-0'
      >
        {sorted.map((d) => {
          const items: MenuItem[] = menuOf(d)
          return (
            <li
              key={d.id}
              {...dragOf(d)}
              className={cx(
                'flex min-w-0 flex-col overflow-hidden rounded-panel border bg-surface',
                preview == 'panel' && openId == d.id ? 'border-primary' : 'border-border',
              )}
            >
              <button
                type='button'
                aria-label={d.name}
                disabled={!loadContent}
                onClick={() => open(d)}
                className='flex h-28 items-center justify-center overflow-hidden bg-surface-sunken focus-visible:ushell-focus enabled:hover:brightness-95'
              >
                <Thumbnail document={d} load={props.loadThumbnail} />
              </button>
              <div className='flex min-w-0 items-center gap-1 py-1 pl-2'>
                <div className='flex min-w-0 flex-1 flex-col'>
                  <span className='truncate text-sm text-fg' title={d.name}>
                    {d.name}
                  </span>
                  <span className='truncate text-xs text-fg-muted'>
                    {[
                      d.category,
                      formatFileSize(d.size, locale),
                      toDate(d.modified) && formatCellValue(d.modified, 'date', { locale }),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                {items.length > 0 && (
                  <MenuButton
                    size='small'
                    variant='subtle'
                    hideChevron
                    label={<Icon name='ellipsis-vertical' />}
                    aria-label={`Actions for ${d.name}`}
                    items={items}
                  />
                )}
              </div>
            </li>
          )
        })}
      </ul>
    )

  const panelOpen: boolean = preview == 'panel' && sorted.some((d) => d.id == openId)
  return (
    <div className={cx('flex min-w-0 flex-col gap-2', props.className)}>
      {tools}
      <div className={cx('grid min-w-0 grid-cols-1 gap-3', panelOpen && 'lg:grid-cols-2')}>
        <div className='min-w-0'>{list}</div>
        {hasPreview && loadContent && (
          <FilePreview<T>
            mode={preview == 'panel' ? 'panel' : 'dialog'}
            documents={sorted}
            documentId={openId}
            onChange={setOpenId}
            loadContent={loadContent}
            renderPreview={props.renderPreview}
          />
        )}
      </div>
      {renamed && onRename && (
        <RenameDialog
          document={renamed}
          others={documents.filter((d) => d.id != renamed.id).map((d) => d.name)}
          onRename={(name) => onRename(renamed, name)}
          onClose={() => setRenamed(null)}
        />
      )}
    </div>
  )
}

export default DocumentList
