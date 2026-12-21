import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { IDataSourceCapabilities } from 'ushell-modulebase'
import { LogicalExpression, SortingField } from 'fusefx-repositorycontract'
import { EntityLayout } from '../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import DataSourceForm from '../binding/DataSourceForm'
import { fieldsFromSchema, propertyKeyOf } from '../binding/schemaFields'
import { combineExpressions } from '../binding/columnFilters'
import Alert from '../controls/Alert'
import Dialog from '../controls/Dialog'
import Select from '../controls/Select'
import Icon from '../icons/Icon'
import { cx } from '../controls/controlStyles'
import DocumentList, { DocumentListProps } from './DocumentList'
import FileUpload, { FileUploadProps } from './FileUpload'
import {
  DocumentFields,
  DocumentTarget,
  deleteDocument,
  documentFieldsOf,
  documentFilterOf,
  documentOfRecord,
  hasParentKey,
  saveDocument,
} from './documentRecords'
import { DocumentInfo, FileRules, fileKindOf } from './fileModel'

export interface DataSourceDocumentsProps<T = any>
  extends
    Omit<DocumentTarget, 'dataSource'>,
    FileRules,
    Pick<
      DocumentListProps<T>,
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
      | 'className'
    >,
    Pick<FileUploadProps, 'pasteAnywhere' | 'parallel'> {
  dataSource: DocumentTarget['dataSource'] | null | undefined
  /** labels and values of the category and the other fields */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** only these documents, in addition to the ones of the parent; new ones need fitting `values` */
  filter?: LogicalExpression | null
  /** false: new documents get the category of `values`, the user does not choose it (default true) */
  chooseCategory?: boolean
  /** only show and download */
  readOnly?: boolean
  /** pictures of images in the tiles are loaded up to this size (default 2 MB, 0: only icons) */
  maxThumbnailSize?: number
  /** after a file was stored, changed or deleted */
  onChanged?: () => void
  /** changing this value loads the list again */
  reloadKey?: unknown
}

/** more documents than this are not loaded for one record */
const maxDocuments = 500

/**
 * The documents of a record, complete: upload (at once), list or tiles, preview, download, rename and
 * delete. The descriptions are records of an `IDataSource` (FUSE-fx repository, ...), the contents are
 * in a `FileStore`. The relation of the schema connects the documents with the parent.
 *
 * @example
 * <DataSourceDocuments dataSource={host.tryGetDataSource('PersonDocument')} dataSourceManager={host}
 *   parent={{ entityName: 'Person', record: person }} store={store} accept='.pdf,image/*' />
 */
function DataSourceDocuments<T = any>(props: DataSourceDocumentsProps<T>): React.ReactElement {
  const { dataSource, dataSourceManager, store, layout, readOnly = false, reloadKey } = props
  const { maxThumbnailSize = 2 * 1024 * 1024, chooseCategory = true, onChanged } = props
  const schema = dataSource?.entitySchema
  const givenFields: string = JSON.stringify(props.fields ?? {})
  const fields: DocumentFields = useMemo(
    () => documentFieldsOf(schema, JSON.parse(givenFields)),
    [schema, givenFields],
  )
  const target: DocumentTarget | null = dataSource ? { ...props, dataSource } : null

  // ------------------------------------------------------- schema: relation, category, own fields
  let setupError: string | null = null
  let filter: any
  let ready = false
  if (target) {
    try {
      filter = combineExpressions([documentFilterOf(target), props.filter]) ?? undefined
      ready = hasParentKey(target)
    } catch (e: any) {
      setupError = e.message
    }
    if (!fields.name || !fields.key)
      setupError = `${schema?.name ?? 'The entity'} has no field for the ${fields.name ? 'key of the content' : 'file name'}. Set "fields".`
  }
  const formFields = useMemo(
    () =>
      schema
        ? fieldsFromSchema(schema, {
            layout,
            schemaRoot: props.schemaRoot ?? dataSourceManager?.getSchemaRoot?.(),
          })
        : [],
    [schema, layout, props.schemaRoot, dataSourceManager],
  )
  const choices = formFields.find((f) => f.name == fields.category)?.choices
  const choicesRef = useRef(choices)
  choicesRef.current = choices
  const [category, setCategory] = useState<unknown>(undefined)
  const categoryValue: unknown =
    category ?? (fields.category && props.values?.[fields.category]) ?? choices?.[0]?.value
  /** what "Properties" can change: everything except the facts about the content */
  const ownFields: string[] = formFields
    .filter(
      (f) =>
        f.settableOnUpdate &&
        !f.hidden &&
        ![fields.name, fields.key, fields.size, fields.contentType, fields.modified].includes(
          f.name,
        ),
    )
    .map((f) => f.name)

  // ------------------------------------------------------------------------------ loading
  const [result, setResult] = useState<{ records: any[]; total: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [capabilities, setCapabilities] = useState<IDataSourceCapabilities>({})
  const filterKey: string = JSON.stringify(filter ?? null)
  const usable: boolean = !!dataSource && !setupError && ready

  // another record: nothing of the former one may stay visible
  useEffect(() => setResult(null), [dataSource, filterKey])
  useEffect(() => {
    if (!usable) return
    let current = true
    setLoading(true)
    setError(null)
    const sorting: SortingField[] = [{ fieldName: fields.name!, descending: false }]
    Promise.resolve()
      .then(() =>
        dataSource!.getRecords(
          filterKey == 'null' ? undefined : JSON.parse(filterKey),
          { pageNumber: 1, pageSize: maxDocuments },
          sorting,
        ),
      )
      .then((r) => current && setResult({ records: r?.page ?? [], total: r?.total ?? 0 }))
      .catch((e) => current && setError(String((typeof e == 'string' ? e : e?.message) || e)))
      .finally(() => current && setLoading(false))
    return () => {
      current = false
    }
  }, [dataSource, usable, filterKey, fields, version, reloadKey])
  useEffect(() => {
    let current = true
    setCapabilities({})
    dataSource
      ?.getCapabilities?.()
      .then((c) => current && setCapabilities(c ?? {}))
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [dataSource])
  const changed = useCallback(() => {
    setVersion((v) => v + 1)
    onChanged?.()
  }, [onChanged])

  const documents: DocumentInfo<T>[] = useMemo(
    () =>
      schema && result
        ? result.records.map((r) =>
            documentOfRecord(
              r,
              schema,
              fields,
              (v) => choicesRef.current?.find((c) => String(c.value) == String(v))?.label,
            ),
          )
        : [],
    [schema, result, fields, choices?.length],
  )

  const [edited, setEdited] = useState<any>(null)
  const canUpdate: boolean = !readOnly && capabilities.canUpdate !== false
  const loadContent = useCallback(
    (d: DocumentInfo<T>, o: any) =>
      d.key ? store.download(d.key, o) : Promise.reject(new Error('The document has no content')),
    [store],
  )

  if (!dataSource) return <Alert level='warning'>There is no data source for the documents.</Alert>
  if (setupError)
    return (
      <Alert level='danger' title='The documents cannot be shown'>
        {setupError}
      </Alert>
    )
  if (!ready) return <Alert level='info'>Save the record first, then you can add documents.</Alert>
  return (
    <div className={cx('flex min-w-0 flex-col gap-3', props.className)}>
      {!readOnly && capabilities.canAdd !== false && (
        <div className='flex min-w-0 flex-col gap-2'>
          {choices && choices.length > 0 && chooseCategory && (
            <label className='flex items-center gap-2 text-sm text-fg'>
              Category of new documents
              <Select
                aria-label='Category of new documents'
                className='w-48'
                options={choices}
                value={categoryValue}
                onChange={(v) => setCategory(v)}
              />
            </label>
          )}
          <FileUpload
            // another record ends the queue: waiting files must not be added to the wrong one
            key={filterKey}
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
              saveDocument(
                file,
                {
                  ...target!,
                  values: {
                    ...props.values,
                    ...(choices && fields.category ? { [fields.category]: categoryValue } : {}),
                  },
                },
                task,
              )
            }
            onUploaded={changed}
          />
        </div>
      )}
      <DocumentList<T>
        aria-label={props['aria-label']}
        documents={documents}
        loading={loading}
        error={error}
        loadContent={loadContent}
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
        canChange={props.canChange}
        loadThumbnail={
          maxThumbnailSize > 0
            ? async (d) =>
                fileKindOf(d.name, d.contentType) == 'image' &&
                (d.size ?? Infinity) <= maxThumbnailSize
                  ? loadContent(d, {})
                  : null
            : undefined
        }
        actions={(d) => [
          ...(canUpdate && ownFields.length > 0 && (props.canChange?.(d) ?? true)
            ? [
                {
                  label: 'Properties',
                  icon: <Icon name='sliders-horizontal' />,
                  onClick: () => setEdited(d.record),
                },
              ]
            : []),
          ...(props.actions?.(d) ?? []),
        ]}
        onRename={
          canUpdate
            ? async (d, name) => {
                const record: any = { ...(d.record as any) }
                record[propertyKeyOf(record, fields.name!)] = name
                if (((await dataSource.entityUpdateMethod(record)) as unknown) === false)
                  throw new Error('The document was not saved')
                changed()
              }
            : undefined
        }
        onDelete={
          !readOnly && capabilities.canDelete !== false
            ? async (d) => {
                await deleteDocument(d.record, target!)
                changed()
              }
            : undefined
        }
      />
      {result && result.total > result.records.length && (
        <Alert level='warning'>
          Only the first {result.records.length} of {result.total} documents are shown.
        </Alert>
      )}
      {edited && (
        <Dialog
          open
          size='medium'
          title={String(edited[propertyKeyOf(edited, fields.name!)] ?? 'Properties')}
          closeOnBackdrop={false}
          dismissible={false}
        >
          <DataSourceForm
            dataSource={dataSource}
            dataSourceManager={dataSourceManager}
            schemaRoot={props.schemaRoot}
            layout={layout}
            record={edited}
            include={ownFields}
            sectionsAs='plain'
            toolbar='bottom'
            onCancel={() => setEdited(null)}
            onSaved={() => {
              setEdited(null)
              changed()
            }}
          />
        </Dialog>
      )}
    </div>
  )
}

export default DataSourceDocuments
