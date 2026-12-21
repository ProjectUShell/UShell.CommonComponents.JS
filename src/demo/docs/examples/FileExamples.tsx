import React, { useEffect, useMemo, useState } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import {
  AfsDocuments,
  AfsExplorer,
  AfsItem,
  Button,
  createAfsFileStore,
  createMemoryFileStore,
  DataSourceDocuments,
  DataSourceForm,
  DocumentInfo,
  DocumentList,
  FileDropZone,
  FileInput,
  FilePreview,
  FilePreviewContent,
  FileStore,
  FileUpload,
  FileUploadList,
  FormField,
  formatFileSize,
  LocalStoreDataSourceManager,
  RadioGroup,
  saveDocument,
  saveDocuments,
  showToast,
  useFileUpload,
} from '../../../index'

// ------------------------------------------------------------------- FileInput

const MB = 1024 * 1024

// #region InputSingle
export const InputSingle = () => {
  const [files, setFiles] = useState<File[]>([])
  return (
    <FormField label='Contract' required className='max-w-xl'>
      <FileInput value={files} onChange={setFiles} accept='.pdf' maxSize={10 * MB} />
    </FormField>
  )
}
// #endregion
// #region InputMultiple
export const InputMultiple = () => {
  const [files, setFiles] = useState<File[]>([])
  return (
    <FormField label='Attachments' className='max-w-xl'>
      <FileInput value={files} onChange={setFiles} multiple maxFiles={3} duplicates='rename' />
    </FormField>
  )
}
// #endregion
// #region InputLarge
export const InputLarge = () => (
  <FormField label='Photos' className='max-w-xl'>
    <FileInput
      multiple
      size='large'
      accept='image/*'
      buttonLabel='Choose photos'
      description='Best with daylight'
    />
  </FormField>
)
// #endregion
// #region InputCheck
export const InputCheck = () => (
  <FormField label='Payroll file' description='Name: payroll-YYYY-MM.csv' className='max-w-xl'>
    <FileInput
      accept='.csv'
      check={(file) =>
        /^payroll-\d{4}-\d{2}\.csv$/i.test(file.name)
          ? null
          : 'The name must be payroll-YYYY-MM.csv'
      }
    />
  </FormField>
)
// #endregion
// #region InputStates
const example = [new File(['Example'], 'contract.pdf', { type: 'application/pdf' })]

export const InputStates = () => (
  <div className='grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2'>
    <FormField label='With a file'>
      <FileInput defaultValue={example} />
    </FormField>
    <FormField label='Error' error='Choose the signed contract'>
      <FileInput />
    </FormField>
    <FormField label='Disabled' disabled>
      <FileInput defaultValue={example} />
    </FormField>
    <FormField label='Read only'>
      <FileInput defaultValue={example} readOnly />
    </FormField>
  </div>
)
// #endregion

// ------------------------------------------------------------------ FileUpload

// #region UploadBasic
// contents in memory, slow enough to see the progress
const store: FileStore = createMemoryFileStore({ duration: 2000 })

export const UploadBasic = () => (
  <FileUpload
    accept='.pdf,.txt,image/*'
    maxSize={10 * MB}
    upload={(file, task) => store.upload(file, { ...task, fileName: task.name })}
    onUploaded={(item) => showToast(`${item.name} was uploaded`)}
  />
)
// #endregion
// #region UploadFailure
export const UploadFailure = () => {
  const attempts = useMemo(() => new Map<string, number>(), [])
  return (
    <FileUpload
      size='small'
      upload={async (file) => {
        const attempt = (attempts.get(file.name) ?? 0) + 1
        attempts.set(file.name, attempt)
        await new Promise((r) => setTimeout(r, 800))
        // the text is shown at the file
        if (attempt == 1) throw new Error('The server is busy')
      }}
    />
  )
}
// #endregion
// #region UploadExisting
export const UploadExisting = () => (
  <FileUpload
    size='small'
    maxFiles={4}
    existingNames={['offer.pdf', 'contract.pdf']}
    duplicates='rename'
    parallel={1}
    upload={(file, task) => store.upload(file, { ...task, fileName: task.name })}
  />
)
// #endregion
// #region UploadPaste
export const UploadPaste = () => (
  <FileUpload
    size='small'
    pasteAnywhere
    title='Drop or paste a screenshot, or'
    accept='image/*'
    upload={(file, task) => store.upload(file, { ...task, fileName: task.name })}
  />
)
// #endregion
// #region UploadDisabled
export const UploadDisabled = () => <FileUpload disabled upload={async () => undefined} />
// #endregion
// #region UploadHook
export const UploadHook = () => {
  const upload = useFileUpload({
    maxSize: 10 * MB,
    upload: (file, task) => store.upload(file, { ...task, fileName: task.name }),
  })
  return (
    <FileDropZone onFiles={upload.add} className='border border-border p-4'>
      <p className='m-0 mb-2 text-sm text-fg'>
        The whole card takes dropped files. {upload.busy ? 'Uploading ...' : ''}
      </p>
      <FileUploadList upload={upload} />
    </FileDropZone>
  )
}
// #endregion
// #region DropZoneOnly
export const DropZoneOnly = () => {
  const [text, setText] = useState('')
  return (
    <div className='flex flex-col gap-2'>
      <FileDropZone
        accept='.csv,.txt'
        multiple={false}
        description='The file is only read, not uploaded'
        onFiles={async ([file]) =>
          setText(`${file.name}, ${formatFileSize(file.size)}: ${(await file.text()).slice(0, 80)}`)
        }
      />
      {text && <p className='m-0 text-sm text-fg'>{text}</p>}
    </div>
  )
}
// #endregion

// ---------------------------------------------------------------- example files

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">
<rect width="400" height="260" fill="#dbeafe"/><circle cx="310" cy="70" r="34" fill="#fbbf24"/>
<path d="M0 260 130 110l80 90 60-60 130 120z" fill="#3b82f6"/></svg>`
const pdf = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 53>>stream
BT /F1 28 Tf 72 740 Td (Employment contract) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`
const contents: { [name: string]: string } = {
  'contract.pdf': pdf,
  'site plan.svg': svg,
  'notes.txt': 'Called on Monday.\nThe start date was moved to 1 March.',
  'hours.csv': 'Day;Hours\nMonday;8\nTuesday;7.5',
  'page.html': '<h1>Shown as text</h1>\n<script>alert("never runs")</script>',
  'letter.docx': 'no preview for Word files',
}
const exampleFiles = Object.keys(contents).map((name) => new File([contents[name]], name))

// #region Files
const documents: DocumentInfo[] = exampleFiles.map((file, i) => ({
  id: String(i),
  name: file.name,
  size: file.size,
  modified: `2026-12-${10 + i}T09:30:00`,
  category: i < 2 ? 'Contract' : 'Correspondence',
}))
// usually: (document, options) => store.download(document.key!, options)
const loadContent = async (document: DocumentInfo): Promise<Blob> => {
  await new Promise((r) => setTimeout(r, 300))
  return exampleFiles[Number(document.id)]
}
// #endregion

// ---------------------------------------------------------------- DocumentList

// #region ListBasic
export const ListBasic = () => <DocumentList documents={documents} loadContent={loadContent} />
// #endregion
// #region ListTiles
export const ListTiles = () => (
  <DocumentList
    documents={documents}
    loadContent={loadContent}
    defaultView='tiles'
    // null: the icon of the type
    loadThumbnail={async (d) => (d.name.endsWith('.svg') ? loadContent(d) : null)}
  />
)
// #endregion
// #region ListPanel
export const ListPanel = () => (
  <DocumentList documents={documents} loadContent={loadContent} preview='panel' />
)
// #endregion
// #region ListChange
export const ListChange = () => {
  const [files, setFiles] = useState(documents)
  return (
    <DocumentList
      documents={files}
      loadContent={loadContent}
      onRename={(d, name) => setFiles(files.map((x) => (x.id == d.id ? { ...x, name } : x)))}
      onDelete={(d) => setFiles(files.filter((x) => x.id != d.id))}
      // signed contracts stay
      canChange={(d) => d.category != 'Contract'}
      actions={(d) => [{ label: 'Send by mail', onClick: () => showToast(`Send ${d.name}`) }]}
      toolbar={<Button size='small'>Download all</Button>}
    />
  )
}
// #endregion
// #region ListColumns
export const ListColumns = () => (
  <DocumentList
    documents={documents}
    showSearch={false}
    showViewSwitch={false}
    columns={[
      {
        key: 'state',
        header: 'State',
        width: 120,
        render: (_, d) => (d.name == 'contract.pdf' ? 'Signed' : 'Open'),
      },
    ]}
  />
)
// #endregion
// #region ListStates
export const ListStates = () => (
  <div className='flex flex-col gap-4'>
    <DocumentList documents={[]} emptyTitle='No contracts yet' />
    <DocumentList documents={[]} loading />
    <DocumentList documents={[]} error='The server cannot be reached' />
  </div>
)
// #endregion

// ----------------------------------------------------------------- FilePreview

// #region PreviewDialog
export const PreviewDialog = () => {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <>
      <Button onClick={() => setOpen('0')}>Show files</Button>
      <FilePreview
        documents={documents}
        documentId={open}
        onChange={setOpen}
        loadContent={loadContent}
      />
    </>
  )
}
// #endregion
// #region PreviewPanel
export const PreviewPanel = () => {
  const [open, setOpen] = useState<string | null>('1')
  return open ? (
    <FilePreview
      mode='panel'
      documents={documents}
      documentId={open}
      onChange={setOpen}
      loadContent={loadContent}
    />
  ) : (
    <Button onClick={() => setOpen('1')}>Show again</Button>
  )
}
// #endregion
// #region PreviewTypes
export const PreviewTypes = () => {
  const [name, setName] = useState('contract.pdf')
  return (
    <div className='flex flex-col gap-3'>
      <RadioGroup
        label='File'
        orientation='horizontal'
        value={name}
        onChange={setName}
        options={documents.map((d) => ({ value: d.name, label: d.name }))}
      />
      <div className='h-80 border border-border'>
        <FilePreviewContent
          document={documents.find((d) => d.name == name)!}
          loadContent={loadContent}
        />
      </div>
    </div>
  )
}
// #endregion
// #region PreviewLarge
export const PreviewLarge = () => (
  <div className='h-64 border border-border'>
    <FilePreviewContent
      document={{ ...documents[2], size: 80 * MB }}
      maxAutoSize={50 * MB}
      loadContent={loadContent}
    />
  </div>
)
// #endregion
// #region PreviewError
export const PreviewError = () => (
  <div className='h-64 border border-border'>
    <FilePreviewContent
      document={documents[2]}
      loadContent={async () => {
        throw new Error('The server cannot be reached')
      }}
    />
  </div>
)
// #endregion
// #region PreviewOwn
export const PreviewOwn = () => (
  <div className='h-64 border border-border'>
    <FilePreviewContent
      document={documents[5]}
      loadContent={loadContent}
      renderPreview={(d, content) =>
        d.name.endsWith('.docx') ? (
          <p className='text-sm text-fg'>
            Own preview of {d.name} ({formatFileSize(content.size)})
          </p>
        ) : undefined
      }
    />
  </div>
)
// #endregion

// --------------------------------------------------------- documents of a record

const f = (name: string, type: string, extra: any = {}) => ({
  name,
  type,
  maxLength: 0,
  summary: '',
  required: false,
  defaultValue: null,
  dbGeneratedIdentity: false,
  setabilityFlags: 7,
  contentConcern: null,
  identityLabel: false,
  filterable: 0,
  systemInternal: false,
  knownValueRangeName: null,
  ...extra,
})
const entity = (name: string, namePlural: string, indices: string[][], fields: any[]) =>
  ({
    name,
    namePlural,
    inheritedEntityName: null,
    summary: '',
    isBlEntrypoint: true,
    primaryKeyIndexName: 'PK',
    indices: indices.map(([index, field], i) => ({
      name: index,
      unique: i == 0,
      memberFieldNames: [field],
    })),
    fields,
  }) as any as EntitySchema

const root: SchemaRoot = {
  entities: [
    entity(
      'Person',
      'Persons',
      [['PK', 'Id']],
      [
        f('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
        f('Name', 'String', { required: true, identityLabel: true }),
      ],
    ),
    entity(
      'PersonDocument',
      'PersonDocuments',
      [
        ['PK', 'Id'],
        ['FK_Person', 'PersonId'],
      ],
      [
        f('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
        f('PersonId', 'Int32', { required: true }),
        f('FileName', 'String', { required: true, identityLabel: true }),
        f('Category', 'String', { knownValueRangeName: 'Category' }),
        f('Remark', 'String'),
        f('ContentType', 'String', { setabilityFlags: 1 }),
        f('FileSize', 'Int64', { setabilityFlags: 1 }),
        f('UploadedAt', 'DateTime', { setabilityFlags: 1 }),
        f('FileKey', 'String', { setabilityFlags: 1, systemInternal: true }),
      ],
    ),
  ],
  relations: [
    {
      name: 'Person_PersonDocument',
      primaryEntityName: 'Person',
      foreignEntityName: 'PersonDocument',
      foreignKeyIndexName: 'FK_Person',
      isLookupRelation: false,
      primaryEntityIsOptional: false,
      foreignEntityIsMultiple: true,
      primaryNavigationName: 'Documents',
      foreignNavigationName: 'Person',
      primaryNavigationSummary: '',
      foreignNavigationSummary: '',
      cascadeDelete: true,
    },
  ],
  knownValueRanges: [],
} as any

const layout: any = {
  entityName: 'PersonDocument',
  fieldLayouts: [
    {
      fieldName: 'Category',
      dropdownStaticEntries: { Contract: 'Contract', Identity: 'Identity card', Other: 'Other' },
    },
  ],
}

const contentsOfDocs: FileStore = createMemoryFileStore({ duration: 400 })
const loaded: { [key: string]: Promise<LocalStoreDataSourceManager> } = {}
/** two persons; the contents are only in memory, so the records start again with every load */
function useData(key = 'docs-files', contents: FileStore = contentsOfDocs) {
  const [manager, setManager] = useState<LocalStoreDataSourceManager | null>(null)
  useEffect(() => {
    loaded[key] ??= (async () => {
      const m = new LocalStoreDataSourceManager(root, key)
      const people = [
        { Id: 1, Name: 'Anna Müller' },
        { Id: 2, Name: 'Ben Schulz' },
      ]
      ;(m.tryGetDataSource('Person') as any).setAllRecords(people)
      ;(m.tryGetDataSource('PersonDocument') as any).setAllRecords([])
      for (const [i, file] of exampleFiles.slice(0, 4).entries())
        await saveDocument(file, {
          dataSource: m.tryGetDataSource('PersonDocument')!,
          dataSourceManager: m,
          store: contents,
          parent: { entityName: 'Person', record: people[0] },
          values: { Category: i == 0 ? 'Contract' : 'Other' },
        })
      return m
    })()
    let current = true
    loaded[key].then((m) => current && setManager(m))
    return () => {
      current = false
    }
  }, [])
  return manager
}

// #region RecordDocuments
export const RecordDocuments = () => {
  const manager = useData()
  const [person, setPerson] = useState({ Id: 1 })
  if (!manager) return null
  return (
    <div className='flex flex-col gap-3'>
      <RadioGroup
        label='Person'
        orientation='horizontal'
        value={person.Id}
        onChange={(Id) => setPerson({ Id })}
        options={[
          { value: 1, label: 'Anna Müller' },
          { value: 2, label: 'Ben Schulz' },
        ]}
      />
      <DataSourceDocuments
        dataSource={manager.tryGetDataSource('PersonDocument')}
        dataSourceManager={manager}
        parent={{ entityName: 'Person', record: person }}
        store={contentsOfDocs}
        layout={layout}
        accept='.pdf,.txt,.csv,image/*'
        maxSize={10 * MB}
      />
    </div>
  )
}
// #endregion
// #region RecordReadOnly
export const RecordReadOnly = () => {
  const manager = useData()
  return manager ? (
    <DataSourceDocuments
      readOnly
      defaultView='tiles'
      preview='panel'
      dataSource={manager.tryGetDataSource('PersonDocument')}
      dataSourceManager={manager}
      parent={{ entityName: 'Person', record: { Id: 1 } }}
      store={contentsOfDocs}
      layout={layout}
    />
  ) : null
}
// #endregion
// #region RecordNewPerson
export const RecordNewPerson = () => {
  const manager = useData()
  const [files, setFiles] = useState<File[]>([])
  if (!manager) return null
  return (
    <div className='flex max-w-xl flex-col gap-3'>
      <FormField label='Documents'>
        <FileInput value={files} onChange={setFiles} multiple />
      </FormField>
      <DataSourceForm
        dataSource={manager.tryGetDataSource('Person')}
        dataSourceManager={manager}
        title='New person'
        onSaved={async (person) => {
          // now the person has a key
          const result = await saveDocuments(files, {
            dataSource: manager.tryGetDataSource('PersonDocument')!,
            dataSourceManager: manager,
            store: contentsOfDocs,
            parent: { entityName: 'Person', record: person },
          })
          setFiles(result.failed.map((x) => x.file))
          showToast(`${person.Name}: ${result.saved} documents saved`)
        }}
      />
    </div>
  )
}
// #endregion
// #region RecordMissingKey
export const RecordMissingKey = () => {
  const manager = useData()
  return manager ? (
    <DataSourceDocuments
      dataSource={manager.tryGetDataSource('PersonDocument')}
      dataSourceManager={manager}
      parent={{ entityName: 'Person', record: {} }}
      store={contentsOfDocs}
    />
  ) : null
}
// #endregion

// ------------------------------------------------------------------------- AFS

/** an IAfsRepository in the memory of the page, with the answers of a UJMW endpoint */
const files = new Map<string, string>([
  ['/templates/letter.txt', 'Dear ...'],
  ['/templates/logo.svg', svg],
  ['/templates/hours.csv', 'Day;Hours'],
  ['/shared/readme.txt', 'Files for everybody'],
  ['/shared/2026/invoices/invoice-1.txt', 'Invoice 1'],
  ['/shared/2026/invoices/invoice-2.txt', 'Invoice 2'],
  ['/shared/2026/plan.csv', 'Month;Hours'],
  ['/shared/images/site.svg', svg],
])
const folders = new Set<string>(['/shared/archive'])
const allFolders = () => {
  const all = new Set(folders)
  files.forEach((_, k) => {
    for (let p = k; (p = p.slice(0, p.lastIndexOf('/')));) all.add(p)
  })
  return Array.from(all)
}
const open = (key: string) => key + '|' + Math.random()
const keyOf = (otp: string) => otp.split('|')[0]
export const demoFileService = {
  getCapabilities: async () => ({
    return: {
      canCreateNewFile: true,
      canDeleteFile: true,
      canDownloadFileContent: true,
      canUpdateAttributes: true,
    },
  }),
  getAvailableAttributes: async () => ({
    return: [
      { attributeName: 'FileFullName' },
      { attributeName: 'FileName' },
      { attributeName: 'FileSizeBytes' },
    ],
  }),
  searchFilesByAttribute: async (a: any) => ({
    return: Array.from(files.keys()).filter(
      (k) => k.slice(0, k.lastIndexOf('/')) == a.attributesToFilter.Directory,
    ),
  }),
  loadFileAttributes: async (a: any) => ({
    return: a.fileKeys.map((k: string) => ({
      FileName: k.split('/').pop(),
      FileSizeBytes: String(files.get(k)!.length),
    })),
  }),
  tryBeginCreateNewFile: async (a: any) => {
    const key = a.attributeValues.Directory + '/' + a.attributeValues.FileName
    files.set(key, '')
    return { return: true, contentPushOtp: open(key), intendedFileKeyOnSuccess: key }
  },
  tryPushFileContent: async (a: any) => {
    const key = keyOf(a.contentPushOtp)
    files.set(key, files.get(key) + atob(a.content))
    return { return: true, contentPushOtp: open(key) }
  },
  tryBeginPullFileContent: async (a: any) => ({
    return: files.has(a.fileKey),
    contentSizeBytes: files.get(a.fileKey)?.length,
    contentPullOtp: open(a.fileKey),
  }),
  tryPullFileContent: async (a: any) => ({
    return: true,
    content: btoa(files.get(keyOf(a.contentPullOtp))!.substr(a.byteOffset, a.byteCount)),
    contentPullOtp: open(keyOf(a.contentPullOtp)),
  }),
  contentOperationComplete: async () => ({}),
  tryDeleteFile: async (a: any) => ({ return: files.delete(a.key) }),
  checkFileExists: async (a: any) => ({ return: files.has(a.fileKey) }),
  updateAttributes: async (a: any) => {
    const old = a.attributes.FileFullName
    const directory = a.attributes.Directory ?? old.slice(0, old.lastIndexOf('/'))
    const key = directory + '/' + (a.attributes.FileName ?? old.split('/').pop())
    if (files.has(key)) return { return: null }
    files.set(key, files.get(old)!)
    files.delete(old)
    return { return: { FileFullName: key } }
  },
  getValueRange: async (a: any) => ({
    return: allFolders().filter((f) => f.slice(0, f.lastIndexOf('/')) + '/*' == a.filter),
    isReadOnly: false,
  }),
  tryAddToValueRange: async (a: any) => ({ return: !!folders.add(a.valueToAdd) }),
  tryRemoveFromValueRange: async (a: any) => {
    const used = [...allFolders(), ...Array.from(files.keys())]
    return {
      return:
        !used.some((f) => f.startsWith(a.valueToRemove + '/')) && folders.delete(a.valueToRemove),
    }
  },
}

const documentStore = createAfsFileStore(demoFileService)
/** the persons and documents of above, with the contents behind the service */
export const useDocumentDatabase = () => useData('docs-module-files', documentStore)

// #region AfsFolder
export const AfsFolder = () => {
  // in a module: host.createServiceProxy(moduleUrl + '/api/v1/files', tokenSourceUid)
  const store = useMemo(() => createAfsFileStore(demoFileService, { uniqueFolders: false }), [])
  return <AfsDocuments store={store} directory='/templates' maxSize={10 * MB} />
}
// #endregion
// #region AfsReadOnly
export const AfsReadOnly = () => {
  const store = useMemo(() => createAfsFileStore(demoFileService, { uniqueFolders: false }), [])
  return (
    <AfsDocuments
      store={store}
      directory='/templates'
      readOnly
      defaultView='tiles'
      preview='panel'
      showSearch={false}
    />
  )
}
// #endregion

// #region ExplorerFull
export const ExplorerFull = () => {
  const store = useMemo(() => createAfsFileStore(demoFileService, { uniqueFolders: false }), [])
  return (
    <AfsExplorer store={store} directory='/shared' rootLabel='Shared files' maxSize={10 * MB} />
  )
}
// #endregion
// #region ExplorerTiles
export const ExplorerTiles = () => {
  const store = useMemo(() => createAfsFileStore(demoFileService, { uniqueFolders: false }), [])
  return (
    <AfsExplorer
      store={store}
      directory='/shared'
      rootLabel='Shared files'
      defaultPath='/images'
      defaultView='tiles'
      preview='panel'
      height={400}
    />
  )
}
// #endregion
// #region ExplorerReadOnly
export const ExplorerReadOnly = () => {
  const store = useMemo(() => createAfsFileStore(demoFileService, { uniqueFolders: false }), [])
  return (
    <AfsExplorer
      store={store}
      directory='/shared'
      rootLabel='Shared files'
      readOnly
      showSearch={false}
      showViewSwitch={false}
      height={320}
    />
  )
}
// #endregion
// #region ExplorerPath
export const ExplorerPath = () => {
  const store = useMemo(() => createAfsFileStore(demoFileService, { uniqueFolders: false }), [])
  const [path, setPath] = useState('/2026/invoices')
  const [selected, setSelected] = useState<AfsItem[]>([])
  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap items-center gap-2 text-sm'>
        <Button size='small' onClick={() => setPath('/2026')}>
          Go to 2026
        </Button>
        Open folder: {path}, selected: {selected.map((i) => i.name).join(', ') || 'nothing'}
      </div>
      <AfsExplorer
        store={store}
        directory='/shared'
        path={path}
        onPathChange={setPath}
        onSelectionChange={setSelected}
        height={360}
      />
    </div>
  )
}
// #endregion
// #region ExplorerActions
export const ExplorerActions = () => {
  const store = useMemo(() => createAfsFileStore(demoFileService, { uniqueFolders: false }), [])
  return (
    <AfsExplorer
      store={store}
      directory='/shared'
      height={320}
      canChange={(d) => d.name != 'readme.txt'}
      actions={(d) => [{ label: 'Send by mail', onClick: () => showToast(`${d.name} sent`) }]}
      columns={[
        { key: 'owner', header: 'Owner', value: (d) => (d.name == 'readme.txt' ? 'Admin' : 'Me') },
      ]}
    />
  )
}
// #endregion
