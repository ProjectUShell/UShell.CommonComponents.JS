import React, { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import FormField from '../controls/FormField'
import { LocalStoreDataSource } from '../data/LocalStoreDataSource'
import AfsDocuments from './AfsDocuments'
import AfsExplorer from './AfsExplorer'
import DataSourceDocuments from './DataSourceDocuments'
import DocumentList from './DocumentList'
import FileInput from './FileInput'
import FileUpload from './FileUpload'
import { FilePreviewContent } from './FilePreview'
import { afsPath, createAfsFileStore } from './afsFileStore'
import { fileItem, folderItem, nameMatcher, transferItems } from './explorer/afsOperations'
import { deleteDocument, documentFieldsOf, saveDocument, saveDocuments } from './documentRecords'
import {
  checkFile,
  describeRules,
  fileKindOf,
  fileNameError,
  formatFileSize,
  matchesAccept,
  uniqueFileName,
} from './fileModel'
import { FileStore, createMemoryFileStore } from './fileStore'

const file = (name: string, content = 'content', type = '') => new File([content], name, { type })
const sized = (name: string, size: number) => {
  const f = file(name)
  Object.defineProperty(f, 'size', { value: size })
  return f
}
const choose = (files: File[]) =>
  fireEvent.change(screen.getByTestId('file-input'), { target: { files } })
/** jsdom has no arrayBuffer / text of a Blob in every version */
const bytesOf = (blob: Blob): Promise<ArrayBuffer> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(blob)
  })
const textOf = async (blob: Blob) => new TextDecoder().decode(new Uint8Array(await bytesOf(blob)))

beforeEach(() => {
  localStorage.clear()
  if (!Blob.prototype.arrayBuffer)
    Blob.prototype.arrayBuffer = function () {
      return bytesOf(this)
    }
  URL.createObjectURL = vi.fn(() => 'blob:test')
  URL.revokeObjectURL = vi.fn()
})

describe('file model', () => {
  it('formats sizes', () => {
    expect(formatFileSize(512, 'en')).toBe('512 B')
    expect(formatFileSize(1536, 'en')).toBe('1.5 KB')
    expect(formatFileSize(1024 * 1024 - 1, 'en')).toBe('1 MB')
    expect(formatFileSize(1536, 'de')).toBe('1,5 KB')
    expect(formatFileSize(null)).toBe('')
  })

  it('matches accept lists and names the rules', () => {
    expect(matchesAccept(file('A.PDF'), '.pdf')).toBe(true)
    // without type of the browser: the extension decides
    expect(matchesAccept(file('a.png'), 'image/*')).toBe(true)
    expect(matchesAccept(file('a.exe'), '.pdf,image/*')).toBe(false)
    expect(describeRules({ accept: '.pdf,image/*', maxSize: 1048576, maxFiles: 3 }, 'en')).toBe(
      'PDF, images, up to 1 MB, at most 3 files',
    )
  })

  it('knows the kind of a file and treats html as text', () => {
    expect(fileKindOf('a.html', 'application/pdf')).toBe('text')
    expect(fileKindOf('scan', 'application/pdf')).toBe('pdf')
    expect(fileKindOf('a.xyz')).toBe('other')
  })

  it('checks files', () => {
    expect(checkFile(sized('a.pdf', 0))).toMatch(/empty/)
    expect(checkFile(sized('a.pdf', 2000), { maxSize: 1024 }, [], 'en')).toMatch(/Too large/)
    expect(checkFile(file('a.pdf'), {}, ['A.pdf'])).toMatch(/exists already/)
    expect(checkFile(file('a.pdf'), { duplicates: 'rename' }, ['A.pdf'])).toBeNull()
    expect(checkFile(file('b.pdf'), { maxFiles: 1 }, ['a.pdf'])).toMatch(/Only one/)
  })

  it('finds free names and refuses impossible ones', () => {
    expect(uniqueFileName('a.pdf', ['A.PDF', 'a (2).pdf'])).toBe('a (3).pdf')
    expect(uniqueFileName('.env', ['.env'])).toBe('.env (2)')
    expect(fileNameError('a/b')).toMatch(/not allowed/)
    expect(fileNameError('con.txt')).toMatch(/reserved/)
    expect(fileNameError('Contract 2026.pdf')).toBeNull()
  })
})

// ------------------------------------------------------------------------------------- AFS

/** an `IAfsRepository` in memory that answers like the UJMW endpoint */
function fakeAfs(pascalCase = false) {
  const files = new Map<string, number[]>()
  const operations = new Map<string, { key: string; push: boolean }>()
  const calls: string[] = []
  const removed: string[] = []
  const folders = new Set<string>()
  let otps = 0
  const open = (key: string, push: boolean) => {
    const otp = 'otp' + ++otps
    operations.set(otp, { key, push })
    return otp
  }
  const take = (otp: string) => {
    const o = operations.get(otp)
    operations.delete(otp)
    return o
  }
  const methods: any = {
    getCapabilities: () => ({
      return: {
        canCreateNewFile: true,
        canDeleteFile: true,
        canDownloadFileContent: true,
        canUpdateAttributes: true,
      },
    }),
    getAvailableAttributes: () => ({
      return: ['FileFullName', 'FileName', 'Directory', 'FileSizeBytes'].map((attributeName) => ({
        attributeName,
      })),
    }),
    tryBeginCreateNewFile: (a: any) => {
      const directory: string = a.attributeValues.Directory
      const key = directory.replace(/\/$/, '') + '/' + a.attributeValues.FileName
      if (files.has(key)) return { return: false }
      files.set(key, [])
      return { return: true, contentPushOtp: open(key, true), intendedFileKeyOnSuccess: key }
    },
    tryPushFileContent: (a: any) => {
      const o = take(a.contentPushOtp)
      if (!o?.push) return { return: false }
      files.get(o.key)!.push(...Array.from(atob(a.content)).map((c) => c.charCodeAt(0)))
      return { return: true, contentPushOtp: a.willContinuePush ? open(o.key, true) : null }
    },
    tryBeginPullFileContent: (a: any) =>
      files.has(a.fileKey)
        ? {
            return: true,
            contentType: 'text/plain',
            contentSizeBytes: files.get(a.fileKey)!.length,
            contentPullOtp: open(a.fileKey, false),
          }
        : { return: false },
    tryPullFileContent: (a: any) => {
      const o = take(a.contentPullOtp)
      if (!o || o.push) return { return: false }
      const part = files.get(o.key)!.slice(a.byteOffset, a.byteOffset + a.byteCount)
      return {
        return: true,
        content: btoa(String.fromCharCode(...part)),
        contentPullOtp: a.willContinuePull ? open(o.key, false) : null,
      }
    },
    contentOperationComplete: (a: any) => (take(a.contentPushOrPullOtp), {}),
    tryDeleteFile: (a: any) => ({ return: files.delete(a.key) }),
    getValueRange: (a: any) => {
      const all = new Set(folders)
      files.forEach((_, k) => {
        for (let p = k; (p = p.slice(0, p.lastIndexOf('/')));) all.add(p)
      })
      const parent: string = a.filter.slice(0, -2)
      return {
        return: Array.from(all).filter((f) => f.slice(0, f.lastIndexOf('/')) == parent),
        isReadOnly: false,
      }
    },
    tryAddToValueRange: (a: any) => ({ return: !!folders.add(a.valueToAdd) }),
    tryRemoveFromValueRange: (a: any) => {
      const inside = (k: string) => k.startsWith(a.valueToRemove + '/')
      if ([...Array.from(files.keys()), ...Array.from(folders)].some(inside))
        return { return: false }
      folders.delete(a.valueToRemove)
      removed.push(a.valueToRemove)
      return { return: true }
    },
    checkFileExists: (a: any) => ({ return: files.has(a.fileKey) }),
    searchFilesByAttribute: (a: any) => ({
      return: Array.from(files.keys())
        .filter((k) => (k.slice(0, k.lastIndexOf('/')) || '/') == a.attributesToFilter.Directory)
        .slice(a.skip, a.skip + a.limit),
    }),
    loadFileAttributes: (a: any) => ({
      return: a.fileKeys.map((k: string) => ({
        FileFullName: k,
        FileName: k.split('/').pop(),
        FileSizeBytes: String(files.get(k)!.length),
      })),
    }),
    updateAttributes: (a: any) => {
      const old: string = a.attributes.FileFullName
      const directory: string = a.attributes.Directory ?? old.slice(0, old.lastIndexOf('/'))
      const key =
        directory.replace(/\/$/, '') + '/' + (a.attributes.FileName ?? old.split('/').pop())
      if (files.has(key)) return { return: null }
      files.set(key, files.get(old)!)
      files.delete(old)
      return { return: { FileFullName: key } }
    },
  }
  const service = new Proxy(
    {},
    {
      get: (_, name: string) => async (args: any) => {
        calls.push(name)
        const answer: any = JSON.parse(JSON.stringify(methods[name](args)))
        if (!pascalCase) return answer
        return Object.fromEntries(
          Object.keys(answer).map((k) => [k[0].toUpperCase() + k.slice(1), answer[k]]),
        )
      },
    },
  )
  return { service, files, folders, operations, calls, methods, removed }
}

describe('createAfsFileStore', () => {
  it.each([false, true])('transfers contents in blocks (PascalCase: %s)', async (pascalCase) => {
    const afs = fakeAfs(pascalCase)
    const store = createAfsFileStore(afs.service, { directory: 'docs', chunkSize: 4 })
    const progress: number[] = []
    const key = await store.upload(file('ä.txt', 'Größe 123'), {
      fileName: 'ä.txt',
      directory: 'Person/42',
      onProgress: (p) => progress.push(p),
    })
    expect(key).toMatch(/^\/docs\/Person\/42\/[^/]+\/ä\.txt$/)
    expect(progress.length).toBe(3)
    expect(progress[2]).toBe(1)
    expect(await textOf(await store.download(key))).toBe('Größe 123')
    // nothing stays locked
    expect(afs.operations.size).toBe(0)
    await store.delete(key)
    await store.delete(key)
    expect(afs.files.size).toBe(0)
    // the own folder is gone, not the one of the person
    expect(afs.removed).toEqual([key.replace('/ä.txt', '')])
  })

  it('removes the incomplete file after cancel and failure', async () => {
    const afs = fakeAfs()
    const store = createAfsFileStore(afs.service, { chunkSize: 2 })
    const controller = new AbortController()
    await expect(
      store.upload(file('a.txt', 'abcdef'), {
        fileName: 'a.txt',
        signal: controller.signal,
        onProgress: () => controller.abort(),
      }),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect([afs.files.size, afs.operations.size]).toEqual([0, 0])

    afs.methods.tryPushFileContent = () => ({ fault: 'Disk full' })
    await expect(store.upload(file('a.txt'), { fileName: 'a.txt' })).rejects.toThrow('Disk full')
    expect(afs.files.size).toBe(0)
  })

  it('does not touch an existing file with the same name', async () => {
    const afs = fakeAfs()
    const store = createAfsFileStore(afs.service, { uniqueFolders: false })
    await store.upload(file('a.txt', 'first'), { fileName: 'a.txt' })
    await expect(store.upload(file('a.txt', 'x'), { fileName: 'a.txt' })).rejects.toThrow(/exists/)
    expect(await textOf(await store.download('/a.txt'))).toBe('first')
  })

  it('builds paths that stay inside', () => {
    expect(afsPath('a\\b', '../..', 'c:d', undefined)).toBe('/a/b/c_d')
    expect(afsPath()).toBe('/')
  })
})

// -------------------------------------------------------------------------------- components

describe('FileUpload', () => {
  it('checks files, limits parallel uploads and retries', async () => {
    let fail = true
    let running = 0
    let most = 0
    const upload = vi.fn(async (f: File) => {
      most = Math.max(most, ++running)
      await new Promise((r) => setTimeout(r, 5))
      running--
      if (f.name == 'b.pdf' && fail) throw new Error('Server is busy')
    })
    render(<FileUpload upload={upload} accept='.pdf' parallel={2} />)
    choose([file('a.pdf'), file('b.pdf'), file('c.pdf'), file('d.exe')])
    expect(await screen.findByText('Server is busy')).toBeTruthy()
    expect(screen.getByText(/This type is not allowed/)).toBeTruthy()
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(3))
    expect(most).toBe(2)
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Try b.pdf again' }))
    expect(await screen.findByText('3 uploaded, 1 not uploaded')).toBeTruthy()
  })

  it('cancels a running upload, also when it is removed', async () => {
    const signals: AbortSignal[] = []
    const upload = (_: File, task: any) =>
      new Promise((__, reject) => {
        signals.push(task.signal)
        task.signal.addEventListener('abort', () => reject(new DOMException('', 'AbortError')))
      })
    const { unmount } = render(<FileUpload upload={upload} />)
    choose([file('a.pdf'), file('b.pdf')])
    await waitFor(() => expect(signals.length).toBe(2))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel a.pdf' }))
    expect(await screen.findByText(/Cancelled/)).toBeTruthy()
    expect(signals.map((s) => s.aborted)).toEqual([true, false])
    unmount()
    expect(signals[1].aborted).toBe(true)
  })

  it('takes dropped files but no folders', async () => {
    const upload = vi.fn(async () => undefined)
    render(<FileUpload upload={upload} />)
    const entry = (f: File, isDirectory: boolean) => ({
      kind: 'file',
      getAsFile: () => f,
      webkitGetAsEntry: () => ({ isDirectory }),
    })
    fireEvent.drop(screen.getByRole('button', { name: 'Choose files' }), {
      dataTransfer: {
        types: ['Files'],
        items: [entry(file('a.pdf'), false), entry(file('folder'), true)],
      },
    })
    expect(screen.getByText(/Folders are not possible/)).toBeTruthy()
    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1))
  })
})

describe('FileInput', () => {
  const Form = ({ multiple = false }) => {
    const [files, setFiles] = useState<File[]>([])
    return (
      <FormField label='Contract'>
        <FileInput value={files} onChange={setFiles} accept='.pdf' multiple={multiple} />
      </FormField>
    )
  }
  it('replaces a single file and keeps it when the new one is not accepted', () => {
    render(<Form />)
    choose([file('a.pdf')])
    choose([file('b.exe')])
    expect(screen.getByText('a.pdf')).toBeTruthy()
    expect(screen.getByText(/b.exe: This type is not allowed/)).toBeTruthy()
    choose([file('b.pdf')])
    expect(screen.queryByText('a.pdf')).toBeNull()
    expect(screen.queryByText(/not allowed/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Remove b.pdf' }))
    expect(screen.queryByText('b.pdf')).toBeNull()
  })
  it('collects several files without duplicates', () => {
    render(<Form multiple />)
    choose([file('a.pdf')])
    choose([file('a.pdf'), file('b.pdf')])
    expect(
      within(screen.getByRole('list', { name: 'Selected files' })).getAllByRole('listitem').length,
    ).toBe(2)
  })
})

describe('FilePreviewContent', () => {
  it('shows html as text and never as page', async () => {
    const html = '<script>alert(1)</script>'
    const { container } = render(
      <FilePreviewContent
        document={{ id: '1', name: 'page.html', contentType: 'text/html' }}
        loadContent={async () => file('page.html', html, 'text/html')}
      />,
    )
    expect(await screen.findByText(html)).toBeTruthy()
    expect(container.querySelector('iframe, script')).toBeNull()
  })
  it('never uses the type of the server for a PDF', async () => {
    render(
      <FilePreviewContent
        document={{ id: '1', name: 'a.pdf' }}
        loadContent={async () => file('a.pdf', '<html>', 'text/html')}
      />,
    )
    expect(await screen.findByTitle('a.pdf')).toBeTruthy()
    expect((URL.createObjectURL as any).mock.calls[0][0].type).toBe('application/pdf')
  })
  it('asks before large files and offers a retry after an error', async () => {
    let fail = true
    const load = vi.fn(async () => {
      if (fail) throw new Error('Offline')
      return file('a.txt', 'Hello')
    })
    render(
      <FilePreviewContent
        document={{ id: '1', name: 'a.txt', size: 5000 }}
        maxAutoSize={1000}
        loadContent={load}
      />,
    )
    expect(load).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Show anyway' }))
    expect(await screen.findByText('Offline')).toBeTruthy()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Hello')).toBeTruthy()
  })
})

describe('DocumentList', () => {
  const documents = [
    { id: '1', name: 'Offer 10.txt', size: 10 },
    { id: '2', name: 'offer 9.txt', size: 2000 },
    { id: '3', name: 'Photo.png', size: 30, category: 'Private' },
  ]
  const names = () =>
    screen.getAllByRole('button', { name: /\.(txt|png)$/ }).map((b) => b.textContent)
  const load = async (d: any) => file(d.name, 'Text of ' + d.name)

  it('sorts naturally, searches and pages through the preview in this order', async () => {
    render(<DocumentList documents={documents} loadContent={load} />)
    expect(names()).toEqual(['offer 9.txt', 'Offer 10.txt', 'Photo.png'])
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'offer' } })
    expect(names().length).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: 'offer 9.txt' }))
    const dialog = await screen.findByRole('dialog', { name: 'offer 9.txt' })
    expect(within(dialog).getByText('1 of 2')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Next file' }))
    expect(await screen.findByText('Text of Offer 10.txt')).toBeTruthy()
  })

  it('renames without changing the extension and shows the reason of a failure', async () => {
    const onRename = vi.fn(async () => {
      throw new Error('Locked')
    })
    render(<DocumentList documents={documents} onRename={onRename} defaultView='tiles' />)
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Offer 10.txt' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }))
    const input = await screen.findByLabelText('Name')
    fireEvent.change(input, { target: { value: 'OFFER 9' } })
    expect(screen.getByText('A file with this name exists already')).toBeTruthy()
    fireEvent.change(input, { target: { value: 'Offer 11' } })
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(await screen.findByText('Locked')).toBeTruthy()
    expect(onRename).toHaveBeenCalledWith(documents[0], 'Offer 11.txt')
  })
})

// ----------------------------------------------------------------------- records and folders

const field = (name: string, type: string, extra: object = {}) =>
  ({ name, type, required: false, setabilityFlags: 7, ...extra }) as any
const personSchema = {
  name: 'Person',
  primaryKeyIndexName: 'Id',
  indices: [{ name: 'Id', unique: true, memberFieldNames: ['Id'] }],
  fields: [field('Id', 'Int32'), field('Name', 'String')],
  inheritedEntityName: null,
} as unknown as EntitySchema
const documentSchema = {
  name: 'PersonDocument',
  primaryKeyIndexName: 'Id',
  indices: [
    { name: 'Id', unique: true, memberFieldNames: ['Id'] },
    { name: 'PersonId', unique: false, memberFieldNames: ['PersonId'] },
  ],
  fields: [
    field('Id', 'Int32'),
    field('PersonId', 'Int32'),
    field('FileName', 'String', { identityLabel: true }),
    field('FileSize', 'Int64'),
    field('ContentType', 'String'),
    field('UploadedAt', 'DateTime'),
    field('FileKey', 'String', { systemInternal: true }),
    field('Remark', 'String'),
  ],
  inheritedEntityName: null,
} as unknown as EntitySchema
const schemaRoot = {
  entities: [personSchema, documentSchema],
  relations: [
    {
      name: 'Person',
      primaryEntityName: 'Person',
      foreignEntityName: 'PersonDocument',
      foreignKeyIndexName: 'PersonId',
      primaryNavigationName: 'Documents',
      foreignNavigationName: 'Person',
      isLookupRelation: false,
    },
  ],
  knownValueRanges: [],
} as unknown as SchemaRoot

const setup = () => {
  const dataSource = new LocalStoreDataSource('docs', documentSchema)
  const store = createMemoryFileStore()
  const remove = vi.spyOn(store, 'delete')
  const target = {
    dataSource,
    store,
    schemaRoot,
    parent: { entityName: 'Person', record: { Id: 7 } },
  }
  const records = async () => (await dataSource.getRecords()).page as any[]
  return { dataSource, store, remove, target, records }
}

describe('documents of a record', () => {
  it('finds the usual field names', () => {
    expect(documentFieldsOf(documentSchema)).toEqual({
      name: 'FileName',
      key: 'FileKey',
      size: 'FileSize',
      contentType: 'ContentType',
      modified: 'UploadedAt',
    })
    expect(documentFieldsOf(documentSchema, { name: 'Remark' }).name).toBe('Remark')
  })

  it('stores content and record, and deletes both', async () => {
    const { target, records, store, remove } = setup()
    const folders: any[] = []
    const upload = store.upload
    store.upload = (c, o) => (folders.push(o.directory), upload(c, o))
    await saveDocument(file('a.txt', 'Hello'), target)
    const [record] = await records()
    expect(record).toMatchObject({
      PersonId: 7,
      FileName: 'a.txt',
      FileSize: 5,
      ContentType: 'text/plain',
    })
    expect(folders).toEqual(['Person/7'])
    expect(await textOf(await store.download(record.FileKey))).toBe('Hello')
    await deleteDocument(record, target)
    expect(await records()).toEqual([])
    expect(remove).toHaveBeenCalledWith(record.FileKey)
  })

  it('removes the content when the record cannot be saved', async () => {
    const { target, dataSource, remove } = setup()
    dataSource.entityInsertMethod = () => Promise.reject('No permission')
    const result = await saveDocuments([file('a.txt'), file('b.txt')], target)
    expect(result.saved).toBe(0)
    expect(result.failed.map((f) => f.error)).toEqual(['No permission', 'No permission'])
    expect(remove).toHaveBeenCalledTimes(2)
  })

  it('keeps the content when the record cannot be deleted', async () => {
    const { target, dataSource, records, remove } = setup()
    await saveDocument(file('a.txt'), target)
    dataSource.entityDeleteMethod = () => Promise.resolve(false)
    await expect(deleteDocument((await records())[0], target)).rejects.toThrow('not deleted')
    expect(remove).not.toHaveBeenCalled()
  })
})

describe('DataSourceDocuments', () => {
  it('uploads, renames and only shows documents of the record', async () => {
    const { target, records } = setup()
    await saveDocument(file('other.txt'), {
      ...target,
      parent: { entityName: 'Person', record: { Id: 8 } },
    })
    render(<DataSourceDocuments {...target} />)
    expect(await screen.findByText('No documents')).toBeTruthy()
    choose([file('a.txt', 'Hello')])
    expect(await screen.findByRole('button', { name: 'a.txt' })).toBeTruthy()
    expect(screen.queryByText('other.txt')).toBeNull()
    // the entry of the queue is gone, the list shows the file
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Files' })).toBeNull())
    choose([file('A.txt')])
    expect(await screen.findByText('A file with this name exists already')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Tiles' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Actions for a.txt' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }))
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'b' } })
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }))
    expect(await screen.findByRole('button', { name: 'b.txt' })).toBeTruthy()
    expect((await records()).map((r) => r.FileName).sort()).toEqual(['b.txt', 'other.txt'])
  })

  it('does not add waiting files to another record', async () => {
    const { target, store, records } = setup()
    const started: string[] = []
    store.upload = (_, o) => {
      started.push(o.fileName)
      return new Promise((__, reject) =>
        o.signal!.addEventListener('abort', () => reject(new DOMException('', 'AbortError'))),
      )
    }
    const { rerender } = render(<DataSourceDocuments {...target} parallel={1} />)
    choose([file('a.txt'), file('b.txt')])
    await waitFor(() => expect(started).toEqual(['a.txt']))
    rerender(
      <DataSourceDocuments
        {...target}
        parallel={1}
        parent={{ entityName: 'Person', record: { Id: 8 } }}
      />,
    )
    await new Promise((r) => setTimeout(r, 20))
    expect(started).toEqual(['a.txt'])
    expect(await records()).toEqual([])
  })

  it('explains what is missing', () => {
    const { target } = setup()
    const { rerender } = render(
      <DataSourceDocuments {...target} parent={{ entityName: 'Person', record: {} }} />,
    )
    expect(screen.getByText(/Save the record first/)).toBeTruthy()
    rerender(<DataSourceDocuments {...target} parent={{ entityName: 'Car', record: {} }} />)
    expect(screen.getByText(/no relation from Car/)).toBeTruthy()
    rerender(<DataSourceDocuments {...target} fields={{ key: 'Nope' }} />)
    expect(screen.getByText(/no field for the key/)).toBeTruthy()
  })
})

describe('AfsDocuments', () => {
  it('shows a folder and offers only what the repository supports', async () => {
    const afs = fakeAfs()
    const store: FileStore & any = createAfsFileStore(afs.service, { uniqueFolders: false })
    await store.upload(file('a.txt', 'Hello'), { fileName: 'a.txt', directory: 'x' })
    await store.upload(file('b.txt', 'Hello'), { fileName: 'b.txt', directory: 'y' })
    render(<AfsDocuments store={store} directory='x' defaultView='tiles' />)
    expect(await screen.findByRole('button', { name: 'a.txt' })).toBeTruthy()
    expect(screen.queryByText('b.txt')).toBeNull()
    choose([file('c.txt')])
    expect(await screen.findByRole('button', { name: 'c.txt' })).toBeTruthy()
    expect(Array.from(afs.files.keys())).toEqual(['/x/a.txt', '/y/b.txt', '/x/c.txt'])
    expect(await store.rename('/x/a.txt', 'd.txt')).toBe('/x/d.txt')
  })
  it('is read only without the capabilities', async () => {
    const afs = fakeAfs()
    afs.files.set('/a.txt', [65])
    afs.methods.getCapabilities = () => ({ return: { canDownloadFileContent: true } })
    render(<AfsDocuments store={createAfsFileStore(afs.service)} defaultView='tiles' />)
    fireEvent.click(await screen.findByRole('button', { name: 'Actions for a.txt' }))
    expect((await screen.findAllByRole('menuitem')).map((m) => m.textContent)).toEqual([
      'Open',
      'Download',
    ])
    expect(screen.queryByTestId('file-input')).toBeNull()
  })
})

describe('afsOperations', () => {
  const setup = (keys: string[]) => {
    const afs = fakeAfs()
    keys.forEach((k, i) => afs.files.set(k, [65 + i]))
    const store = createAfsFileStore(afs.service, { uniqueFolders: false })
    const documentOf = (key: string) => ({ id: key, key, name: key.split('/').pop()! })
    const at = (key: string) => fileItem(key.slice(0, key.lastIndexOf('/')) || '/', documentOf(key))
    return { afs, store, at, keys: () => Array.from(afs.files.keys()).sort() }
  }

  it('merges folders and asks for files with the same name', async () => {
    const t = setup(['/a/x.txt', '/a/sub/y.txt', '/b/a/x.txt', '/b/a/z.txt'])
    t.afs.folders.add('/a/empty')
    const resolve = vi.fn(async () => 'keepBoth' as const)
    const result = await transferItems([folderItem('/a')], '/b', 'move', {
      store: t.store,
      resolve,
    })
    expect(result).toEqual({ done: 2, skipped: 0, failed: [], cancelled: false })
    expect(resolve).toHaveBeenCalledTimes(1)
    expect(t.keys()).toEqual(['/b/a/sub/y.txt', '/b/a/x (2).txt', '/b/a/x.txt', '/b/a/z.txt'])
    expect(Array.from(t.afs.folders)).toContain('/b/a/empty')
    expect(t.afs.removed).toEqual(expect.arrayContaining(['/a/sub', '/a/empty', '/a']))
  })

  it('keeps the folder of a skipped file and never puts a folder into itself', async () => {
    const t = setup(['/a/x.txt', '/b/a/x.txt'])
    const skipped = await transferItems([folderItem('/a')], '/b', 'move', { store: t.store })
    expect([skipped.skipped, skipped.failed]).toEqual([1, []])
    expect(t.keys()).toEqual(['/a/x.txt', '/b/a/x.txt'])
    const inside = await transferItems([folderItem('/a')], '/a/c', 'copy', { store: t.store })
    expect(inside.failed[0].message).toMatch(/into itself/)
  })

  it('replaces only when the new file is stored', async () => {
    const t = setup(['/a/x.txt', '/b/x.txt'])
    const operation = { store: t.store, resolve: async () => 'replace' as const }
    const create = t.afs.methods.tryBeginCreateNewFile
    t.afs.methods.tryBeginCreateNewFile = () => ({ fault: 'Disk full' })
    const failed = await transferItems([t.at('/a/x.txt')], '/b', 'copy', operation)
    expect(failed.failed).toEqual([{ name: 'x.txt', message: 'Disk full' }])
    expect(t.afs.files.get('/b/x.txt')).toEqual([66])
    t.afs.methods.tryBeginCreateNewFile = create
    await transferItems([t.at('/a/x.txt')], '/b', 'copy', operation)
    expect(t.keys()).toEqual(['/a/x.txt', '/b/x.txt'])
    expect(t.afs.files.get('/b/x.txt')).toEqual([65])
  })

  it('stops between two files when it is cancelled', async () => {
    const t = setup(['/a/1.txt', '/a/2.txt', '/b/9.txt'])
    const controller = new AbortController()
    const result = await transferItems([folderItem('/a')], '/b', 'move', {
      store: t.store,
      signal: controller.signal,
      onProgress: (done) => done == 1 && controller.abort(),
    })
    expect([result.cancelled, result.failed]).toEqual([true, []])
    expect(t.keys()).toEqual(['/a/2.txt', '/b/9.txt', '/b/a/1.txt'])
  })

  it('finds words and patterns', () => {
    expect(nameMatcher('plan 26')('Plan 2026.csv')).toBe(true)
    expect(nameMatcher('*.csv')('Plan.csv')).toBe(true)
    expect(nameMatcher('*.csv')('Plan.csv.txt')).toBe(false)
  })
})

describe('AfsExplorer', () => {
  const setup = (props: object = {}) => {
    const afs = fakeAfs()
    const add = (key: string) => afs.files.set(key, [65])
    ;['/shared/a.txt', '/shared/b.txt', '/shared/2026/a.txt', '/private/x.txt'].forEach(add)
    afs.folders.add('/shared/2026/empty')
    const store = createAfsFileStore(afs.service, { uniqueFolders: false })
    render(<AfsExplorer store={store} directory='shared' rootLabel='Shared' {...props} />)
    return { afs, store }
  }
  const folder = (name: string) => screen.findByRole('treeitem', { name: new RegExp(name) })
  const row = (name: string) => screen.findByRole('row', { name: new RegExp(name) })
  const button = (name: string, inside: HTMLElement = document.body) =>
    fireEvent.click(within(inside).getByRole('button', { name }))
  const dataTransfer = { setData: () => undefined, types: [] }
  const drag = (source: HTMLElement, target: HTMLElement, options: object = {}) => {
    fireEvent.dragStart(source, { dataTransfer })
    // jsdom has no DragEvent: the keys have to be added
    ;(['dragOver', 'drop'] as const).forEach((type) => {
      const event = createEvent[type](target, { dataTransfer })
      Object.entries(options).forEach(([k, value]) => Object.defineProperty(event, k, { value }))
      fireEvent(target, event)
    })
  }

  it('shows the folders below the start folder and navigates', async () => {
    const onPathChange = vi.fn()
    setup({ onPathChange })
    await row('b.txt')
    fireEvent.click(await folder('2026'))
    expect(onPathChange).toHaveBeenLastCalledWith('/2026')
    await waitFor(() => expect(screen.queryByRole('row', { name: /b.txt/ })).toBeNull())
    // a double click opens a folder of the list as well, the tree follows
    fireEvent.doubleClick(await row('empty'))
    expect(await screen.findByText('This folder is empty')).toBeTruthy()
    expect((await folder('empty')).getAttribute('aria-selected')).toBe('true')
    button('Back (Alt+Left)')
    expect(onPathChange).toHaveBeenLastCalledWith('/2026')
    fireEvent.keyDown(await row('a.txt'), { key: 'ArrowUp', altKey: true })
    await row('b.txt')
    expect(screen.queryByText('private')).toBeNull()
  })

  it('selects with mouse and keyboard', async () => {
    const onSelectionChange = vi.fn()
    setup({ onSelectionChange })
    const names = () => onSelectionChange.mock.lastCall![0].map((i: any) => i.name)
    // folders first
    fireEvent.click(await row('2026'))
    fireEvent.click(await row('b.txt'), { shiftKey: true })
    expect(names()).toEqual(['2026', 'a.txt', 'b.txt'])
    fireEvent.click(await row('a.txt'), { ctrlKey: true })
    expect(names()).toEqual(['2026', 'b.txt'])
    expect(screen.getByText(/2 selected/)).toBeTruthy()
    const first = await row('2026')
    first.focus()
    fireEvent.keyDown(first, { key: 'Home' })
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    expect(names()).toEqual(['a.txt'])
    fireEvent.keyDown(document.activeElement!, { key: 'b' })
    expect(names()).toEqual(['b.txt'])
    fireEvent.keyDown(document.activeElement!, { key: 'a', ctrlKey: true })
    expect(names().length).toBe(3)
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(names()).toEqual([])
  })

  it('creates, renames and deletes folders with their content', async () => {
    const { afs } = setup()
    await row('b.txt')
    button('New folder')
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '2026' } })
    expect(screen.getByText(/exists already/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'New' } })
    button('Create')
    await row('New')
    expect(afs.folders.has('/shared/New')).toBe(true)

    fireEvent.click(await row('2026'))
    fireEvent.keyDown(await row('2026'), { key: 'F2' })
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: '2027' } })
    button('Rename', screen.getByRole('dialog'))
    const renamed = await row('2027')
    expect(afs.files.has('/shared/2027/a.txt')).toBe(true)
    expect(screen.queryByRole('row', { name: /2026/ })).toBeNull()

    fireEvent.click(renamed)
    fireEvent.keyDown(renamed, { key: 'Delete' })
    const question = await screen.findByRole('alertdialog')
    expect(within(question).getByText(/1 file and 2 folders/)).toBeTruthy()
    button('Delete', question)
    await waitFor(() => expect(screen.queryByRole('row', { name: /2027/ })).toBeNull())
    expect(Array.from(afs.files.keys())).toEqual(
      expect.arrayContaining(['/private/x.txt', '/shared/a.txt', '/shared/b.txt']),
    )
    expect(afs.files.size).toBe(3)
  })

  it('moves by drag and drop and asks when the name exists', async () => {
    const { afs } = setup()
    drag(await row('b.txt'), await folder('2026'))
    await waitFor(() => expect(afs.files.has('/shared/2026/b.txt')).toBe(true))
    await waitFor(() => expect(screen.queryByRole('row', { name: /b.txt/ })).toBeNull())
    drag(await row('a.txt'), await row('2026'))
    button('Keep both', await screen.findByRole('alertdialog'))
    await waitFor(() => expect(afs.files.has('/shared/2026/a (2).txt')).toBe(true))
    expect(afs.files.has('/shared/a.txt')).toBe(false)
  })

  it('copies with Ctrl while dragging and with the clipboard', async () => {
    const { afs } = setup()
    drag(await row('b.txt'), await folder('2026'), { ctrlKey: true })
    await waitFor(() => expect(afs.files.get('/shared/2026/b.txt')).toEqual([65]))
    expect(afs.files.has('/shared/b.txt')).toBe(true)
    await waitFor(() => expect(screen.queryByText(/Copying/)).toBeNull())
    fireEvent.click(await row('b.txt'))
    fireEvent.copy(await row('b.txt'))
    fireEvent.paste(await row('b.txt'))
    await waitFor(() => expect(afs.files.has('/shared/b (2).txt')).toBe(true))
  })

  it('searches below the open folder', async () => {
    setup()
    await row('b.txt')
    fireEvent.change(screen.getByLabelText('Search in Shared'), { target: { value: 'a.txt' } })
    expect(await screen.findByText('2 found')).toBeTruthy()
    const found = screen.getByRole('grid', { name: 'Search results' })
    expect(within(found).getByText('Shared / 2026')).toBeTruthy()
  })

  it('offers nothing that changes files when it is read only', async () => {
    setup({ readOnly: true })
    const item = await row('b.txt')
    fireEvent.contextMenu(item)
    const menu = await screen.findByRole('menu')
    const entries = within(menu).getAllByRole('menuitem')
    expect(entries.map((e) => e.textContent)).toEqual([
      'OpenEnter',
      'Download',
      'Copy pathCtrl+Shift+C',
    ])
    ;['Upload', 'New folder', 'Move', 'Copy', 'Rename', 'Delete'].forEach((name) =>
      expect(screen.queryByRole('button', { name })).toBeNull(),
    )
    fireEvent.click(item)
    fireEvent.keyDown(item, { key: 'Delete' })
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('uploads into the open folder', async () => {
    const { afs } = setup({ defaultPath: '/2026' })
    await row('a.txt')
    button('Upload')
    choose([file('up.txt', 'new')])
    await row('up.txt')
    expect(afs.files.has('/shared/2026/up.txt')).toBe(true)
  })

  it('asks before an upload replaces a file and stores it in the folder it was started in', async () => {
    const { afs } = setup()
    let release: () => void = () => undefined
    const gate = new Promise<void>((r) => (release = r))
    const service: any = new Proxy(afs.service, {
      get: (t: any, name: string) => async (a: any) => {
        if (name == 'tryBeginCreateNewFile') await gate
        return t[name](a)
      },
    })
    document.body.innerHTML = ''
    render(
      <AfsExplorer
        store={createAfsFileStore(service, { uniqueFolders: false })}
        directory='shared'
      />,
    )
    await row('b.txt')
    choose([file('up.txt', 'new'), file('a.txt', 'new')])
    button('Replace', await screen.findByRole('alertdialog'))
    fireEvent.click(await folder('2026'))
    release()
    await waitFor(() => expect(afs.files.get('/shared/a.txt')?.length).toBe(3))
    await waitFor(() => expect(afs.files.get('/shared/up.txt')?.length).toBe(3))
    expect(afs.files.get('/shared/2026/a.txt')).toEqual([65])
    await waitFor(() => expect(afs.files.size).toBe(5))
  })
})
