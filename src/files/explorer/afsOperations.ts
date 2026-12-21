import { newGuid } from '../../utils/Guid'
import { AfsAttributes, AfsFileStore, afsPath } from '../afsFileStore'
import { DocumentInfo, fileExtension, uniqueFileName } from '../fileModel'
import { isAbortError, throwIfAborted } from '../fileStore'

/*
 * Move, copy, delete and search over folders. `IAfsRepository` only knows single files and empty
 * folders, so everything else is done file by file; every single file is either done or untouched.
 */

export type AfsDocument = DocumentInfo<AfsAttributes>

/** a file or folder; `path` is relative to the start folder of the explorer */
export type AfsItem =
  | { kind: 'folder'; path: string; name: string }
  | { kind: 'file'; path: string; name: string; document: AfsDocument }

export interface AfsConflict {
  name: string
  /** the folder that contains a file with this name already */
  folder: string
  source: Pick<AfsDocument, 'size' | 'modified'>
  existing: AfsDocument
}
export type AfsConflictAnswer = 'replace' | 'keepBoth' | 'skip'

export interface AfsOperation {
  store: AfsFileStore
  /** the start folder, all paths are relative to it */
  directory?: string
  signal?: AbortSignal
  onProgress?: (done: number, total: number, name: string) => void
  /** what happens to a file whose name exists already; null cancels everything */
  resolve?: (conflict: AfsConflict) => Promise<AfsConflictAnswer | null>
  /** false: the file must neither be moved nor deleted */
  canChange?: (document: AfsDocument) => boolean
}

export interface AfsOperationResult {
  /** files */
  done: number
  skipped: number
  failed: { name: string; message: string }[]
  cancelled: boolean
}

export const parentOf = (path: string): string => path.slice(0, path.lastIndexOf('/')) || '/'
/** the folder itself and everything above, from the root */
export const pathsTo = (path: string): string[] =>
  path == '/' ? ['/'] : [...pathsTo(parentOf(path)), path]
export const isSameOrBelow = (path: string, folder: string): boolean =>
  folder == '/' ||
  path.toLowerCase() == folder.toLowerCase() ||
  path.toLowerCase().startsWith(folder.toLowerCase() + '/')
export const sameName = (a: string, b: string): boolean => a.toLowerCase() == b.toLowerCase()
export const messageOf = (e: any): string => String(e?.message ?? e)

export const folderItem = (path: string): AfsItem => ({
  kind: 'folder',
  path,
  name: path.slice(path.lastIndexOf('/') + 1),
})
export const fileItem = (folder: string, document: AfsDocument): AfsItem => ({
  kind: 'file',
  // not afsPath: the name is only shown and compared, the key addresses the file
  path: (folder == '/' ? '' : folder) + '/' + document.name,
  name: document.name,
  document,
})

type FileItem = Extract<AfsItem, { kind: 'file' }>

export interface AfsScan {
  files: FileItem[]
  /** parents before their children */
  folders: string[]
}

/** everything inside the items, the items included */
export async function scanItems(items: AfsItem[], o: AfsOperation): Promise<AfsScan> {
  const result: AfsScan = { files: [], folders: [] }
  const open: string[] = []
  items.forEach((i) => (i.kind == 'file' ? result.files.push(i) : open.push(i.path)))
  while (open.length > 0) {
    throwIfAborted(o.signal)
    const path: string = open.shift()!
    result.folders.push(path)
    const at: string = afsPath(o.directory, path)
    const [folders, files] = await Promise.all([o.store.folders(at), o.store.list(at)])
    folders.names.forEach((n) => open.push(afsPath(path, n)))
    files.forEach((d) => result.files.push(fileItem(path, d) as FileItem))
  }
  return result
}

/**
 * Puts a new file in the place of an existing one: the old one gets another name first and is only
 * deleted when `put` was successful, otherwise it gets its name back.
 */
export async function replaceFile(
  store: AfsFileStore,
  existing: AfsDocument,
  put: () => Promise<unknown>,
): Promise<void> {
  const extension: string = fileExtension(existing.name)
  const suffix: string = extension ? existing.name.slice(-extension.length - 1) : ''
  const base: string = existing.name.slice(0, existing.name.length - suffix.length)
  // with the extension: a server may refuse others
  const asideName: string = `${base}~${newGuid().slice(0, 8)}${suffix}`
  const aside: string = await store.rename(existing.key!, asideName)
  try {
    await put()
  } catch (e) {
    try {
      await store.rename(aside, existing.name)
    } catch {
      throw new Error(`${messageOf(e)} The former file is now called ${asideName}.`)
    }
    throw e
  }
  try {
    await store.delete(aside)
  } catch {
    throw new Error(`Replaced, but the former file could not be deleted: ${asideName}`)
  }
}

const emptyResult = (): AfsOperationResult => ({
  done: 0,
  skipped: 0,
  failed: [],
  cancelled: false,
})

/** runs the steps and turns a cancellation into a result */
async function collect(
  work: (result: AfsOperationResult) => Promise<void>,
): Promise<AfsOperationResult> {
  const result: AfsOperationResult = emptyResult()
  try {
    await work(result)
  } catch (e) {
    if (!isAbortError(e)) throw e
    result.cancelled = true
  }
  return result
}

/**
 * Moves or copies files and folders to `target`. Folders that exist there are merged; for files the
 * caller decides (`resolve`, default: skip). `newName` renames the only item on the way.
 */
export function transferItems(
  items: AfsItem[],
  target: string,
  mode: 'move' | 'copy',
  o: AfsOperation,
  newName?: string,
): Promise<AfsOperationResult> {
  const { store, signal } = o
  const at = (path: string) => afsPath(o.directory, path)
  return collect(async (result) => {
    const steps: { file: FileItem; folder: string; name: string }[] = []
    const created: string[] = []
    const emptied: string[] = []
    for (const item of items) {
      const name: string = newName ?? item.name
      if (mode == 'move' && parentOf(item.path) == target && name == item.name) continue
      if (item.kind == 'file') {
        steps.push({ file: item, folder: target, name })
        continue
      }
      if (isSameOrBelow(target, item.path)) {
        result.failed.push({ name: item.name, message: 'A folder cannot be put into itself' })
        continue
      }
      let folderName: string = name
      if (parentOf(item.path) == target) {
        const siblings: string[] = (await store.folders(at(target))).names
        if (mode == 'copy') folderName = uniqueFileName(name, siblings)
        else if (siblings.some((s) => sameName(s, name))) {
          result.failed.push({ name: item.name, message: `${name} exists already` })
          continue
        }
      }
      const root: string = afsPath(target, folderName)
      const scan: AfsScan = await scanItems([item], o)
      const moved = (path: string) => afsPath(root, path.slice(item.path.length))
      created.push(...scan.folders.map(moved))
      if (mode == 'move') emptied.push(...scan.folders)
      scan.files.forEach((f) =>
        steps.push({ file: f, folder: moved(parentOf(f.path)), name: f.name }),
      )
    }

    // also the empty ones; children come after their parents
    for (const path of created) {
      throwIfAborted(signal)
      await store.createFolder(at(path))
    }
    const existing: { [folder: string]: AfsDocument[] } = {}
    let count = 0
    for (const step of steps) {
      const { file, folder } = step
      const d: AfsDocument = file.document
      o.onProgress?.(count++, steps.length, file.name)
      throwIfAborted(signal)
      if (mode == 'move' && o.canChange?.(d) === false) {
        result.failed.push({ name: file.name, message: 'This file cannot be changed' })
        continue
      }
      try {
        existing[folder] = existing[folder] ?? (await store.list(at(folder)))
        const names: string[] = existing[folder].map((e) => e.name)
        const conflict = existing[folder].find((e) => sameName(e.name, step.name))
        let name: string = step.name
        let replaced: AfsDocument | undefined
        if (conflict) {
          const answer: AfsConflictAnswer | null =
            conflict.key == d.key
              ? // copy next to the original
                'keepBoth'
              : o.resolve
                ? await o.resolve({ name, folder, source: d, existing: conflict })
                : 'skip'
          if (!answer) {
            result.cancelled = true
            return
          }
          if (answer == 'skip') {
            result.skipped++
            continue
          }
          if (answer == 'keepBoth') name = uniqueFileName(name, names)
          else replaced = conflict
        }
        const put = async (): Promise<string> => {
          if (mode == 'move') return store.move(d.key!, at(folder), name)
          const content: Blob = await store.download(d.key!, { signal })
          return store.upload(content, {
            fileName: name,
            contentType: d.contentType || content.type,
            directory: at(folder),
            signal,
          })
        }
        let key = ''
        if (replaced) await replaceFile(store, replaced, async () => (key = await put()))
        else key = await put()
        existing[folder] = existing[folder]
          .filter((e) => e !== replaced)
          .concat({ ...d, id: key, key, name })
        result.done++
      } catch (e) {
        if (isAbortError(e)) throw e
        result.failed.push({ name: file.name, message: messageOf(e) })
      }
    }
    o.onProgress?.(steps.length, steps.length, '')
    await removeFolders(emptied, o, result)
  })
}

/** deepest first; a folder with files that stayed is no additional problem */
async function removeFolders(paths: string[], o: AfsOperation, result: AfsOperationResult) {
  const incomplete: boolean = result.skipped + result.failed.length > 0
  for (const path of [...paths].reverse()) {
    throwIfAborted(o.signal)
    try {
      await o.store.deleteFolder(afsPath(o.directory, path))
    } catch (e) {
      if (!incomplete) result.failed.push({ name: path, message: messageOf(e) })
    }
  }
}

/** deletes exactly what `scanItems` found: a file that was added in the meantime keeps its folder */
export function deleteScan(scan: AfsScan, o: AfsOperation): Promise<AfsOperationResult> {
  return collect(async (result) => {
    let count = 0
    for (const file of scan.files) {
      throwIfAborted(o.signal)
      o.onProgress?.(count++, scan.files.length, file.name)
      try {
        if (o.canChange?.(file.document) === false) throw new Error('This file cannot be changed')
        await o.store.delete(file.document.key!)
        result.done++
      } catch (e) {
        result.failed.push({ name: file.name, message: messageOf(e) })
      }
    }
    await removeFolders(scan.folders, o, result)
  })
}

/** all words are part of the name, or a pattern with * and ? */
export function nameMatcher(text: string): (name: string) => boolean {
  const query: string = text.trim().toLowerCase()
  if (/[*?]/.test(query)) {
    const pattern: string = query
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*+/g, '.*')
      .replace(/\?/g, '.')
    const regex = new RegExp(`^${pattern}$`)
    return (name) => regex.test(name.toLowerCase())
  }
  const words: string[] = query.split(/\s+/)
  return (name) => words.every((w) => name.toLowerCase().includes(w))
}

/** searches a folder and everything below; returns whether the limit was reached */
export async function searchItems(
  folder: string,
  text: string,
  o: AfsOperation,
  onFound: (items: AfsItem[]) => void,
  limit = 500,
): Promise<boolean> {
  const matches = nameMatcher(text)
  const open: string[] = [folder]
  let count = 0
  const visit = async (path: string) => {
    const at: string = afsPath(o.directory, path)
    const [folders, files] = await Promise.all([o.store.folders(at), o.store.list(at)])
    throwIfAborted(o.signal)
    const paths: string[] = folders.names.map((n) => afsPath(path, n))
    open.push(...paths)
    const found: AfsItem[] = [
      ...paths.map(folderItem).filter((i) => matches(i.name)),
      ...files.filter((d) => matches(d.name)).map((d) => fileItem(path, d)),
    ].slice(0, limit - count)
    count += found.length
    if (found.length > 0) onFound(found)
  }
  while (open.length > 0 && count < limit) {
    throwIfAborted(o.signal)
    // a few folders at the same time, the upper levels first
    await Promise.all(open.splice(0, 4).map(visit))
  }
  return count >= limit
}
