/* What a module can do with the records of its entity: open, create, delete, with commands or a dialog. */
import React, { useEffect, useMemo, useState } from 'react'
import { EntitySchema } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import {
  IDataSource,
  IDataSourceCapabilities,
  IDataSourceManagerWidget,
  IWidget,
} from 'ushell-modulebase'
import { LayoutDescriptionRoot } from '../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { combineExpressions } from '../binding/columnFilters'
import RecordDialog from '../binding/RecordDialog'
import { createRecordOf, entityLayoutOf, fieldsFromSchema } from '../binding/schemaFields'
import Button from '../controls/Button'
import { confirmDialog } from '../controls/confirmDialog'
import { showToast } from '../controls/Toast'
import Icon from '../icons/Icon'
import { ModuleParameter } from './moduleDescription'
import { ModuleProblems, moduleProblems } from './ModuleFrame'
import {
  announceRecordsChanged,
  fireModuleEvent,
  recordArgs,
  recordLabelOf,
  useModuleContext,
  useRecordsChanged,
  valuesToExpression,
} from './moduleRuntime'

export interface RecordParameters {
  layoutDescription?: LayoutDescriptionRoot
  fixedValues?: { [field: string]: unknown }
  filter?: LogicalExpression
  defaultValues?: { [field: string]: unknown }
  editInDialog: boolean
  allowNew: boolean
  allowDelete: boolean
  readOnly: boolean
}

export function useCapabilities(dataSource: IDataSource): IDataSourceCapabilities {
  const [capabilities, setCapabilities] = useState<IDataSourceCapabilities>({})
  useEffect(() => {
    let active = true
    dataSource
      .getCapabilities?.()
      .then((c) => active && setCapabilities(c ?? {}))
      .catch((e) => console.warn('Reading the capabilities failed', e))
    return () => {
      active = false
    }
  }, [dataSource])
  return capabilities
}

export interface ModuleRecords {
  schema: EntitySchema
  entityLabel: string
  /** filter and fixedValues together */
  filter: LogicalExpression | null
  capabilities: IDataSourceCapabilities
  canUpdate: boolean
  canDelete: boolean
  /** a double click or click does something */
  opens: boolean
  creates: boolean
  /** a command stands for this event */
  hasCommand: (eventName: string) => boolean
  open: (record: any) => void
  create: (values?: { [field: string]: unknown }) => void
  remove: (record: any) => Promise<void>
  /** "New ...", undefined when nothing can be created */
  newButton: React.ReactNode
  /** the open dialog, to be rendered by the module */
  dialog: React.ReactNode
}

export function useModuleRecords(
  widget: React.MutableRefObject<IWidget>,
  dataSource: IDataSource,
  manager: IDataSourceManagerWidget,
  p: RecordParameters,
): ModuleRecords {
  const schema: EntitySchema = dataSource.entitySchema!
  const layout = p.layoutDescription
  const entityLabel: string = entityLayoutOf(layout, schema.name)?.displayLabel || schema.name
  const capabilities = useCapabilities(dataSource)
  const [edited, setEdited] = useState<{ record: any; isNew: boolean } | null>(null)

  const filter: LogicalExpression | null = useMemo(
    () => combineExpressions([p.filter, valuesToExpression(p.fixedValues)]) ?? null,
    [p.filter, p.fixedValues],
  )
  const hasCommand = (eventName: string): boolean =>
    !!widget.current.state.unitOfWork?.events?.[eventName]
  const canUpdate: boolean = !p.readOnly && capabilities.canUpdate !== false
  const canDelete: boolean = !p.readOnly && p.allowDelete && capabilities.canDelete !== false
  const opens: boolean = p.editInDialog || hasCommand('recordOpened')
  const creates: boolean =
    !p.readOnly &&
    p.allowNew &&
    capabilities.canAdd !== false &&
    (p.editInDialog || hasCommand('newRecord'))

  const open = (record: any) => {
    if (fireModuleEvent(widget.current, 'recordOpened', recordArgs(dataSource, record, layout)))
      return
    if (p.editInDialog) setEdited({ record, isNew: false })
  }
  const create = (more?: { [field: string]: unknown }) => {
    const values = { ...p.defaultValues, ...more, ...p.fixedValues }
    if (fireModuleEvent(widget.current, 'newRecord', { entityName: schema.name, values })) return
    const fields = fieldsFromSchema(schema, {
      schemaRoot: manager.getSchemaRoot(),
      layout,
      showParentKeys: true,
    })
    setEdited({ record: createRecordOf(dataSource, fields, values), isNew: true })
  }
  const remove = async (record: any) => {
    const ok: boolean = await confirmDialog({
      title: `Delete "${recordLabelOf(schema, record, layout) || entityLabel}"?`,
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try {
      if (((await dataSource.entityDeleteMethod([record])) as unknown) === false)
        throw new Error('The data source did not accept the change.')
      announceRecordsChanged(schema.name)
    } catch (e: any) {
      showToast({ level: 'danger', title: 'Not deleted', message: String(e?.message ?? e) })
    }
  }

  return {
    schema,
    entityLabel,
    filter,
    capabilities,
    canUpdate,
    canDelete,
    opens,
    creates,
    hasCommand,
    open,
    create,
    remove,
    newButton: creates ? (
      <Button size='small' variant='primary' icon={<Icon name='plus' />} onClick={() => create()}>
        New {entityLabel}
      </Button>
    ) : undefined,
    dialog: edited && (
      <RecordDialog
        dataSource={dataSource}
        dataSourceManager={manager}
        layout={layout}
        // the parent record can be chosen, unless only the records of one parent are shown
        showParentKeys
        exclude={Object.keys(p.fixedValues ?? {})}
        record={edited.record}
        isNew={edited.isNew}
        readOnly={!edited.isNew && !canUpdate}
        heading={
          edited.isNew
            ? `New ${entityLabel}`
            : recordLabelOf(schema, edited.record, layout) || entityLabel
        }
        canDelete={!edited.isNew && canDelete}
        onClose={(changed) => {
          setEdited(null)
          if (changed) announceRecordsChanged(schema.name)
        }}
      />
    ),
  }
}

/** the start of every module with records: parameters, data source and what is wrong with them */
export function useRecordModule<P extends { entityName: string; storeName?: string }>(
  widget: IWidget,
  descriptions: ModuleParameter[],
): RecordModule<P> {
  const { parameters, manager, widget: latest } = useModuleContext<P>(widget, descriptions)
  const { entityName, storeName } = parameters
  const dataSource: IDataSource | null = useMemo(
    () => (entityName ? manager.tryGetDataSource(entityName, storeName) : null),
    [manager, entityName, storeName],
  )
  const problems = moduleProblems(widget, descriptions, dataSource, entityName)
  return {
    parameters,
    manager,
    widget: latest,
    dataSource: dataSource!,
    problems:
      problems.length > 0 ? (
        <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />
      ) : null,
  }
}

export interface RecordModule<P> {
  parameters: P
  manager: IDataSourceManagerWidget
  widget: React.MutableRefObject<IWidget>
  dataSource: IDataSource
  /** shown instead of the module */
  problems: React.ReactNode
}

/** loads again when records were changed elsewhere; `announce` tells the others about own changes */
export function useReloadKey(entityName: string): { reloadKey: number; announce: () => void } {
  const [reloadKey, setReloadKey] = useState(0)
  const [source] = useState(() => ({}))
  useRecordsChanged(entityName, () => setReloadKey((n) => n + 1), source)
  return { reloadKey, announce: () => announceRecordsChanged(entityName, source) }
}
