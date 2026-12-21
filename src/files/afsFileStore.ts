import { newGuid } from '../utils/Guid'
import { DocumentInfo, contentTypeOf } from './fileModel'
import { FileStore, FileTransferOptions, FileUploadOptions, throwIfAborted } from './fileStore'

/*
 * Client for `IAfsRepository` of the AbstractFileSystem (https://github.com/KornSW/AbstractFileSystem):
 * one interface for folders, FTP, Git, OneDrive, ... The backend publishes it as UJMW endpoint,
 * contents are transferred in blocks with one-time passwords.
 */

/** attributes of a file by name (`FileName`, `Directory`, `FileSizeBytes`, ...) */
export type AfsAttributes = { [attributeName: string]: string }

/** `AfsRepositoryCapabilities` (the names are the ones of the interface) */
export interface AfsCapabilities {
  canListFilesAndAttributes?: boolean
  canSearchFilesByContent?: boolean
  canUpdateKeys?: boolean
  canUpdateAttributes?: boolean
  canLoadThumnails?: boolean
  canCreateNewFile?: boolean
  canCreateOverwriteFile?: boolean
  canAppendContent?: boolean
  canDeleteFile?: boolean
  canDownloadFileContent?: boolean
}

export interface AfsFileStoreOptions {
  /** folder for everything this store reads and creates, e.g. `/documents` (default: the root) */
  directory?: string
  /** bytes per request (default 512 KB) */
  chunkSize?: number
  /**
   * true (default): every upload gets its own folder, so equal names never collide.
   * false: the file is stored directly in the directory; an existing name is an error
   */
  uniqueFolders?: boolean
  /** further attributes of new files the repository asks for */
  attributes?: (options: FileUploadOptions) => AfsAttributes
}

/** the direct subfolders of a folder */
export interface AfsFolders {
  names: string[]
  /** folders can neither be created nor deleted */
  readOnly: boolean
}

/** a `FileStore` over an `IAfsRepository` that also knows folders; all paths are relative to `directory` */
export interface AfsFileStore extends FileStore {
  getCapabilities(): Promise<AfsCapabilities>
  /** the files of a folder (without subfolders) */
  list(directory?: string): Promise<DocumentInfo<AfsAttributes>[]>
  /** renames a file and returns the new key */
  rename(key: string, newName: string): Promise<string>
  /** moves a file to another folder (created when missing), optionally with a new name; returns the new key */
  move(key: string, directory: string, newName?: string): Promise<string>
  folders(directory?: string): Promise<AfsFolders>
  createFolder(directory: string): Promise<void>
  /** only an empty folder can be deleted */
  deleteFolder(directory: string): Promise<void>
  /** a small PNG image, null when the repository offers none */
  thumbnail(key: string, sizePx: number): Promise<Blob | null>
}

const pageSize = 200

/** reads a property in any casing (the serializer of the backend decides) */
function read(object: any, name: string): any {
  if (!object || typeof object != 'object') return undefined
  if (name in object) return object[name]
  const found = Object.keys(object).find((k) => k.toLowerCase() == name.toLowerCase())
  return found === undefined ? undefined : object[found]
}

function toBase64(bytes: Uint8Array): string {
  let text = ''
  // in parts: the number of arguments of a call is limited
  for (let i = 0; i < bytes.length; i += 0x8000)
    text += String.fromCharCode(...Array.from(bytes.subarray(i, i + 0x8000)))
  return btoa(text)
}

function fromBase64(text: string): Uint8Array {
  const raw: string = atob(text)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

/** `/a/b` from parts with any slashes; `..` is dropped, characters that are not allowed become `_` */
export function afsPath(...parts: (string | undefined)[]): string {
  const segments: string[] = parts
    .flatMap((p) => (p ?? '').split(/[\\/]/))
    // eslint-disable-next-line no-control-regex
    .map((s) => s.replace(/[:*?"<>|\u0000-\u001f]/g, '_').trim())
    .filter((s) => s && !/^\.+$/.test(s))
  return '/' + segments.join('/')
}

/**
 * Keeps contents in an `IAfsRepository`. `service` is what `widgetHost.createServiceProxy(url,
 * tokenSourceUid)` or `createServiceProxy(url)` returns; the keys are the ones of the repository.
 *
 * @example
 * const files = createAfsFileStore(host.createServiceProxy(moduleUrl + '/api/v1/files', tokenSourceUid))
 * <DataSourceDocuments store={files} ... />
 */
export function createAfsFileStore(
  service: object,
  options: AfsFileStoreOptions = {},
): AfsFileStore {
  const { uniqueFolders = true } = options
  const chunkSize: number = Math.max(1, options.chunkSize ?? 512 * 1024)

  const call = async (method: string, args: object = {}): Promise<any> => {
    const answer: any = await (service as any)[method](args)
    const fault: unknown = answer ? read(answer, 'fault') : 'The server did not answer'
    if (fault) throw new Error(String((fault as any)?.message ?? fault))
    return answer
  }
  const result = async (method: string, args?: object) => read(await call(method, args), 'return')
  /** ends an operation that will not be continued: the file would stay locked */
  const release = async (otp?: string) => {
    if (otp)
      await call('contentOperationComplete', { contentPushOrPullOtp: otp }).catch(() => undefined)
  }

  /** deletes a file and the folder that was created only for it (`uniqueFolders`) */
  const removeFile = async (key: string): Promise<boolean> => {
    const deleted: boolean = !!(await result('tryDeleteFile', { key }))
    const folder: string = key.slice(0, key.lastIndexOf('/'))
    if (deleted && /\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(folder))
      await call('tryRemoveFromValueRange', {
        attributeName: 'Directory',
        valueToRemove: folder,
      }).catch(() => undefined)
    return deleted
  }

  const documentOf = (attributes: any, key: string): DocumentInfo<AfsAttributes> => {
    const name: string = read(attributes, 'FileName') || key.split('/').pop() || key
    const size: unknown = read(attributes, 'FileSizeBytes')
    return {
      id: key,
      key,
      name,
      size: size === undefined || size === null || size === '' ? undefined : Number(size),
      contentType: read(attributes, 'MimeType') || contentTypeOf(name),
      modified: read(attributes, 'TimeOfLastWrite') || read(attributes, 'TimeOfCreation'),
      record: attributes,
    }
  }

  let attributeNames: Promise<string[]> | undefined
  /** the first one is the key of a file */
  const getAttributeNames = (): Promise<string[]> => {
    if (!attributeNames) {
      attributeNames = result('getAvailableAttributes').then((list) =>
        (list ?? []).map((a: any) => String(read(a, 'AttributeName'))),
      )
      // a failed request is tried again the next time
      attributeNames.catch(() => (attributeNames = undefined))
    }
    return attributeNames
  }

  return {
    async upload(content, o) {
      throwIfAborted(o.signal)
      const begin: any = await call('tryBeginCreateNewFile', {
        attributeValues: {
          ...options.attributes?.(o),
          Directory: afsPath(options.directory, o.directory, uniqueFolders ? newGuid() : undefined),
          FileName: o.fileName,
        },
        contentType: o.contentType || content.type || contentTypeOf(o.fileName),
      })
      if (!read(begin, 'return'))
        throw new Error(
          uniqueFolders
            ? 'The server does not accept this file'
            : 'The server does not accept this file, or the name exists already',
        )
      const key: string = read(begin, 'intendedFileKeyOnSuccess')
      let otp: string | undefined = read(begin, 'contentPushOtp')
      try {
        let position = 0
        do {
          throwIfAborted(o.signal)
          const end: number = Math.min(position + chunkSize, content.size)
          const bytes = new Uint8Array(await content.slice(position, end).arrayBuffer())
          const pushed: any = await call('tryPushFileContent', {
            contentPushOtp: otp,
            content: toBase64(bytes),
            willContinuePush: end < content.size,
          })
          if (!read(pushed, 'return')) throw new Error('The server ended the upload')
          position = end
          otp = position < content.size ? read(pushed, 'contentPushOtp') : undefined
          o.onProgress?.(content.size == 0 ? 1 : position / content.size)
        } while (position < content.size)
        return key
      } catch (e) {
        // no incomplete file stays behind
        await release(otp)
        await removeFile(key).catch(() => undefined)
        throw e
      }
    },

    async download(key, o: FileTransferOptions = {}) {
      throwIfAborted(o.signal)
      const begin: any = await call('tryBeginPullFileContent', { fileKey: key })
      if (!read(begin, 'return')) throw new Error('The file does not exist any more or is in use')
      const size: number = Number(read(begin, 'contentSizeBytes') ?? 0)
      const type: string = read(begin, 'contentType') || contentTypeOf(key)
      let otp: string | undefined = read(begin, 'contentPullOtp')
      const parts: Uint8Array[] = []
      try {
        let position = 0
        while (position < size) {
          throwIfAborted(o.signal)
          const count: number = Math.min(chunkSize, size - position)
          const more: boolean = position + count < size
          const pulled: any = await call('tryPullFileContent', {
            contentPullOtp: otp,
            willContinuePull: more,
            byteOffset: position,
            byteCount: count,
          })
          otp = more ? read(pulled, 'contentPullOtp') : undefined
          const bytes: Uint8Array = fromBase64(read(pulled, 'content') ?? '')
          if (!read(pulled, 'return') || bytes.length != count)
            throw new Error('The server ended the download')
          parts.push(bytes)
          position += count
          o.onProgress?.(position / size)
        }
        return new Blob(parts as BlobPart[], { type })
      } finally {
        await release(otp)
      }
    },

    async delete(key) {
      if (await removeFile(key)) return
      // gone already: that is what was asked for
      if (await result('checkFileExists', { fileKey: key }))
        throw new Error('The file cannot be deleted')
    },

    async getCapabilities() {
      const raw: any = (await result('getCapabilities')) ?? {}
      const capabilities: any = {}
      Object.keys(raw).forEach((k) => (capabilities[k[0].toLowerCase() + k.slice(1)] = raw[k]))
      return capabilities
    },

    async list(directory) {
      const names: string[] = await getAttributeNames()
      const wanted = ['FileName', 'FileSizeBytes', 'MimeType', 'TimeOfLastWrite', 'TimeOfCreation']
      const included: string[] = names.filter((n, i) => i == 0 || wanted.includes(n))
      const documents: DocumentInfo<AfsAttributes>[] = []
      for (let skip = 0; ; skip += pageSize) {
        const keys: string[] =
          (await result('searchFilesByAttribute', {
            attributesToFilter: { Directory: afsPath(options.directory, directory) },
            sortingAttributeName: names[0],
            limit: pageSize,
            skip,
          })) ?? []
        if (keys.length > 0) {
          const attributes: any[] =
            (await result('loadFileAttributes', {
              fileKeys: keys,
              includedAttributeNames: included,
            })) ?? []
          keys.forEach((key, i) => documents.push(documentOf(attributes[i], key)))
        }
        if (keys.length < pageSize) return documents
      }
    },

    async rename(key, newName) {
      const names: string[] = await getAttributeNames()
      const changed: any = await result('updateAttributes', {
        attributes: { [names[0]]: key, FileName: newName },
      })
      if (!changed) throw new Error('The file cannot be renamed. Does the name exist already?')
      return read(changed, names[0]) ?? key
    },

    async move(key, directory, newName) {
      const names: string[] = await getAttributeNames()
      const target: string = afsPath(options.directory, directory)
      // the answer only contains what differs from the request
      const changed: any = await result('updateAttributes', {
        attributes: {
          [names[0]]: key,
          Directory: target,
          ...(newName ? { FileName: newName } : {}),
        },
      })
      if (!changed) throw new Error('The file cannot be moved. Does the name exist there already?')
      if ((read(changed, 'Directory') ?? target) != target)
        throw new Error('The server does not move files')
      return read(changed, names[0]) ?? key
    },

    async folders(directory) {
      const parent: string = afsPath(options.directory, directory)
      const answer: any = await call('getValueRange', {
        attributeName: 'Directory',
        filter: parent == '/' ? '/*' : parent + '/*',
      })
      const values: string[] | null = read(answer, 'return')
      // null: the repository has no folders
      if (!values) return { names: [], readOnly: true }
      const names: string[] = values
        .map((v) => v.replace(/\/+$/, ''))
        // some repositories also return deeper levels
        .filter(
          (v) => (v.slice(0, v.lastIndexOf('/')) || '/').toLowerCase() == parent.toLowerCase(),
        )
        .map((v) => v.slice(v.lastIndexOf('/') + 1))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
      return { names, readOnly: !!read(answer, 'isReadOnly') }
    },

    async createFolder(directory) {
      const valueToAdd: string = afsPath(options.directory, directory)
      if (!(await result('tryAddToValueRange', { attributeName: 'Directory', valueToAdd })))
        throw new Error('The folder cannot be created')
    },

    async deleteFolder(directory) {
      const valueToRemove: string = afsPath(options.directory, directory)
      if (!(await result('tryRemoveFromValueRange', { attributeName: 'Directory', valueToRemove })))
        throw new Error('The folder cannot be deleted. Is it empty?')
    },

    async thumbnail(key, sizePx) {
      const content: string | null = await result('loadThumnail', {
        fileKey: key,
        sizePx,
        square: false,
      })
      return content ? new Blob([fromBase64(content)] as BlobPart[], { type: 'image/png' }) : null
    },
  }
}
