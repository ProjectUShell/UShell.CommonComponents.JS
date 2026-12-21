import React from 'react'
import {
  Callout,
  CodeBlock,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/FileExamples'

const raw: string = require('!!raw-loader!../examples/FileExamples.tsx').default

const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
  /** another region of the file is shown before the code of the example */
  also?: string
}> = ({ name, title, description, also }) => {
  const Component = ex[name] as React.FC
  const code: string = [also ? region(raw, also) : '', region(raw, name)]
    .filter(Boolean)
    .join('\n\n')
  return (
    <Example title={title} description={description} layout='free' code={code}>
      <Component />
    </Example>
  )
}

const ruleRows = [
  {
    name: 'accept',
    type: 'string',
    description: 'Extensions and MIME types as in html: .pdf,image/*',
  },
  { name: 'maxSize', type: 'number', description: 'Bytes.' },
  { name: 'maxFiles', type: 'number', description: 'Together with the files that exist already.' },
  {
    name: 'duplicates',
    type: "'reject' | 'rename' | 'allow'",
    default: "'reject'",
    description: 'A name that exists already; rename: "offer (2).pdf".',
  },
  {
    name: 'check',
    type: '(file) => string | null',
    description: 'Own rule, returns the reason of a rejection.',
  },
]

const ServerChecks = () => (
  <Callout tone='warning' title='Check on the server as well'>
    <span>
      The rules help the user, they are no protection: everybody with access can call the server
      directly. Check type, size and permission there again.
    </span>
  </Callout>
)

export const FileInputPage = () => (
  <DocPage
    title='FileInput'
    status='new'
    lead='Selects files as value of a form. They are sent when the form is saved.'
    imports={['FileInput']}
  >
    <Section title='Examples'>
      <E name='InputSingle' title='One file' description='A new file replaces the selected one.' />
      <E
        name='InputMultiple'
        title='Several files'
        description='At most three; equal names get a number.'
      />
      <E name='InputLarge' title='Large area' />
      <E name='InputCheck' title='Own rule' />
      <E name='InputStates' title='States' />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use it when the files belong to something that is not saved yet, e.g. a new person.',
          'Name the allowed types and the size: the rules are shown by default.',
        ]}
        donts={['For the documents of an existing record: DataSourceDocuments uploads at once.']}
      />
      <ServerChecks />
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable
        rows={[
          ['Enter / Space', 'Opens the file dialog.'],
          ['Ctrl+V', 'Takes files of the clipboard while the focus is in the field.'],
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'value / onChange',
            type: 'File[] / (files) => void',
            description: 'Also for one file a list.',
          },
          { name: 'defaultValue', type: 'File[]', description: 'Uncontrolled.' },
          { name: 'multiple', type: 'boolean', default: 'false', description: 'Several files.' },
          ...ruleRows,
          {
            name: 'size',
            type: "'small' | 'large'",
            default: "'small'",
            description: 'One line or an area.',
          },
          { name: 'description', type: 'ReactNode', description: 'Default: the rules.' },
          { name: 'buttonLabel', type: 'string', description: 'Text of the button.' },
          {
            name: 'disabled, readOnly, invalid, required',
            type: 'boolean',
            description: 'As in the other inputs; also from the FormField.',
          },
        ]}
      />
    </Section>
  </DocPage>
)

export const FileUploadPage = () => (
  <DocPage
    title='FileUpload'
    status='new'
    lead='Uploads files at once, with progress, cancel and retry for every file.'
    imports={['FileUpload', 'useFileUpload', 'FileUploadList', 'FileDropZone']}
  >
    <Section title='Examples'>
      <E
        name='UploadBasic'
        title='Drop, choose, paste'
        description='Three files at the same time, the others wait.'
      />
      <E
        name='UploadFailure'
        title='Failure and retry'
        description='The first attempt fails here.'
      />
      <E
        name='UploadExisting'
        title='Existing files'
        description='Two of four files exist. "offer.pdf" becomes "offer (2).pdf".'
      />
      <E
        name='UploadPaste'
        title='Screenshots from the clipboard'
        description='Works everywhere on the page, except in inputs. Use it only once per page.'
      />
      <E name='UploadDisabled' title='Disabled' />
      <E name='UploadHook' title='Own user interface' description='The queue as hook.' />
      <E
        name='DropZoneOnly'
        title='Only the drop area'
        description='FileDropZone delivers the files, without checks and upload.'
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Throw an error with a text for the user in upload; it is shown at the file.',
          'Pass existingNames, so equal names are noticed before the upload.',
        ]}
        donts={[
          'Do not use it before the record is saved: the files would have no owner. Use FileInput.',
        ]}
      />
      <ServerChecks />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'upload',
            type: '(file, { name, signal, onProgress }) => Promise',
            description: 'Stores one file, e.g. in a FileStore.',
          },
          ...ruleRows,
          { name: 'existingNames', type: 'string[]', description: 'For duplicates and maxFiles.' },
          {
            name: 'parallel',
            type: 'number',
            default: '3',
            description: 'Files at the same time.',
          },
          { name: 'onUploaded', type: '(item) => void', description: 'After every stored file.' },
          {
            name: 'onFinished',
            type: '(items) => void',
            description: 'Nothing is running any more.',
          },
          {
            name: 'keepDone',
            type: 'boolean',
            default: 'true',
            description: 'false: stored files leave the list, because another list shows them.',
          },
          {
            name: 'multiple',
            type: 'boolean',
            default: 'true',
            description: 'Several files at once.',
          },
          {
            name: 'size',
            type: "'small' | 'large'",
            default: "'large'",
            description: 'One line or an area.',
          },
          {
            name: 'pasteAnywhere',
            type: 'boolean',
            default: 'false',
            description: 'Takes files of the clipboard wherever the focus is.',
          },
          { name: 'title, description, buttonLabel', type: 'ReactNode', description: 'Own texts.' },
          { name: 'disabled', type: 'boolean', description: 'Dropped files are ignored.' },
        ]}
      />
      <Prose>
        <p>
          Uploads that are still running are cancelled when the component is removed, e.g. when the
          user opens another page.
        </p>
      </Prose>
    </Section>
  </DocPage>
)

export const DocumentListPage = () => (
  <DocPage
    title='DocumentList'
    status='new'
    lead='Files as list or tiles with search, sorting, preview, download, rename and delete.'
    imports={['DocumentList', 'DocumentInfo']}
  >
    <Section title='Examples'>
      <E
        name='ListBasic'
        title='List'
        description='A click on the name opens the preview.'
        also='Files'
      />
      <E name='ListTiles' title='Tiles' description='With a picture for images.' />
      <E name='ListPanel' title='Preview next to the list' />
      <E
        name='ListChange'
        title='Rename, delete, own commands'
        description='Contracts cannot be changed here.'
      />
      <E name='ListColumns' title='Own column, without tools and contents' />
      <E name='ListStates' title='Empty, loading, error' />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={['Use DataSourceDocuments or AfsDocuments when the files come from there.']}
        donts={['Do not load the contents with the list, only names and sizes.']}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'documents',
            type: 'DocumentInfo[]',
            description: '{ id, name, size, contentType, modified, category, key, record }',
          },
          {
            name: 'loadContent',
            type: '(document, { signal, onProgress }) => Promise<Blob>',
            description: 'Enables preview and download.',
          },
          {
            name: 'preview',
            type: "'dialog' | 'panel' | 'none'",
            default: "'dialog'",
            description: 'none: a click downloads.',
          },
          {
            name: 'renderPreview',
            type: '(document, blob) => ReactNode',
            description: 'See FilePreview.',
          },
          {
            name: 'onRename, onDelete',
            type: '(document, ...) => Promise | void',
            description: 'Enable the commands. Delete asks first; errors are shown.',
          },
          {
            name: 'canChange',
            type: '(document) => boolean',
            description: 'false: no rename and delete.',
          },
          { name: 'actions', type: '(document) => MenuItem[]', description: 'Further commands.' },
          {
            name: 'view / defaultView / onViewChange',
            type: "'list' | 'tiles'",
            default: "'list'",
            description: 'The view.',
          },
          {
            name: 'loadThumbnail',
            type: '(document) => Promise<Blob | null>',
            description: 'Pictures of the tiles.',
          },
          { name: 'columns', type: 'DataTableColumn[]', description: 'Further columns.' },
          {
            name: 'showSearch, showViewSwitch',
            type: 'boolean',
            default: 'true',
            description: 'Tools above the list.',
          },
          { name: 'toolbar', type: 'ReactNode', description: 'Own commands above the list.' },
          { name: 'loading, error, emptyTitle', type: '', description: 'States.' },
          {
            name: 'storageKey',
            type: 'string',
            description: 'Remembers column widths and sorting.',
          },
        ]}
      />
    </Section>
  </DocPage>
)

export const FilePreviewPage = () => (
  <DocPage
    title='FilePreview'
    status='new'
    lead='Shows files without leaving the page: images, PDF, texts, video and audio.'
    imports={['FilePreview', 'FilePreviewContent']}
  >
    <Section title='Examples'>
      <E name='PreviewDialog' title='Dialog with paging' also='Files' />
      <E name='PreviewPanel' title='Panel in the page' />
      <E
        name='PreviewTypes'
        title='Types'
        description='Word has no preview, html is shown as text.'
      />
      <E name='PreviewLarge' title='Large file' description='Only loaded after a click.' />
      <E name='PreviewError' title='Error' />
      <E name='PreviewOwn' title='Own preview for a type' />
    </Section>
    <Section title='Good to know'>
      <Prose>
        <ul>
          <li>
            PDF files use the viewer of the browser. Browsers without one offer the download
            instead.
          </li>
          <li>
            An uploaded page could contain scripts. That is why html is only shown as text, and the
            type for the browser comes from the file name, not from the server.
          </li>
          <li>
            A Content Security Policy must allow <InlineCode>blob:</InlineCode> for{' '}
            <InlineCode>frame-src</InlineCode>, <InlineCode>img-src</InlineCode> and{' '}
            <InlineCode>media-src</InlineCode>, and <InlineCode>data:</InlineCode> for{' '}
            <InlineCode>img-src</InlineCode> (SVG).
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable
        rows={[
          ['ArrowLeft / ArrowRight', 'Previous and next file.'],
          ['Escape', 'Closes the dialog.'],
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'documents', type: 'DocumentInfo[]', description: 'The files to page through.' },
          {
            name: 'documentId',
            type: 'string | null',
            description: 'The shown file, null: closed.',
          },
          { name: 'onChange', type: '(id | null) => void', description: 'Paging and closing.' },
          {
            name: 'loadContent',
            type: '(document, { signal, onProgress }) => Promise<Blob>',
            description: 'Loads the content.',
          },
          {
            name: 'mode',
            type: "'dialog' | 'panel'",
            default: "'dialog'",
            description: 'Where it is shown.',
          },
          {
            name: 'maxAutoSize',
            type: 'number',
            default: '25 MB',
            description: 'Larger files are loaded after a click.',
          },
          {
            name: 'renderPreview',
            type: '(document, blob) => ReactNode | undefined',
            description: 'Own preview; undefined: the built-in one.',
          },
        ]}
      />
    </Section>
  </DocPage>
)

const listRows = [
  ...ruleRows,
  { name: 'readOnly', type: 'boolean', default: 'false', description: 'Only show and download.' },
  {
    name: 'maxThumbnailSize',
    type: 'number',
    default: '2 MB',
    description: 'Images up to this size are loaded for the tiles, 0: only icons.',
  },
  { name: 'onChanged', type: '() => void', description: 'After every change.' },
  { name: 'reloadKey', type: 'unknown', description: 'Another value loads again.' },
  { name: 'parallel, pasteAnywhere', type: '', description: 'As in FileUpload.' },
  {
    name: 'preview, defaultView, actions, canChange, columns, ...',
    type: '',
    description: 'As in DocumentList.',
  },
]

export const DataSourceDocumentsPage = () => (
  <DocPage
    title='DataSourceDocuments'
    status='new'
    lead='The documents of a record, complete: upload, list, preview, download, rename, delete.'
    imports={['DataSourceDocuments', 'saveDocuments', 'saveDocument', 'deleteDocument']}
  >
    <Section title='Examples'>
      <E
        name='RecordDocuments'
        title='Documents of a person'
        description='The relation of the schema connects them. "Properties" changes category and remark.'
      />
      <E name='RecordReadOnly' title='Read only, tiles, preview beside' />
      <E
        name='RecordNewPerson'
        title='Together with a new record'
        description='The files wait in a FileInput until the person has a key.'
      />
      <E name='RecordMissingKey' title='Record without key' />
    </Section>
    <Section title='The entity'>
      <Prose>
        <p>
          A document is a normal record with a foreign key to its owner. The content is not part of
          it, only its key in the store. These names are found automatically, others are set with{' '}
          <InlineCode>fields</InlineCode>:
        </p>
      </Prose>
      <PropsTable
        rows={[
          { name: 'name', type: 'String', description: 'FileName, Name, Title. Required.' },
          {
            name: 'key',
            type: 'String',
            description:
              'FileKey, ContentKey, ContentId, StorageKey. Required; at least 400 characters.',
          },
          { name: 'size', type: 'Int64', description: 'FileSize, Size, FileSizeBytes, Length.' },
          { name: 'contentType', type: 'String', description: 'ContentType, MimeType.' },
          {
            name: 'modified',
            type: 'DateTime',
            description: 'UploadedAt, ModifiedAt, CreatedAt, Date.',
          },
          { name: 'category', type: 'enum or text', description: 'Category, DocumentType.' },
        ]}
      />
      <CodeBlock
        code={`public class PersonDocument {
  public int Id { get; set; }
  public int PersonId { get; set; }
  [Principal]
  public virtual Person Person { get; set; }
  [IdentityLabel, Required, MaxLength(250)]
  public string FileName { get; set; }
  public DocumentCategory Category { get; set; }
  [Setable(Setability.OnCreation), MaxLength(150)]
  public string ContentType { get; set; }
  [Setable(Setability.OnCreation)]
  public long FileSize { get; set; }
  [Setable(Setability.OnCreation)]
  public DateTime UploadedAt { get; set; }
  [Setable(Setability.OnCreation), SystemInternal, Required, MaxLength(400)]
  public string FileKey { get; set; }
}`}
      />
    </Section>
    <Section title='Good to know'>
      <Prose>
        <ul>
          <li>
            The content is stored first, then the record. Without record the content is removed.
          </li>
          <li>Rename changes the record only, the file in the store keeps its name.</li>
          <li>
            Deleting the person in the database does not delete the contents. Remove contents
            without record regularly on the server.
          </li>
          <li>At most 500 documents of a record are loaded.</li>
        </ul>
      </Prose>
      <ServerChecks />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'dataSource', type: 'IDataSource', description: 'The entity of the documents.' },
          {
            name: 'dataSourceManager, schemaRoot, layout',
            type: '',
            description: 'Relation, labels and categories.',
          },
          { name: 'store', type: 'FileStore', description: 'The contents, see File stores.' },
          {
            name: 'parent',
            type: '{ entityName, record }',
            description: 'The owner. Without it all documents are shown.',
          },
          {
            name: 'fields',
            type: 'DocumentFields',
            description: 'Names of the fields, see above.',
          },
          { name: 'values', type: 'object', description: 'Further values of new documents.' },
          {
            name: 'directory',
            type: 'string',
            default: 'Person/42',
            description: 'Folder of new contents.',
          },
          ...listRows,
        ]}
      />
    </Section>
  </DocPage>
)

export const AfsDocumentsPage = () => (
  <DocPage
    title='AfsDocuments'
    status='new'
    lead='The files of a folder behind an IAfsRepository (AbstractFileSystem), without a database.'
    imports={['AfsDocuments', 'createAfsFileStore']}
  >
    <Section title='Examples'>
      <E name='AfsFolder' title='A folder' />
      <E name='AfsReadOnly' title='Read only, tiles, preview beside' />
    </Section>
    <Section title='Good to know'>
      <Prose>
        <ul>
          <li>
            <a href='https://github.com/KornSW/AbstractFileSystem'>AbstractFileSystem</a> gives
            folders, FTP, Git, OneDrive and others the same interface.
          </li>
          <li>What the repository does not support is not offered (GetCapabilities).</li>
          <li>Subfolders are not shown, use AfsExplorer for them.</li>
          <li>
            For documents of a record use DataSourceDocuments with the same store: it adds
            categories, permissions and other fields.
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'store',
            type: 'AfsFileStore',
            description:
              'createAfsFileStore(service, { uniqueFolders: false }); keep it with useMemo.',
          },
          {
            name: 'directory',
            type: 'string',
            default: '/',
            description: 'Created with the first file.',
          },
          ...listRows,
        ]}
      />
    </Section>
  </DocPage>
)

export const AfsExplorerPage = () => (
  <DocPage
    title='AfsExplorer'
    status='new'
    lead='File explorer over an IAfsRepository: folder tree, multiple selection, search, preview, move and copy.'
    imports={['AfsExplorer', 'createAfsFileStore']}
  >
    <Section title='Examples'>
      <E
        name='ExplorerFull'
        title='Complete'
        description='Drag files and folders (Ctrl copies), use the right mouse button or the keyboard. Files of the computer can be dropped on any folder.'
      />
      <E name='ExplorerTiles' title='Tiles, preview beside' />
      <E name='ExplorerReadOnly' title='Read only, without search and view switch' />
      <E
        name='ExplorerPath'
        title='Open folder and selection from outside'
        description='E.g. to keep the folder in the unit of work.'
      />
      <E
        name='ExplorerActions'
        title='Own commands, own column, protected file'
        description='"Send by mail" is in the menu of a file, readme.txt cannot be changed.'
      />
    </Section>
    <Section title='Good to know'>
      <Callout tone='warning' title='The start folder is no protection'>
        <span>
          <InlineCode>directory</InlineCode> only limits what is shown. Which folders somebody may
          read or change is decided by the server.
        </span>
      </Callout>
      <Callout tone='info' title='Folders are moved file by file'>
        <span>
          IAfsRepository has no command for folders and none for copying: folders are moved file by
          file, copies go through the browser. After a cancellation or a failure a folder can be in
          both places, but every file is complete in one of them.
        </span>
      </Callout>
      <Prose>
        <ul>
          <li>
            Name exists already: replace, keep both or skip, once or for all. A replaced file is
            only deleted when the new one is stored.
          </li>
          <li>Deleting a folder first shows how many files are inside.</li>
          <li>The search includes all folders below the open one; * and ? are possible.</li>
          <li>Uploads and longer operations go on when another folder is opened.</li>
          <li>What the repository does not support is not offered (GetCapabilities).</li>
          <li>
            Several sources in one tree: the server combines them (AfsAggregationPipe of the
            AbstractFileSystem).
          </li>
          <li>
            Documents of a record belong to DataSourceDocuments: moved here, their record would
            point to nothing.
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='Keyboard'>
      <KeyboardTable
        rows={[
          ['Arrow keys / Home / End', 'Selects. With Shift a range, with Ctrl only the focus.'],
          ['Space', 'Adds or removes the item.'],
          ['Ctrl+A / Escape', 'Selects all, nothing.'],
          ['Enter / Backspace', 'Opens the item, goes to the folder above.'],
          ['Alt+ArrowLeft / Alt+ArrowRight', 'Back and forward.'],
          ['F2 / Delete', 'Renames, deletes. Also in the tree.'],
          ['Ctrl+C / Ctrl+X / Ctrl+V', 'Copies, cuts, pastes. Ctrl+V also uploads a screenshot.'],
          ['Ctrl+F / Ctrl+L / F5', 'Search, enter a path, refresh.'],
          ['Shift+F10', 'Opens the menu.'],
          ['Letters', 'Jumps to the name.'],
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'store',
            type: 'AfsFileStore',
            description:
              'createAfsFileStore(service, { uniqueFolders: false }); keep it with useMemo.',
          },
          {
            name: 'directory',
            type: 'string',
            default: '/',
            description: 'Start folder, the user cannot leave it.',
          },
          { name: 'rootLabel', type: 'string', default: "'Files'", description: 'Its name.' },
          {
            name: 'path, defaultPath, onPathChange',
            type: 'string',
            default: '/',
            description: 'The open folder, relative to the start folder.',
          },
          {
            name: 'onSelectionChange',
            type: '(items: AfsItem[]) => void',
            description: 'The selected files and folders.',
          },
          {
            name: 'readOnly',
            type: 'boolean',
            default: 'false',
            description: 'Only show and download.',
          },
          ...ruleRows.filter((r) => r.name != 'maxFiles' && r.name != 'duplicates'),
          {
            name: 'preview',
            type: "'dialog' | 'panel' | 'none'",
            default: "'dialog'",
            description: "'none': opening a file downloads it.",
          },
          {
            name: 'actions',
            type: '(document) => MenuItem[]',
            description: 'Further entries of the menu of a file.',
          },
          {
            name: 'canChange',
            type: '(document) => boolean',
            description: 'false: the file can neither be renamed, moved nor deleted.',
          },
          {
            name: 'columns',
            type: 'DataTableColumn[]',
            description: 'Further columns of the list, empty for folders.',
          },
          {
            name: 'view, defaultView, onViewChange',
            type: "'list' | 'tiles'",
            default: "'list'",
            description: '',
          },
          {
            name: 'showSearch, showViewSwitch',
            type: 'boolean',
            default: 'true',
            description: '',
          },
          { name: 'emptyTitle', type: 'string', description: 'Title of an empty folder.' },
          {
            name: 'maxThumbnailSize',
            type: 'number',
            default: '2 MB',
            description: 'Images up to this size are loaded for the tiles, 0: only icons.',
          },
          {
            name: 'parallel',
            type: 'number',
            default: '3',
            description: 'Uploads at the same time.',
          },
          { name: 'height', type: 'number | string', default: '480', description: '' },
          {
            name: 'storageKey',
            type: 'string',
            description: 'Remembers view, sorting and the width of the tree.',
          },
          { name: 'onChanged', type: '() => void', description: 'After every change.' },
        ]}
      />
    </Section>
  </DocPage>
)

export const FileStoresPage = () => (
  <DocPage
    title='File stores'
    status='new'
    lead='Where the contents of files are kept. The components only know three functions.'
    imports={['FileStore', 'createAfsFileStore', 'createHttpFileStore', 'createMemoryFileStore']}
  >
    <Section title='The interface'>
      <CodeBlock
        code={`interface FileStore {
  upload(content: Blob, options): Promise<string>  // returns the key
  download(key: string, options?): Promise<Blob>
  delete(key: string): Promise<void>
}
// options: fileName, contentType, directory, onProgress(0..1), signal`}
      />
      <Prose>
        <p>For another storage implement these three functions.</p>
      </Prose>
    </Section>
    <Section title='AbstractFileSystem'>
      <Prose>
        <p>
          Recommended for modules of the UniversalBFF: one line on the server, and the storage can
          change later without a change in the frontend.
        </p>
      </Prose>
      <CodeBlock
        code={`// server: package KornSW.AbstractFileSystem.Common
// one instance for all requests, it keeps the running transfers
IAfsRepository files = new AfsLocalRepository(directory);
registrar.RegisterUjmwServiceEndpoint<IAfsRepository>("depot", "files", () => files);

// widget
const store = useMemo(
  () => createAfsFileStore(host.createServiceProxy(moduleUrl + '/api/v1/files', tokenSourceUid)),
  [host, moduleUrl, tokenSourceUid],
)`}
      />
      <PropsTable
        rows={[
          {
            name: 'directory',
            type: 'string',
            default: '/',
            description: 'Folder for all files of this store.',
          },
          {
            name: 'uniqueFolders',
            type: 'boolean',
            default: 'true',
            description: 'Every upload gets an own folder, so equal names never collide.',
          },
          {
            name: 'chunkSize',
            type: 'number',
            default: '512 KB',
            description: 'Bytes per request.',
          },
          {
            name: 'attributes',
            type: '(options) => object',
            description: 'Further attributes the repository asks for.',
          },
        ]}
      />
      <Prose>
        <p>
          The store also has <InlineCode>list</InlineCode>, <InlineCode>rename</InlineCode>,{' '}
          <InlineCode>thumbnail</InlineCode> and <InlineCode>getCapabilities</InlineCode>. The
          interface has no permissions per file: everybody who may call the endpoint can read, list
          and delete all files. For confidential files put a class with own checks around the
          repository.
        </p>
        <p>
          The package is under the GPL-3.0 license; check whether this fits before you distribute a
          server that contains it. This client contains no code of it.
        </p>
      </Prose>
    </Section>
    <Section title='HTTP endpoints'>
      <CodeBlock
        code={`const store = createHttpFileStore({
  url: '/api/files',
  headers: () => ({ Authorization: getToken() }),
})
// POST   /api/files        form with "file" and "directory", answers { key }
// GET    /api/files/{key}
// DELETE /api/files/{key}`}
      />
      <PropsTable
        rows={[
          { name: 'url', type: 'string', description: 'Address without key.' },
          {
            name: 'headers',
            type: '() => object | Promise',
            description: 'Asked before every request.',
          },
          {
            name: 'keyOf',
            type: '(answer) => string',
            default: 'key, id or the text',
            description: 'The key from the answer of the upload.',
          },
        ]}
      />
    </Section>
    <Section title='In memory'>
      <CodeBlock code={`const store = createMemoryFileStore({ duration: 500 })`} />
      <Prose>
        <p>For tests and examples. The contents are gone after a reload.</p>
      </Prose>
    </Section>
    <Section title='Helpers'>
      <PropsTable
        rows={[
          {
            name: 'formatFileSize',
            type: '(bytes) => string',
            description: '1536 becomes "1.5 KB".',
          },
          {
            name: 'checkFile',
            type: '(file, rules, names) => string | null',
            description: 'The rules as function.',
          },
          {
            name: 'uniqueFileName',
            type: '(name, names) => string',
            description: '"offer (2).pdf".',
          },
          {
            name: 'fileNameError',
            type: '(name) => string | null',
            description: 'Characters and names that are not possible.',
          },
          {
            name: 'contentTypeOf, fileKindOf, fileIconOf',
            type: '(name) => string',
            description: 'From the extension.',
          },
          {
            name: 'saveBlobAs',
            type: '(blob, name) => void',
            description: 'Download of a content.',
          },
        ]}
      />
    </Section>
  </DocPage>
)
