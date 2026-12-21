import React, { useCallback, useEffect, useState } from 'react'
import { cx } from '../controls/controlStyles'
import { AfsAttributes, AfsCapabilities, AfsFileStore } from './afsFileStore'
import DocumentList, { DocumentListProps } from './DocumentList'
import FileUpload, { FileUploadProps } from './FileUpload'
import { DocumentInfo, FileRules, fileKindOf } from './fileModel'

export interface AfsDocumentsProps
  extends
    FileRules,
    Pick<
      DocumentListProps<AfsAttributes>,
      | 'preview'
      | 'renderPreview'
      | 'actions'
      | 'canChange'
      | 'view'
      | 'defaultView'
      | 'onViewChange'
      | 'showSearch'
      | 'showViewSwitch'
      | 'columns'
      | 'emptyTitle'
      | 'storageKey'
      | 'locale'
      | 'aria-label'
      | 'onDragStart'
      | 'onDragEnd'
      | 'className'
    >,
    Pick<FileUploadProps, 'pasteAnywhere' | 'parallel'> {
  /** `createAfsFileStore(service, { uniqueFolders: false })` - keep it (`useMemo`) */
  store: AfsFileStore
  /** the folder; it is created with the first file (default: the root of the store) */
  directory?: string
  /** only show and download */
  readOnly?: boolean
  /** pictures of images in the tiles are loaded up to this size (default 2 MB, 0: only icons) */
  maxThumbnailSize?: number
  /** after a file was stored, renamed or deleted */
  onChanged?: () => void
  /** changing this value loads the list again */
  reloadKey?: unknown
}

/**
 * The files of one folder of an `IAfsRepository` (AbstractFileSystem: folders, FTP, Git, OneDrive, ...)
 * without records in a database: upload, list or tiles, preview, download, rename and delete. What the
 * repository does not support is not offered.
 *
 * @example
 * const store = useMemo(() => createAfsFileStore(service, { uniqueFolders: false }), [service])
 * <AfsDocuments store={store} directory='/templates' accept='.docx,.pdf' />
 */
const AfsDocuments: React.FC<AfsDocumentsProps> = (props) => {
  const { store, directory, readOnly = false, reloadKey, onChanged } = props
  const { maxThumbnailSize = 2 * 1024 * 1024 } = props
  const [documents, setDocuments] = useState<DocumentInfo<AfsAttributes>[]>([])
  const [capabilities, setCapabilities] = useState<AfsCapabilities | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => setDocuments([]), [store, directory])
  useEffect(() => {
    let current = true
    setCapabilities(null)
    store
      .getCapabilities()
      .then((c) => current && setCapabilities(c))
      // the list shows the problem
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [store])
  useEffect(() => {
    let current = true
    setLoading(true)
    setError(null)
    store
      .list(directory)
      .then((d) => current && setDocuments(d))
      .catch((e) => current && setError(String(e?.message ?? e)))
      .finally(() => current && setLoading(false))
    return () => {
      current = false
    }
  }, [store, directory, version, reloadKey])

  const changed = () => {
    setVersion((v) => v + 1)
    onChanged?.()
  }
  const loadContent = useCallback(
    (d: DocumentInfo<AfsAttributes>, o: any) => store.download(d.key!, o),
    [store],
  )
  const can = (c: keyof AfsCapabilities): boolean => !!capabilities?.[c]
  return (
    <div className={cx('flex min-w-0 flex-col gap-3', props.className)}>
      {!readOnly && can('canCreateNewFile') && (
        <FileUpload
          // waiting files stay in the folder they were added to
          context={directory}
          size='small'
          accept={props.accept}
          maxSize={props.maxSize}
          maxFiles={props.maxFiles}
          duplicates={props.duplicates}
          check={props.check}
          parallel={props.parallel}
          pasteAnywhere={props.pasteAnywhere}
          existingNames={documents.map((d) => d.name)}
          keepDone={false}
          upload={(file, task) =>
            store.upload(file, {
              ...task,
              fileName: task.name,
              contentType: file.type,
              directory: task.context as string | undefined,
            })
          }
          onUploaded={changed}
        />
      )}
      <DocumentList<AfsAttributes>
        aria-label={props['aria-label']}
        documents={documents}
        loading={loading}
        error={error}
        loadContent={capabilities && !can('canDownloadFileContent') ? undefined : loadContent}
        preview={props.preview}
        renderPreview={props.renderPreview}
        view={props.view}
        defaultView={props.defaultView}
        onViewChange={props.onViewChange}
        showSearch={props.showSearch}
        showViewSwitch={props.showViewSwitch}
        columns={props.columns}
        emptyTitle={props.emptyTitle}
        storageKey={props.storageKey}
        locale={props.locale}
        actions={props.actions}
        canChange={props.canChange}
        onDragStart={props.onDragStart}
        onDragEnd={props.onDragEnd}
        loadThumbnail={
          maxThumbnailSize > 0
            ? async (d) => {
                if (can('canLoadThumnails')) return store.thumbnail(d.key!, 256)
                return fileKindOf(d.name, d.contentType) == 'image' &&
                  (d.size ?? Infinity) <= maxThumbnailSize
                  ? loadContent(d, {})
                  : null
              }
            : undefined
        }
        onRename={
          !readOnly && can('canUpdateAttributes')
            ? async (d, name) => {
                await store.rename(d.key!, name)
                changed()
              }
            : undefined
        }
        onDelete={
          !readOnly && can('canDeleteFile')
            ? async (d) => {
                await store.delete(d.key!)
                changed()
              }
            : undefined
        }
      />
    </div>
  )
}

export default AfsDocuments
