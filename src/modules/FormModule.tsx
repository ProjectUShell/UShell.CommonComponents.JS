import React, { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { IDataSource, IDataSourceManagerWidget, IWidget } from 'ushell-modulebase'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import DataSourceForm from '../binding/DataSourceForm'
import { RecordUiProvider } from '../binding/recordLinks'
import { entityLayoutOf } from '../binding/schemaFields'
import { useDataSourceForm } from '../binding/useDataSourceForm'
import Button from '../controls/Button'
import { confirmDialog } from '../controls/confirmDialog'
import { EmptyState } from '../controls/LayoutBits'
import {
  entityNameParameter,
  layoutParameter,
  recordEventArgs,
  storeNameParameter,
  titleParameter,
} from './commonParameters'
import { StandardModule } from './moduleDescription'
import { ModuleArea, ModuleProblems, moduleProblems } from './ModuleFrame'
import { ModuleDirtyContext } from './ModuleDirtyContext'
import {
  announceRecordsChanged,
  canCloseUsecase,
  closeUsecase,
  eventTarget,
  fireModuleEvent,
  recordArgs,
  recordLabelOf,
  updateUnitOfWork,
  useModuleContext,
  useViewState,
} from './moduleRuntime'

interface FormModuleParameters {
  entityName: string
  storeName?: string
  title?: string
  layoutDescription?: LayoutDescriptionRoot
  recordKey?: unknown
  defaultValues?: { [field: string]: unknown }
  sectionsAs: 'cards' | 'tabs' | 'accordion' | 'plain'
  columns: 1 | 2 | 3 | 'auto'
  labelPosition: 'top' | 'left'
  toolbar: 'top' | 'bottom'
  allowNew: boolean
  allowDelete: boolean
  readOnly: boolean
  closeAfterSave: boolean
}

/** unsaved input, kept while another tab is shown */
interface FormViewState {
  draft: { recordKey: unknown; values: { [field: string]: unknown } } | null
}

const isKey = (key: unknown): boolean => key !== undefined && key !== null

const FormModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const {
    parameters: p,
    manager,
    widget: latest,
  } = useModuleContext<FormModuleParameters>(widget, formModule.parameters)
  const dataSource: IDataSource | null = useMemo(
    () => (p.entityName ? manager.tryGetDataSource(p.entityName, p.storeName) : null),
    [manager, p.entityName, p.storeName],
  )
  const problems = moduleProblems(widget, formModule.parameters, dataSource, p.entityName)
  if (problems.length > 0)
    return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />
  return (
    <ModuleArea>
      {!isKey(p.recordKey) && !p.allowNew ? (
        <EmptyState title='No record selected' />
      ) : (
        <RecordForm
          key={dataSource!.dataSourceUid + '|' + p.entityName}
          parameters={p}
          dataSource={dataSource!}
          manager={manager}
          widget={latest}
        />
      )}
    </ModuleArea>
  )
}

const RecordForm: React.FC<{
  parameters: FormModuleParameters
  dataSource: IDataSource
  manager: IDataSourceManagerWidget
  widget: React.MutableRefObject<IWidget>
}> = ({ parameters: p, dataSource, manager, widget }) => {
  const schema = dataSource.entitySchema!
  const layout = p.layoutDescription
  const entityLabel: string = entityLayoutOf(layout, schema.name)?.displayLabel || schema.name
  const { initial, save: saveViewState } = useViewState<FormViewState>(widget)
  const [deleting, setDeleting] = useState(false)
  // the draft of the last visit is applied once, from then on the input is recorded
  const [ready, setReady] = useState(false)
  // after creating a record its key stands in the unit of work, the form just goes on with it
  const [recordKey, setRecordKey] = useState<unknown>(p.recordKey)
  useEffect(() => setRecordKey(p.recordKey), [JSON.stringify(p.recordKey ?? null)])

  const applyDraft = () => {
    const draft = initial.draft
    if (
      !ready &&
      draft &&
      !p.readOnly &&
      JSON.stringify(draft.recordKey ?? null) == JSON.stringify(recordKey ?? null)
    )
      formRef.current.setValues(draft.values)
    setReady(true)
  }

  const form = useDataSourceForm<any>(dataSource, {
    dataSourceManager: manager,
    layout,
    recordKey,
    defaultValues: p.defaultValues,
    // there is no parent record around the form that would set its key
    showParentKeys: true,
    readOnly: p.readOnly,
    onLoaded: applyDraft,
    onSaved: (record, wasNew) => {
      const args = recordArgs(dataSource, record, layout)
      saveViewState({ draft: null })
      if (wasNew && isKey(args.key)) {
        setRecordKey(args.key)
        updateUnitOfWork(widget.current, { recordKey: args.key, recordLabel: args.label })
      } else if (widget.current.state.unitOfWork?.recordLabel !== undefined)
        updateUnitOfWork(widget.current, { recordLabel: args.label })
      announceRecordsChanged(schema.name)
      fireModuleEvent(widget.current, 'saved', { ...args, wasNew })
      if (p.closeAfterSave) closeUsecase(widget.current)
    },
  })
  const formRef = useRef(form)
  formRef.current = form

  // a new record is there at once, an existing one after loading (onLoaded)
  useEffect(() => {
    if (!isKey(recordKey)) applyDraft()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!ready || form.loading) return
    const values: { [field: string]: unknown } = {}
    form.dirtyFields.forEach((f) => (values[f] = form.record[f]))
    saveViewState({ draft: form.dirty ? { recordKey: recordKey ?? null, values } : null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, form.loading, form.record, form.original])

  const reportDirty = useContext(ModuleDirtyContext)
  useEffect(() => {
    if (ready) reportDirty?.(form.dirty)
  }, [ready, form.dirty, reportDirty])

  const label: string = form.isNew ? '' : recordLabelOf(schema, form.original, layout)

  const remove = async () => {
    const ok: boolean = await confirmDialog({
      title: `Delete "${label || entityLabel}"?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    setDeleting(true)
    try {
      if (((await dataSource.entityDeleteMethod([form.original])) as unknown) === false)
        throw new Error('The data source did not accept the change.')
      announceRecordsChanged(schema.name)
      saveViewState({ draft: null })
      fireModuleEvent(widget.current, 'deleted', recordArgs(dataSource, form.original, layout))
      if (canCloseUsecase(widget.current)) closeUsecase(widget.current)
      else {
        updateUnitOfWork(widget.current, { recordKey: null })
        setRecordKey(undefined)
      }
    } catch (e: any) {
      form.setFormError(String(e?.message ?? e))
    } finally {
      setDeleting(false)
    }
  }
  const canDelete: boolean =
    p.allowDelete &&
    !p.readOnly &&
    !form.isNew &&
    !form.loading &&
    !form.loadError &&
    form.capabilities.canDelete !== false

  const cancel = () => {
    saveViewState({ draft: null })
    fireModuleEvent(widget.current, 'cancelled', { entityName: schema.name, key: recordKey })
    closeUsecase(widget.current)
  }

  return (
    <RecordUiProvider
      canOpenRecord={(name) => !!eventTarget(widget.current, 'recordOpened', name, schema.name)}
      openRecord={(name, key) => {
        fireModuleEvent(widget.current, 'recordOpened', { entityName: name, key }, schema.name)
      }}
    >
      <DataSourceForm
        form={form}
        dataSource={dataSource}
        dataSourceManager={manager}
        layout={layout}
        title={
          p.title ??
          (form.isNew ? `New ${entityLabel}` : [entityLabel, label].filter(Boolean).join(': '))
        }
        sectionsAs={p.sectionsAs}
        columns={p.columns}
        labelPosition={p.labelPosition}
        toolbar={p.toolbar}
        onCancel={canCloseUsecase(widget.current) ? cancel : undefined}
        actions={
          canDelete ? (
            <Button variant='danger' disabled={deleting} onClick={() => void remove()}>
              Delete
            </Button>
          ) : undefined
        }
      />
    </RecordUiProvider>
  )
}

export const formModule: StandardModule = {
  widgetClass: 'form',
  title: 'Form',
  description:
    'One record of an entity: a new one, or the one whose key is passed. Typically opened by a double click in a table.',
  category: 'Records',
  icon: 'file-text',
  component: FormModule,
  parameters: [
    entityNameParameter,
    {
      name: 'recordKey',
      title: 'Key of the record',
      type: 'recordKey',
      group: 'Data',
      perInstance: true,
      description: 'The record to edit. Without a key the form creates a new record.',
    },
    {
      name: 'defaultValues',
      title: 'Values of new records',
      type: 'values',
      group: 'Data',
      perInstance: true,
      description: 'Start values of a new record, for example the key of the customer.',
    },
    storeNameParameter,
    {
      ...titleParameter,
      description: 'Heading above the form. Default: the entity and the label of the record.',
    },
    {
      name: 'recordLabel',
      title: 'Label of the record',
      type: 'text',
      group: 'Display',
      perInstance: true,
      description:
        'For the title of the tab: pass commandArgs://label and write {recordLabel} in the title of the use case. It follows the record after saving.',
    },
    layoutParameter,
    {
      name: 'sectionsAs',
      title: 'Sections',
      type: 'choice',
      default: 'cards',
      choices: [
        { value: 'cards', label: 'Cards' },
        { value: 'tabs', label: 'Tabs' },
        { value: 'accordion', label: 'Accordion' },
        { value: 'plain', label: 'Plain' },
      ],
      group: 'Display',
      description: 'How the sections of the layout (partitions) are shown.',
    },
    {
      name: 'columns',
      title: 'Columns of the fields',
      type: 'choice',
      default: 'auto',
      choices: [
        { value: 'auto', label: 'As many as fit' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
        { value: 3, label: '3' },
      ],
      group: 'Display',
      description: 'Number of fields next to each other.',
    },
    {
      name: 'labelPosition',
      title: 'Labels',
      type: 'choice',
      default: 'top',
      choices: [
        { value: 'top', label: 'Above the field' },
        { value: 'left', label: 'Left of the field' },
      ],
      group: 'Display',
      description: 'Where the labels are.',
    },
    {
      name: 'toolbar',
      title: 'Buttons',
      type: 'choice',
      default: 'top',
      choices: [
        { value: 'top', label: 'Above the form' },
        { value: 'bottom', label: 'Below the form' },
      ],
      group: 'Display',
      description: 'Where "Save" and the other buttons are.',
    },
    {
      name: 'allowNew',
      title: 'New records',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'Off: without a key the form says that no record is selected.',
    },
    {
      name: 'allowDelete',
      title: 'Delete the record',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description: 'Shows "Delete" when the data source can delete records.',
    },
    {
      name: 'readOnly',
      title: 'Read only',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description: 'The values can only be read.',
    },
    {
      name: 'closeAfterSave',
      title: 'Close after saving',
      type: 'boolean',
      default: false,
      group: 'Behavior',
      description: 'Closes the tab or the dialog after saving. No effect in fixed tabs.',
    },
  ],
  events: [
    {
      name: 'saved',
      title: 'Saved',
      description: 'The record was saved.',
      args: [...recordEventArgs, { name: 'wasNew', description: 'true for a new record.' }],
    },
    {
      name: 'deleted',
      title: 'Deleted',
      description: 'The record was deleted.',
      args: recordEventArgs,
    },
    {
      name: 'cancelled',
      title: 'Cancelled',
      description: 'The form was closed with "Cancel".',
      args: recordEventArgs.slice(0, 2),
    },
    {
      name: 'recordOpened',
      title: 'Linked record opened',
      description:
        'Click on the link of a chosen lookup value. The link only appears for entities with a command.',
      perEntity: true,
      args: recordEventArgs.slice(0, 2),
    },
  ],
  outputs: [
    {
      name: 'recordKey',
      title: 'Key of the record',
      description: 'Also set after a new record was saved.',
    },
  ],
}

export default FormModule
