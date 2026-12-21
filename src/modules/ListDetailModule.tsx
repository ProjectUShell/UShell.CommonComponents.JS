import React, { useEffect, useMemo, useRef, useState } from 'react'
import { IWidget } from 'ushell-modulebase'
import Button from '../controls/Button'
import { confirmDialog } from '../controls/confirmDialog'
import { DataTableDensity } from '../controls/DataTable'
import { DataTableSort } from '../controls/dataTableModel'
import { EmptyState } from '../controls/LayoutBits'
import SplitPane from '../controls/SplitPane'
import Tabs from '../controls/Tabs'
import Icon from '../icons/Icon'
import {
  allowDeleteParameter,
  allowNewParameter,
  entityNameParameter,
  layoutParameter,
  readOnlyParameter,
  recordDataParameters,
  recordEventArgs,
} from './commonParameters'
import { ModuleDirtyContext } from './ModuleDirtyContext'
import { ModuleParameter, StandardModule } from './moduleDescription'
import { RecordModule, RecordParameters, useRecordModule } from './moduleRecords'
import { updateUnitOfWork } from './moduleRuntime'
import NestedModule from './NestedModule'
import { tableModule } from './TableModule'

interface DetailDescription {
  title: string
  widgetClass: string
  /** foreign key: the module shows the records that belong to the selected one */
  keyField?: string
  unitOfWorkDefaults?: { [name: string]: any }
}

interface ListDetailParameters extends Omit<RecordParameters, 'editInDialog'> {
  entityName: string
  storeName?: string
  recordKey?: unknown
  details: DetailDescription[]
  arrangement: 'beside' | 'below'
  listSize: number
  fields?: string[]
  hiddenFields?: string[]
  sorting?: DataTableSort[]
  pageSize: number
  density?: DataTableDensity
  showSearch: boolean
  advancedFilter: boolean
}

type Selection = { key: any } | 'new' | null

/** the detail replaces the list below this width */
const NARROW = 640
/** event of the list that stays inside this module */
const NEW = '#new'

const isKey = (key: unknown): boolean => key !== undefined && key !== null
const idOf = (selection: Selection): string =>
  selection === null ? '' : selection == 'new' ? 'new' : JSON.stringify(selection.key)

function useWidth(ref: React.RefObject<HTMLElement>): number {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    if (typeof ResizeObserver == 'undefined') return
    const observer = new ResizeObserver(() => setWidth(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return width
}

const ListDetailModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const m = useRecordModule<ListDetailParameters>(widget, listDetailModule.parameters)
  if (m.problems) return <>{m.problems}</>
  return <ListDetail key={m.dataSource.dataSourceUid + '|' + m.parameters.entityName} {...m} />
}

const ListDetail: React.FC<RecordModule<ListDetailParameters>> = ({ parameters: p, widget }) => {
  const root = useRef<HTMLDivElement>(null)
  const width: number = useWidth(root)
  const narrow: boolean = width > 0 && width < NARROW
  const uow: any = widget.current.state.unitOfWork

  // ---------------------------------------------------------------- selection
  const [selection, setSelection] = useState<Selection>(() => {
    if (uow?.viewState?.isNew) return 'new'
    const key: any = uow?.selectedKeys?.[0] ?? p.recordKey
    return isKey(key) ? { key } : null
  })
  const [tab, setTab] = useState<string>(() => uow?.viewState?.detail ?? '0')
  const active = useRef('')
  active.current = idOf(selection)
  /** null: the form did not tell yet, e.g. because another tab of the detail is shown */
  const dirty = useRef<boolean | null>(null)
  const [reportDirty] = useState(() => (value: boolean) => {
    dirty.current = value
  })

  const select = (next: Selection) => {
    dirty.current = null
    // from here on late changes of the former detail are dropped
    active.current = idOf(next)
    setSelection(next)
    updateUnitOfWork(widget.current, {
      selectedKeys: next && next != 'new' ? [next.key] : [],
      viewState: { isNew: next == 'new', detail: tab },
      nested: { list: widget.current.state.unitOfWork?.nested?.list ?? {} },
    })
  }
  const hasDraft = (): boolean =>
    dirty.current ??
    Object.values(widget.current.state.unitOfWork?.nested ?? {}).some(
      (n: any) => !!n?.viewState?.draft,
    )
  /** asks first when the shown record has unsaved input */
  const change = async (next: Selection) => {
    if (idOf(next) == active.current) return
    if (
      hasDraft() &&
      !(await confirmDialog({
        title: 'Discard the changes?',
        message: 'The changes of the shown record are not saved.',
        confirmLabel: 'Discard',
        danger: true,
      }))
    )
      return
    select(next)
  }

  // ---------------------------------------------------------------- list
  const opened: any = uow?.events?.recordOpened
  const listDefaults = useMemo(
    () => ({
      entityName: p.entityName,
      storeName: p.storeName,
      layoutDescription: p.layoutDescription,
      fixedValues: p.fixedValues,
      filter: p.filter,
      fields: p.fields,
      hiddenFields: p.hiddenFields,
      sorting: p.sorting,
      pageSize: p.pageSize,
      density: p.density,
      showSearch: p.showSearch,
      advancedFilter: p.advancedFilter,
      readOnly: p.readOnly,
      allowNew: p.allowNew,
      // the detail deletes, the list would leave it with a missing record
      allowDelete: false,
      editInDialog: false,
      selectionMode: 'single',
      events: { recordOpened: opened, newRecord: NEW },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p, JSON.stringify(opened ?? null)],
  )
  const list = (
    <NestedModule
      widget={widget}
      id='list'
      widgetClass='table'
      defaults={listDefaults}
      values={{ selectedKeys: selection && selection != 'new' ? [selection.key] : [] }}
      onUnitOfWork={(changed) => {
        // a second click does not deselect
        const key: any = changed.selectedKeys?.[0]
        if (isKey(key)) void change({ key })
      }}
      onEvent={(name) => {
        if (name != NEW) return false
        void change('new')
        return true
      }}
    />
  )

  // ---------------------------------------------------------------- detail
  const selectionId: string = idOf(selection)
  const contentOf = (d: DetailDescription, index: number) => {
    const key: any = selection && selection != 'new' ? selection.key : undefined
    const own: any = d.unitOfWorkDefaults
    const shared: any = { layoutDescription: p.layoutDescription, readOnly: p.readOnly }
    const ofRecord: any = {
      entityName: p.entityName,
      storeName: p.storeName,
      allowDelete: p.allowDelete,
      defaultValues: { ...p.defaultValues, ...p.fixedValues },
    }
    const values: any = d.keyField
      ? { fixedValues: { ...own?.fixedValues, [d.keyField]: key } }
      : isKey(key)
        ? { recordKey: key }
        : {}
    return (
      <NestedModule
        key={`${selectionId}.${index}`}
        widget={widget}
        id={`${selectionId}.${index}`}
        widgetClass={d.widgetClass}
        defaults={d.keyField ? { ...shared, ...own } : { ...shared, ...ofRecord, ...own }}
        values={values}
        isActive={() => active.current == selectionId}
        onUnitOfWork={(changed) => {
          if (d.keyField) return
          // the form created the record or deleted it
          if (selection == 'new') {
            if (isKey(changed.recordKey)) select({ key: changed.recordKey })
          } else if (changed.recordKey === null) select(null)
        }}
      />
    )
  }
  // what belongs to a record comes after creating it
  const shown = p.details
    .map((d, index) => ({ d, index }))
    .filter(({ d }) => selection != 'new' || !d.keyField)
  const current: string = shown.some(({ index }) => String(index) == tab)
    ? tab
    : String(shown[0]?.index ?? 0)
  const detail =
    selection === null ? (
      <EmptyState title='No record selected' />
    ) : shown.length == 1 ? (
      contentOf(shown[0].d, shown[0].index)
    ) : (
      <Tabs
        aria-label='Details'
        fill
        className='flex h-full min-h-0 flex-col'
        panelClassName='min-h-0 flex-1'
        value={current}
        onChange={(id) => {
          setTab(id)
          updateUnitOfWork(widget.current, {
            viewState: { isNew: selection == 'new', detail: id },
          })
        }}
        items={shown.map(({ d, index }) => ({
          id: String(index),
          label: d.title,
          content: () => contentOf(d, index),
        }))}
      />
    )

  return (
    <ModuleDirtyContext.Provider value={reportDirty}>
      <div ref={root} className='flex h-full min-h-0 w-full min-w-0 flex-1 flex-col bg-surface'>
        {!narrow ? (
          <SplitPane
            className='min-h-0 flex-1'
            orientation={p.arrangement == 'below' ? 'vertical' : 'horizontal'}
            defaultSize={`${p.listSize}%`}
            minSize={p.arrangement == 'below' ? 160 : 240}
            aria-label='Size of the list'
          >
            {list}
            {detail}
          </SplitPane>
        ) : selection === null ? (
          list
        ) : (
          <>
            <div className='border-b border-border p-2'>
              <Button
                size='small'
                icon={<Icon name='arrow-left' />}
                onClick={() => void change(null)}
              >
                Back to the list
              </Button>
            </div>
            <div className='min-h-0 flex-1'>{detail}</div>
          </>
        )}
      </div>
    </ModuleDirtyContext.Provider>
  )
}

const fromTable = (...names: string[]): ModuleParameter[] =>
  names.map((name) => tableModule.parameters.find((p) => p.name == name)!)

export const listDetailModule: StandardModule = {
  widgetClass: 'list-detail',
  aliases: ['master-detail'],
  title: 'List with detail',
  description:
    'A list and next to it the selected record: its form and, as tabs, everything that belongs to it, for example the orders of a customer.',
  category: 'Records',
  icon: 'panel-left',
  component: ListDetailModule,
  parameters: [
    entityNameParameter,
    {
      name: 'recordKey',
      title: 'Record at the start',
      type: 'recordKey',
      group: 'Data',
      perInstance: true,
      description: 'Key of the record that is selected first.',
    },
    ...recordDataParameters,
    {
      name: 'details',
      title: 'Details',
      type: 'items',
      default: [{ title: 'Details', widgetClass: 'form' }],
      group: 'Display',
      description:
        'Modules for the selected record, several ones as tabs. Layout and "Read only" are taken over when the entry does not set them.',
      items: [
        {
          name: 'title',
          title: 'Title of the tab',
          type: 'text',
          required: true,
          description: 'Shown when there are several details.',
        },
        {
          name: 'widgetClass',
          title: 'Module',
          type: 'module',
          required: true,
          description:
            'form for the record itself; table, documents, kanban, calendar or timeline for what belongs to it.',
        },
        {
          name: 'keyField',
          title: 'Foreign key',
          type: 'text',
          description:
            'Field of the other entity with the key of the selected record, for example CustomerId. Without it the module gets the selected record itself (recordKey).',
        },
        {
          name: 'unitOfWorkDefaults',
          title: 'Parameters',
          type: 'moduleParameters',
          description: 'Parameters of the module, with a foreign key at least entityName.',
        },
      ],
    },
    layoutParameter,
    {
      name: 'arrangement',
      title: 'Arrangement',
      type: 'choice',
      default: 'beside',
      choices: [
        { value: 'beside', label: 'Detail beside the list' },
        { value: 'below', label: 'Detail below the list' },
      ],
      group: 'Display',
      description: 'On narrow screens the detail replaces the list, with a button back.',
    },
    {
      name: 'listSize',
      title: 'Size of the list',
      type: 'number',
      default: 40,
      group: 'Display',
      description: 'In percent; the user can move the line between list and detail.',
    },
    ...fromTable(
      'fields',
      'hiddenFields',
      'sorting',
      'pageSize',
      'density',
      'showSearch',
      'advancedFilter',
    ),
    allowNewParameter,
    allowDeleteParameter,
    readOnlyParameter,
  ],
  events: [
    {
      name: 'recordOpened',
      title: 'Record opened',
      description: 'Double click on a row of the list, for example to open a tab of its own.',
      args: recordEventArgs,
    },
  ],
  outputs: [
    {
      name: 'selectedKeys',
      title: 'Selected key',
      description: 'List with the key of the selected record; use selectedKeys.0.',
    },
  ],
}

export default ListDetailModule
