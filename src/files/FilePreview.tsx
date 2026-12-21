import React, { useEffect, useRef, useState } from 'react'
import Icon from '../icons/Icon'
import Button from '../controls/Button'
import Dialog from '../controls/Dialog'
import IconButton from '../controls/IconButton'
import { EmptyState } from '../controls/LayoutBits'
import ProgressBar from '../controls/ProgressBar'
import { showToast } from '../controls/Toast'
import { cx } from '../controls/controlStyles'
import { DocumentInfo, contentTypeOf, fileKindOf, formatFileSize, saveBlobAs } from './fileModel'
import { FileTransferOptions, isAbortError } from './fileStore'

/** loads the content of a file, e.g. `(d, o) => store.download(d.key!, o)` */
export type LoadFileContent<T = any> = (
  document: DocumentInfo<T>,
  options: FileTransferOptions,
) => Promise<Blob>

export interface FilePreviewContentProps<T = any> {
  document: DocumentInfo<T>
  loadContent: LoadFileContent<T>
  /** larger files are only loaded after a click (default 25 MB) */
  maxAutoSize?: number
  /** own preview for further types; undefined: the built-in one */
  renderPreview?: (document: DocumentInfo<T>, content: Blob) => React.ReactNode | undefined
  className?: string
}

export interface FilePreviewProps<T = any> extends Omit<FilePreviewContentProps<T>, 'document'> {
  /** the files to page through */
  documents: DocumentInfo<T>[]
  /** id of the shown file; null closes the preview */
  documentId: string | null | undefined
  /** another file was chosen, null: closed */
  onChange: (documentId: string | null) => void
  /** 'dialog' (default) or 'panel': a frame inside the page, e.g. next to a list */
  mode?: 'dialog' | 'panel'
}

/** at most this many characters of a text are shown */
const maxText: number = 500 * 1024

async function readText(content: Blob): Promise<string> {
  const bytes: ArrayBuffer = await content.slice(0, maxText).arrayBuffer()
  let text: string
  try {
    // stream: a character cut off at the end is no error
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: true })
  } catch {
    // older files of Windows programs
    text = new TextDecoder('windows-1252').decode(bytes)
  }
  if (content.size > maxText) return text + '\n\n... (cut off, download the file to see everything)'
  return text
}

function readDataUrl(content: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(content)
  })
}

/** the MIME type for the preview; one that does not fit to the kind is not used */
function mediaTypeOf(document: DocumentInfo, kind: string): string {
  const known: string = contentTypeOf(document.name)
  if (known.startsWith(kind + '/')) return known
  const given: string = document.contentType ?? ''
  return given.startsWith(kind + '/') ? given : 'text/plain'
}

/**
 * Address of a content for img, iframe, video and audio; `revoke` it when it is not shown any more.
 * The type comes from the kind and never from the server: a page (html) that pretends to be a PDF or an
 * image would run its scripts with the rights of the application.
 */
export async function viewUrlOf(document: DocumentInfo, content: Blob): Promise<string> {
  const kind = fileKindOf(document.name, document.contentType)
  const type: string = kind == 'pdf' ? 'application/pdf' : mediaTypeOf(document, kind)
  const typed: Blob = content.slice(0, content.size, type)
  // a data url: "open image in new tab" would run scripts of the drawing in the application
  return type == 'image/svg+xml' ? readDataUrl(typed) : URL.createObjectURL(typed)
}

/** downloads a file with the name of the document and reports problems as toast */
export async function downloadDocument(
  document: DocumentInfo,
  loadContent: LoadFileContent,
): Promise<void> {
  try {
    saveBlobAs(await loadContent(document, {}), document.name)
  } catch (e: any) {
    showToast({
      level: 'danger',
      title: `${document.name} could not be downloaded`,
      message: String(e?.message ?? e),
    })
  }
}

const mediaClassName = 'max-h-full max-w-full'

/** Shows the content of one file: images, PDF, texts, video and audio; other types as download. */
export function FilePreviewContent<T = any>(props: FilePreviewContentProps<T>): React.ReactElement {
  const { document, loadContent, maxAutoSize = 25 * 1024 * 1024, renderPreview, className } = props
  const kind = fileKindOf(document.name, document.contentType)
  const viewable: boolean =
    !!renderPreview ||
    ['image', 'text', 'video', 'audio'].includes(kind) ||
    // browsers without a PDF viewer would download the file
    (kind == 'pdf' && (navigator as any).pdfViewerEnabled !== false)
  const [accepted, setAccepted] = useState(false)
  const waits: boolean = !accepted && (document.size ?? 0) > maxAutoSize
  const [attempt, setAttempt] = useState(0)
  const [progress, setProgress] = useState<number | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [content, setContent] = useState<{ blob: Blob; url: string; text?: string } | null>(null)
  const loadRef = useRef(loadContent)
  loadRef.current = loadContent

  useEffect(() => {
    setContent(null)
    setError(null)
    setProgress(undefined)
    if (!viewable || waits) return
    const controller = new AbortController()
    let url: string | undefined
    const load = async () => {
      try {
        const loaded: Blob = await loadRef.current(document, {
          signal: controller.signal,
          onProgress: (p) => !controller.signal.aborted && setProgress(p),
        })
        const text: string | undefined = kind == 'text' ? await readText(loaded) : undefined
        if (controller.signal.aborted) return
        const created: string = await viewUrlOf(document, loaded)
        if (controller.signal.aborted) return URL.revokeObjectURL(created)
        url = created
        setContent({ blob: loaded, url, text })
      } catch (e: any) {
        if (!controller.signal.aborted && !isAbortError(e)) setError(String(e?.message ?? e))
      }
    }
    void load()
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [document.id, document.key, viewable, waits, attempt])

  const download = (
    <Button
      size='small'
      icon={<Icon name='download' />}
      onClick={() => downloadDocument(document, loadContent)}
    >
      Download
    </Button>
  )
  const own: React.ReactNode | undefined =
    content && renderPreview ? renderPreview(document, content.blob) : undefined
  let view: React.ReactNode
  if (error)
    view = (
      <EmptyState
        kind='error'
        title='The file could not be loaded'
        description={error}
        actions={
          <Button size='small' onClick={() => setAttempt(attempt + 1)}>
            Try again
          </Button>
        }
      />
    )
  else if (waits && viewable)
    view = (
      <EmptyState
        icon={<Icon name='file' size={24} />}
        title={`Large file (${formatFileSize(document.size)})`}
        actions={
          <>
            <Button size='small' onClick={() => setAccepted(true)}>
              Show anyway
            </Button>
            {download}
          </>
        }
      />
    )
  else if (viewable && !content)
    view = (
      <div className='w-56'>
        <ProgressBar
          size='small'
          label='Loading'
          value={progress === undefined ? undefined : Math.round(progress * 100)}
        />
      </div>
    )
  else if (own !== undefined) view = own
  else if (content && kind == 'image')
    view = (
      <img
        src={content.url}
        alt={document.name}
        className={cx(mediaClassName, 'object-contain')}
        onError={() => setError('This is no image the browser can show.')}
      />
    )
  else if (content && kind == 'pdf')
    view = <iframe src={content.url} title={document.name} className='h-full w-full border-0' />
  else if (content && kind == 'text')
    view = (
      <pre
        tabIndex={0}
        aria-label={document.name}
        className='m-0 h-full w-full overflow-auto whitespace-pre-wrap break-words bg-surface p-3 text-left font-mono text-xs text-fg'
      >
        {content.text}
      </pre>
    )
  else if (content && kind == 'video')
    view = (
      <video src={content.url} controls className={mediaClassName} aria-label={document.name} />
    )
  else if (content && kind == 'audio')
    view = <audio src={content.url} controls aria-label={document.name} />
  else
    view = (
      <EmptyState
        icon={<Icon name='file' size={24} />}
        title='No preview for this type'
        description='Download the file to open it.'
        actions={download}
      />
    )
  return (
    <div
      className={cx(
        'flex h-full min-h-0 w-full items-center justify-center overflow-hidden bg-surface-sunken',
        className,
      )}
    >
      {view}
    </div>
  )
}

/**
 * Shows files one after the other, as dialog or as panel in the page. PDF files use the viewer of the
 * browser; html is always shown as text and never as page.
 *
 * @example
 * <FilePreview documents={documents} documentId={open} onChange={setOpen}
 *   loadContent={(d, o) => store.download(d.key!, o)} />
 */
function FilePreview<T = any>(props: FilePreviewProps<T>): React.ReactElement | null {
  const { documents, documentId, onChange, mode = 'dialog', className, ...content } = props
  const index: number = documents.findIndex((d) => d.id == documentId)
  if (index < 0) return null
  const document: DocumentInfo<T> = documents[index]
  const step = (delta: number) => {
    const target = documents[index + delta]
    if (target) onChange(target.id)
  }
  const commands: React.ReactNode = (
    <div className='flex shrink-0 items-center gap-1'>
      {documents.length > 1 && (
        <>
          <IconButton
            size='small'
            icon={<Icon name='chevron-left' />}
            label='Previous file'
            disabled={index == 0}
            onClick={() => step(-1)}
          />
          <span className='whitespace-nowrap text-xs font-normal text-fg-muted'>
            {index + 1} of {documents.length}
          </span>
          <IconButton
            size='small'
            icon={<Icon name='chevron-right' />}
            label='Next file'
            disabled={index == documents.length - 1}
            onClick={() => step(1)}
          />
        </>
      )}
      <IconButton
        size='small'
        icon={<Icon name='download' />}
        label='Download'
        onClick={() => downloadDocument(document, props.loadContent)}
      />
    </div>
  )
  // keys: only while no element inside uses them itself
  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('pre, video, audio, input')) return
    if (e.key == 'ArrowLeft') step(-1)
    else if (e.key == 'ArrowRight') step(1)
  }
  const view: React.ReactNode = (
    <FilePreviewContent key={document.id} {...content} document={document} />
  )
  if (mode == 'panel')
    return (
      <section
        aria-label={`Preview of ${document.name}`}
        onKeyDown={onKeyDown}
        className={cx(
          'flex h-96 min-w-0 flex-col overflow-hidden rounded-panel border border-border bg-surface',
          className,
        )}
      >
        <header className='flex min-w-0 items-center gap-2 border-b border-border py-1 pl-3 pr-1'>
          <span className='min-w-0 flex-1 truncate text-sm font-semibold' title={document.name}>
            {document.name}
          </span>
          {commands}
          <IconButton
            size='small'
            icon={<Icon name='x' />}
            label='Close preview'
            onClick={() => onChange(null)}
          />
        </header>
        <div className='min-h-0 flex-1'>{view}</div>
      </section>
    )
  return (
    <Dialog
      open
      onClose={() => onChange(null)}
      size='xlarge'
      height='calc(100vh - 4rem)'
      title={document.name}
      bodyClassName='flex flex-1 flex-col overflow-hidden'
      className={className}
    >
      <div className='flex min-h-0 flex-1 flex-col' onKeyDown={onKeyDown}>
        <div className='flex justify-end border-b border-border px-panel pb-1'>{commands}</div>
        <div className='min-h-0 flex-1'>{view}</div>
      </div>
    </Dialog>
  )
}

export default FilePreview
