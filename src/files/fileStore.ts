import { newGuid } from '../utils/Guid'

export interface FileTransferOptions {
  /** 0 .. 1 */
  onProgress?: (fraction: number) => void
  /** cancels the transfer (it rejects with an `AbortError`) */
  signal?: AbortSignal
}

export interface FileUploadOptions extends FileTransferOptions {
  fileName: string
  contentType?: string
  /** folder like `Person/42`; stores without folders ignore it */
  directory?: string
}

/**
 * Where the contents of files are kept. The components only know these three functions. Ready to use:
 * `createAfsFileStore` (AbstractFileSystem), `createHttpFileStore` and `createMemoryFileStore`.
 */
export interface FileStore {
  /** stores a content and returns its key */
  upload(content: Blob, options: FileUploadOptions): Promise<string>
  download(key: string, options?: FileTransferOptions): Promise<Blob>
  delete(key: string): Promise<void>
}

export function abortError(): Error {
  return new DOMException('The transfer was cancelled', 'AbortError')
}

export function isAbortError(error: unknown): boolean {
  return (error as any)?.name == 'AbortError'
}

export function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw abortError()
}

/**
 * Keeps contents in the memory of the page: for tests, examples and drafts. A reload loses them.
 * `duration`: milliseconds a transfer takes (to see the progress).
 */
export function createMemoryFileStore(options: { duration?: number } = {}): FileStore {
  const contents = new Map<string, Blob>()
  const transfer = async (o?: FileTransferOptions) => {
    const steps: number = options.duration ? 10 : 0
    for (let i = 1; i <= steps; i++) {
      throwIfAborted(o?.signal)
      await new Promise((r) => setTimeout(r, options.duration! / steps))
      o?.onProgress?.(i / steps)
    }
    throwIfAborted(o?.signal)
  }
  return {
    async upload(content, o) {
      await transfer(o)
      const key: string = newGuid()
      contents.set(key, content.slice(0, content.size, o.contentType ?? content.type))
      return key
    },
    async download(key, o) {
      const content: Blob | undefined = contents.get(key)
      if (!content) throw new Error('The file does not exist any more')
      await transfer(o)
      return content
    },
    async delete(key) {
      contents.delete(key)
    },
  }
}

export interface HttpFileStoreOptions {
  /** `POST {url}`, `GET {url}/{key}`, `DELETE {url}/{key}` */
  url: string
  /** e.g. the token; asked before every request */
  headers?: () => { [name: string]: string } | Promise<{ [name: string]: string }>
  /** the key from the answer of the upload; default: `key`, `id` or the text itself */
  keyOf?: (answer: any) => string
}

/**
 * Contents behind plain HTTP endpoints. The upload is a form (`multipart/form-data`) with the fields
 * `file` and `directory`.
 */
export function createHttpFileStore(options: HttpFileStoreOptions): FileStore {
  const base: string = options.url.replace(/\/$/, '')
  // XMLHttpRequest: fetch does not report the progress of an upload
  const send = async (
    method: string,
    url: string,
    o: FileTransferOptions = {},
    body?: FormData,
  ): Promise<XMLHttpRequest> => {
    const headers = (await options.headers?.()) ?? {}
    throwIfAborted(o.signal)
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest()
      const abort = () => request.abort()
      request.open(method, url)
      if (method == 'GET') request.responseType = 'blob'
      Object.keys(headers).forEach((h) => request.setRequestHeader(h, headers[h]))
      const report = (e: ProgressEvent) => {
        if (e.lengthComputable && e.total > 0) o.onProgress?.(e.loaded / e.total)
      }
      if (body) request.upload.onprogress = report
      else request.onprogress = report
      request.onerror = () => reject(new Error('The server cannot be reached'))
      request.onabort = () => reject(abortError())
      request.onload = () => {
        if (request.status >= 200 && request.status < 300) resolve(request)
        else if (request.status == 413) reject(new Error('Too large for the server'))
        else reject(new Error(request.statusText || `The server answered with ${request.status}`))
      }
      request.onloadend = () => o.signal?.removeEventListener('abort', abort)
      o.signal?.addEventListener('abort', abort)
      request.send(body)
    })
  }
  const urlOf = (key: string): string => `${base}/${encodeURIComponent(key)}`
  return {
    async upload(content, o) {
      const form = new FormData()
      if (o.directory) form.append('directory', o.directory)
      const type: string = o.contentType ?? content.type
      form.append('file', content.slice(0, content.size, type), o.fileName)
      const text: string = (await send('POST', base, o, form)).responseText
      let answer: any = text
      try {
        answer = JSON.parse(text)
      } catch {
        // plain text
      }
      const key = options.keyOf ? options.keyOf(answer) : (answer?.key ?? answer?.id ?? answer)
      if (key === null || key === undefined || key === '' || typeof key == 'object')
        throw new Error('The server did not return a key for the file')
      return String(key)
    },
    async download(key, o) {
      return (await send('GET', urlOf(key), o)).response as Blob
    },
    async delete(key) {
      await send('DELETE', urlOf(key))
    },
  }
}
