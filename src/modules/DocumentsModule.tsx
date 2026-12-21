import React, { useMemo } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IWidget } from 'ushell-modulebase'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { combineExpressions } from '../binding/columnFilters'
import DataSourceDocuments from '../files/DataSourceDocuments'
import { DocumentFields, documentFieldsOf } from '../files/documentRecords'
import {
  entityNameParameter,
  filterParameter,
  fixedValuesParameter,
  layoutParameter,
  readOnlyParameter,
  storeNameParameter,
  titleParameter,
} from './commonParameters'
import {
  documentParentOf,
  FileParameters,
  fileRuleParameters,
  fileServiceParameter,
  fileViewParameters,
  maxBytes,
  useFileStore,
} from './fileModules'
import { StandardModule } from './moduleDescription'
import { ModuleArea, ModuleProblems } from './ModuleFrame'
import { RecordModule, useRecordModule, useReloadKey } from './moduleRecords'
import { useViewState, valuesToExpression } from './moduleRuntime'

interface DocumentsModuleParameters extends FileParameters {
  entityName: string
  storeName?: string
  title?: string
  layoutDescription?: LayoutDescriptionRoot
  fixedValues?: { [field: string]: unknown }
  filter?: LogicalExpression
  documentFields?: DocumentFields
  maxFiles?: number
  duplicates: 'reject' | 'rename' | 'allow'
  pasteAnywhere: boolean
}

const DocumentsModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<DocumentsModuleParameters>(widget, documentsModule.parameters)
  const { store, problems } = useFileStore(m.manager, m.parameters.fileService, true)
  if (m.problems) return <>{m.problems}</>
  if (!store) return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />
  return (
    <ModuleArea title={m.parameters.title}>
      <Documents
        key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName}
        {...m}
        store={store}
      />
    </ModuleArea>
  )
}

const Documents: React.FC<
  RecordModule<DocumentsModuleParameters> & {
    store: NonNullable<ReturnType<typeof useFileStore>['store']>
  }
> = ({ parameters: p, dataSource, manager, widget, store }) => {
  const schema = dataSource.entitySchema!
  const { reloadKey, announce } = useReloadKey(schema.name)
  const { initial, save } = useViewState<{ view: 'list' | 'tiles' }>(widget)
  const { parent, rest, hasOwner } = useMemo(() => {
    let root = null
    try {
      root = manager.getSchemaRoot()
    } catch {
      // without schema there are no relations
    }
    return documentParentOf(root, schema, p.fixedValues)
  }, [manager, schema, p.fixedValues])
  const filter = useMemo(
    () => combineExpressions([p.filter, valuesToExpression(rest)]) ?? null,
    [p.filter, rest],
  )
  // a fixed category is not chosen
  const category: string | undefined = documentFieldsOf(schema, p.documentFields).category
  const fixedCategory: boolean = Object.keys(rest).some(
    (n) => n.toLowerCase() == category?.toLowerCase(),
  )
  return (
    <DataSourceDocuments
      aria-label={p.title ?? schema.namePlural ?? schema.name}
      dataSource={dataSource}
      dataSourceManager={manager}
      store={store}
      layout={p.layoutDescription}
      parent={parent}
      values={rest}
      filter={filter}
      chooseCategory={!fixedCategory}
      fields={p.documentFields}
      accept={p.accept}
      maxSize={maxBytes(p)}
      maxFiles={p.maxFiles}
      duplicates={p.duplicates}
      pasteAnywhere={p.pasteAnywhere}
      preview={p.preview}
      defaultView={initial.view ?? p.view}
      onViewChange={(view) => save({ view })}
      showSearch={p.showSearch}
      showViewSwitch={p.showViewSwitch}
      // documents of nobody cannot be stored: without the record they are only shown
      readOnly={p.readOnly || (hasOwner && !parent)}
      onChanged={announce}
      reloadKey={reloadKey}
    />
  )
}

const documentField = (name: string, title: string, usual: string) => ({
  name,
  title,
  type: 'field' as const,
  description: `Default: ${usual}, when it exists.`,
})

export const documentsModule: StandardModule = {
  widgetClass: 'documents',
  title: 'Documents',
  description:
    'The documents of a record: upload, preview, download, rename, delete. An entity describes the files, their contents are behind a service. Typically a detail of list-detail.',
  category: 'Documents',
  icon: 'paperclip',
  component: DocumentsModule,
  parameters: [
    {
      ...entityNameParameter,
      description: 'Name of the entity that describes the files, for example PersonDocument.',
    },
    fileServiceParameter,
    {
      ...fixedValuesParameter,
      description:
        'The record the documents belong to, for example { "PersonId": 5 } (keyField in the details of list-detail). Further values are set in new documents and filter the shown ones. Without the record the documents are only shown.',
    },
    filterParameter,
    storeNameParameter,
    {
      name: 'documentFields',
      title: 'Fields of the entity',
      type: 'object',
      group: 'Data',
      description: 'Only necessary when the fields have other names than the usual ones.',
      items: [
        documentField('name', 'File name', 'FileName, Name or Title'),
        documentField('key', 'Key of the content', 'FileKey, ContentKey, ContentId or StorageKey'),
        documentField('size', 'Size', 'FileSize, Size, FileSizeBytes or Length'),
        documentField('contentType', 'Type', 'ContentType or MimeType'),
        documentField('modified', 'Date', 'UploadedAt, ModifiedAt, CreatedAt or Date'),
        documentField('category', 'Category', 'Category or DocumentType'),
      ],
    },
    titleParameter,
    layoutParameter,
    ...fileViewParameters,
    ...fileRuleParameters,
    {
      name: 'maxFiles',
      title: 'Most documents',
      type: 'number',
      group: 'Behavior',
      description: 'Per record. Default: no limit.',
    },
    {
      name: 'duplicates',
      title: 'Same name again',
      type: 'choice',
      default: 'reject',
      choices: [
        { value: 'reject', label: 'Is not accepted' },
        { value: 'rename', label: 'Gets a number: offer (2).pdf' },
        { value: 'allow', label: 'Is stored as well' },
      ],
      group: 'Behavior',
      description: 'What happens to a file whose name exists already.',
    },
    {
      name: 'pasteAnywhere',
      title: 'Paste with Ctrl+V',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description: 'Copied files and screenshots are added, no matter where the cursor is.',
    },
    { ...readOnlyParameter, description: 'Only show and download.' },
  ],
  events: [],
  outputs: [],
}

export default DocumentsModule
