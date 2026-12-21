import React, { useEffect, useMemo, useRef, useState } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSource } from 'ushell-modulebase'
import { ObjectGraphNode } from '../ObjectGraphNode'
import EntityTable from '../_Organisms/EntityTable'
import EntityForm from '../_Organisms/EntityForm'
import { getParentFilter, getParentKey, setParentId } from '../../../data/DataSourceService'
import { EntitySchemaService } from '../../../data/EntitySchemaService'
import ErrorPage from '../../../_Molecules/ErrorScreen'
import { LayoutDescriptionRoot } from '../../../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { IDataSourceManagerWidget } from './IDataSourceManagerWidget'
import SplitPane from '../../../controls/SplitPane'
import Tabs from '../../../controls/Tabs'
import IconButton from '../../../controls/IconButton'
import Button from '../../../controls/Button'
import { confirmDialog } from '../../../controls/confirmDialog'
import { showToast } from '../../../controls/Toast'
import GuifadBreadcrumbs, { GuifadLevel } from '../navigation/GuifadBreadcrumbs'
import GuifadStructureTree, { ANCHOR_NODE_ID } from '../navigation/GuifadStructureTree'
import GuifadMiniDetails from '../navigation/GuifadMiniDetails'
import GuifadSubItemsList from '../navigation/GuifadSubItemsList'
import GuifadStack, { GuifadStackEntry } from '../navigation/GuifadStack'
import {
  GuifadSubEntity,
  embeddedSubEntitiesOf,
  recordLabelOf,
  subEntitiesOf,
  typeLabelOf,
} from '../navigation/guifadModel'
import GuifadEmbeddedSubEntity from '../navigation/GuifadEmbeddedSubEntity'
import { RecordUiProvider } from '../../../binding/recordLinks'
import {
  BackIcon,
  DetailsIcon,
  SearchListIcon,
  StackIcon,
  StructureIcon,
} from '../navigation/GuifadIcons'

/*
 * The GuiFAD engine (see the skill reference guifad-spec.md, anatomy 2025):
 *  - breadcrumbs (type above, record label below; click = ascend, the former navigation state comes back)
 *  - side panel with the tabs "Structure" (structure tree + mini details / sub-items list) and "Stack"
 *  - main panel with 🔎 search list / ▥ details
 * The structure tree only changes the side panel; diving (double click / Enter) changes the level.
 */

type Mode = 'list' | 'details'

/** the navigation state of a level, kept when diving and restored when ascending */
interface LevelState {
  currentRecord: any | null
  currentMode: Mode
  sideSelection: string
  parentFilterActive: boolean
}

const BLOCKED_REASON = 'Save or discard the changes first.'
/** neighbors loaded for the stack while the search list is not shown */
const STACK_SIZE = 100

const Guifad1: React.FC<{
  rootNode: ObjectGraphNode
  dataSourceManager: IDataSourceManagerWidget
  layoutDescription: LayoutDescriptionRoot
  enterRecord?: (r: any, entitySchema: EntitySchema) => void
  canEnterRecord?: (entityName: string) => boolean
  onRecordSaved?: (record: any, entitySchema: EntitySchema) => void
  reloadTrigger?: unknown
  uow: any
  persistUow: ((uow: any) => void) | undefined
  formStyleType?: number
  labelPosition?: 'top' | 'left'
  /** @deprecated ignored (the look follows the theme) */
  classNameContent?: string
  /** @deprecated ignored (the look follows the theme) */
  classNameAside?: string
  /** @deprecated ignored (the look follows the theme) */
  classNameAsideBorder?: string
  pageSizes?: number[]
}> = ({
  rootNode,
  dataSourceManager,
  layoutDescription,
  enterRecord,
  canEnterRecord,
  onRecordSaved,
  reloadTrigger,
  uow,
  persistUow,
  formStyleType,
  labelPosition = 'top',
  pageSizes = [10, 20, 50],
}) => {
  /** `enterRecord` applies to the records of this entity */
  const enters = (name: string): boolean => !!enterRecord && (canEnterRecord?.(name) ?? true)
  const [nodes, setNodes] = useState<ObjectGraphNode[]>([rootNode])
  const [currentRecord, setCurrentRecord] = useState<any | null>(null)
  const [currentMode, setCurrentMode] = useState<Mode>('list')
  const [isCreation, setIsCreation] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [history, setHistory] = useState<LevelState[]>([])
  const [sideTab, setSideTab] = useState<string>('structure')
  const [sideSelection, setSideSelection] = useState<string>(ANCHOR_NODE_ID)
  const [parentFilterActive, setParentFilterActive] = useState(true)
  const [listRecords, setListRecords] = useState<any[]>([])
  // only the response of the latest request may set the current record
  const requestId = useRef(0)

  // ------------------------------------------------------------------ unit of work (read compatible)
  useEffect(() => {
    const unit: any = uow ?? {}
    unit.nodes?.forEach((n: ObjectGraphNode) => {
      n.dataSource =
        dataSourceManager.tryGetDataSource(n.dataSource.entitySchema!.name) || n.dataSource
    })
    setNodes(unit.nodes || [rootNode])
    setCurrentRecord(unit.currentRecord || rootNode.record || null)
    setCurrentMode(unit.currentMode ? unit.currentMode : rootNode.record ? 'details' : 'list')
    setDirty(unit.dirty ? unit.dirty : false)
    setHistory(Array.isArray(unit.guifadHistory) ? unit.guifadHistory : [])
    setSideSelection(unit.guifadSideSelection ?? ANCHOR_NODE_ID)
    setParentFilterActive(unit.guifadParentFilter ?? true)
    setSideTab(unit.guifadSideTab ?? 'structure')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootNode])

  useEffect(() => {
    if (!persistUow) return
    const unit: any = uow ?? {}
    unit.nodes = nodes
    unit.currentRecord = currentRecord
    unit.currentMode = currentMode
    unit.dirty = dirty
    unit.guifadHistory = history
    unit.guifadSideSelection = sideSelection
    unit.guifadParentFilter = parentFilterActive
    unit.guifadSideTab = sideTab
    persistUow(unit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    nodes,
    currentRecord,
    currentMode,
    dirty,
    history,
    sideSelection,
    parentFilterActive,
    sideTab,
  ])

  const node: ObjectGraphNode = nodes[nodes.length - 1]
  const schemaRoot: SchemaRoot = dataSourceManager.getSchemaRoot()
  const layouts: EntityLayout[] = layoutDescription?.entityLayouts ?? []
  const entitySchema: EntitySchema | undefined = node?.dataSource?.entitySchema
  const layoutOf = (name?: string): EntityLayout | undefined =>
    layouts.find((l) => l.entityName?.toLocaleLowerCase() == name?.toLocaleLowerCase())

  // the stack: the neighbors of the current entity. Loaded here (the search list may not be shown, e.g.
  // after diving), replaced by the result set of the search list whenever that one loads.
  const neighborFilter = useMemo(() => {
    const parent: ObjectGraphNode | null | undefined = node?.parent
    if (
      !parentFilterActive ||
      !parent?.record ||
      !parent.dataSource?.entitySchema ||
      !node.dataSource?.entitySchema
    ) {
      return null
    }
    return getParentFilter(
      dataSourceManager.getSchemaRoot(),
      parent.dataSource.entitySchema,
      node.dataSource.entitySchema,
      parent.record,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node, parentFilterActive])
  useEffect(() => {
    if (!node?.dataSource) return
    let cancelled = false
    node.dataSource
      .getRecords(neighborFilter ?? undefined, { pageNumber: 1, pageSize: STACK_SIZE }, undefined)
      .then((r) => !cancelled && setListRecords(r?.page ?? []))
      .catch(() => !cancelled && setListRecords([]))
    return () => {
      cancelled = true
    }
  }, [node, neighborFilter])

  const subEntities: GuifadSubEntity[] = useMemo(
    () => (entitySchema ? subEntitiesOf(schemaRoot, entitySchema, layouts) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entitySchema, schemaRoot, layoutDescription],
  )
  const embedded: GuifadSubEntity[] = useMemo(
    () => (entitySchema ? embeddedSubEntitiesOf(schemaRoot, entitySchema, layouts) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entitySchema, schemaRoot, layoutDescription],
  )
  // unsaved embedded sub entities block the navigation like the main form
  const [embeddedDirty, setEmbeddedDirty] = useState<{ [id: string]: boolean }>({})

  if (!rootNode.dataSource) return <ErrorPage messages={['No DataSource']}></ErrorPage>
  if (!rootNode.dataSource.entitySchema) {
    return <ErrorPage messages={['No EntitySchema']}></ErrorPage>
  }
  if (!entitySchema) return <ErrorPage messages={['No EntitySchema']}></ErrorPage>

  const anyDirty: boolean = dirty || Object.values(embeddedDirty).some((d) => d)
  const blockedReason: string | null = anyDirty ? BLOCKED_REASON : null
  const typeLabel: string = typeLabelOf(entitySchema.name, layouts, false, entitySchema)
  const keyOf = (schema: EntitySchema, record: any): string =>
    JSON.stringify(EntitySchemaService.getPrimaryKey(schema, record) ?? null)

  // ------------------------------------------------------------------ helpers
  const childDataSourceOf = (sub: GuifadSubEntity): IDataSource | null =>
    dataSourceManager.tryGetDataSource(sub.entityName)

  const childFilterOf = (sub: GuifadSubEntity, child: IDataSource) =>
    currentRecord && child.entitySchema
      ? getParentFilter(schemaRoot, entitySchema, child.entitySchema, currentRecord)
      : null

  /** leaves unsaved details only after a confirmation */
  async function confirmLeave(): Promise<boolean> {
    if (!anyDirty) return true
    const ok: boolean = await confirmDialog({
      title: 'Discard changes?',
      message: 'The changes of this record are not saved.',
      confirmLabel: 'Discard',
      danger: true,
    })
    if (!ok) return false
    setDirty(false)
    setEmbeddedDirty({})
    if (isCreation) {
      setIsCreation(false)
      setCurrentRecord(null)
    }
    return true
  }

  // ------------------------------------------------------------------ main panel
  async function showList() {
    if (currentMode == 'list') return
    if (!(await confirmLeave())) return
    setCurrentMode('list')
  }
  function showDetails(record: any = currentRecord) {
    if (!record) return
    if (enters(entitySchema!.name)) return enterRecord!(record, entitySchema!)
    setCurrentRecord(record)
    setCurrentMode('details')
  }

  function onSelectedRecordsChange(selected: any[]) {
    // the search list only changes the current entity, never the parents (local scope)
    requestId.current++
    setCurrentRecord(selected.length == 1 ? selected[0] : null)
    setSideSelection(ANCHOR_NODE_ID)
  }

  function createRecord(type?: IDataSource): void {
    const record: any = (type ?? node.dataSource).entityFactoryMethod()
    if (node.parent) {
      setParentId(
        record,
        schemaRoot,
        node.parent.dataSource.entitySchema!,
        node.dataSource.entitySchema!,
        node.parent.record,
      )
    }
    setCurrentRecord(record)
    setCurrentMode('details')
    setIsCreation(true)
    setDirty(true)
    setSideSelection(ANCHOR_NODE_ID)
  }

  // ------------------------------------------------------------------ diving / ascending
  async function dive(sub: GuifadSubEntity, record?: any) {
    if (blockedReason || !currentRecord) return
    const child: IDataSource | null = childDataSourceOf(sub)
    if (!child?.entitySchema) {
      showToast({ level: 'danger', message: `No data source for ${sub.entityName}` })
      return
    }
    const filter = childFilterOf(sub, child)
    const snapshot: LevelState = { currentRecord, currentMode, sideSelection, parentFilterActive }
    setHistory((h) => [...h.slice(0, nodes.length - 1), snapshot])
    setNodes((n) => [
      ...n,
      {
        dataSource: child,
        parent: { ...node, record: currentRecord },
        record: null,
        relationKind: sub.kind,
      },
    ])
    setSideSelection(ANCHOR_NODE_ID)
    setParentFilterActive(true)
    setSideTab('structure')
    setListRecords([])
    const id: number = ++requestId.current
    if (record) {
      setCurrentRecord(record)
      setCurrentMode('details')
      return
    }
    // dive and show the first child (no child: the empty search list)
    setCurrentRecord(null)
    setCurrentMode('list')
    try {
      const first: any = (
        await child.getRecords(filter ?? undefined, { pageNumber: 1, pageSize: 1 }, undefined)
      )?.page?.[0]
      if (id != requestId.current) return
      if (first) {
        setCurrentRecord(first)
        setCurrentMode('details')
      }
    } catch (e: any) {
      if (id != requestId.current) return
      showToast({ level: 'danger', title: 'Loading failed', message: String(e?.message ?? e) })
    }
  }

  function ascend(index: number) {
    if (blockedReason || index >= nodes.length - 1) return
    requestId.current++
    const state: LevelState | undefined = history[index]
    setNodes((n) => n.slice(0, index + 1))
    setHistory((h) => h.slice(0, index))
    setCurrentRecord(state?.currentRecord ?? nodes[index + 1]?.parent?.record ?? null)
    setCurrentMode(state?.currentMode ?? 'details')
    setSideSelection(state?.sideSelection ?? ANCHOR_NODE_ID)
    setParentFilterActive(state?.parentFilterActive ?? true)
    setIsCreation(false)
    setListRecords([])
  }

  // ------------------------------------------------------------------ stack
  const stackEntries: GuifadStackEntry[] = listRecords.map((r) => ({
    key: keyOf(entitySchema, r),
    label: recordLabelOf(schemaRoot, entitySchema.name, r),
    record: r,
  }))
  const currentKey: string | null =
    currentRecord && !isCreation ? keyOf(entitySchema, currentRecord) : null

  /** a stack entry may belong to another parent (parent filter off): the parents follow */
  async function selectFromStack(entry: GuifadStackEntry) {
    if (blockedReason) return
    const id: number = ++requestId.current
    setCurrentRecord(entry.record)
    setSideSelection(ANCHOR_NODE_ID)
    let child: any = entry.record
    let changed: ObjectGraphNode[] = nodes
    const parents: { [level: number]: any } = {}
    for (let i = nodes.length - 1; i > 0; i--) {
      const parentNode: ObjectGraphNode | null = changed[i].parent
      if (!parentNode?.dataSource?.entitySchema) break
      const parentKey: any = getParentKey(
        schemaRoot,
        parentNode.dataSource.entitySchema,
        changed[i].dataSource.entitySchema!,
        child,
      )
      if (parentKey === undefined) break
      const known: any = EntitySchemaService.getPrimaryKey(
        parentNode.dataSource.entitySchema,
        parentNode.record,
      )
      if (JSON.stringify(known) == JSON.stringify(parentKey)) break
      try {
        const parent: any = await parentNode.dataSource.getRecord(parentKey)
        if (id != requestId.current || !parent) return
        changed = changed.map((n, k) =>
          k == i ? { ...n, parent: { ...parentNode, record: parent } } : n,
        )
        parents[i - 1] = parent
        child = parent
      } catch {
        break
      }
    }
    if (changed !== nodes) {
      setNodes(changed)
      setHistory((h) =>
        h.map((s, level) => (parents[level] ? { ...s, currentRecord: parents[level] } : s)),
      )
    }
  }

  // ------------------------------------------------------------------ breadcrumbs
  const levels: GuifadLevel[] = nodes.map((n, i) => {
    const name: string = n.dataSource.entitySchema!.name
    const record: any = i < nodes.length - 1 ? nodes[i + 1].parent?.record : currentRecord
    return {
      typeLabel: typeLabelOf(name, layouts, false, n.dataSource.entitySchema),
      recordLabel:
        i == nodes.length - 1 && isCreation
          ? '(new)'
          : record
            ? recordLabelOf(schemaRoot, name, record)
            : '',
    }
  })

  // ------------------------------------------------------------------ side panel
  const selectedSub: GuifadSubEntity | undefined = subEntities.find((s) => s.id == sideSelection)
  const anchorLabel: string | null = currentRecord
    ? isCreation
      ? ''
      : recordLabelOf(schemaRoot, entitySchema.name, currentRecord)
    : null
  const sideContent = (): React.ReactNode => {
    if (!currentRecord) return null
    if (!selectedSub || isCreation) {
      return (
        <GuifadMiniDetails
          key={'mini-' + currentKey}
          dataSource={node.dataSource}
          dataSourceManager={dataSourceManager}
          schemaRoot={schemaRoot}
          record={currentRecord}
          layout={layoutOf(entitySchema.name)}
        />
      )
    }
    const child: IDataSource | null = childDataSourceOf(selectedSub)
    if (!child?.entitySchema) {
      return (
        <p className='m-0 px-3 py-2 text-sm text-fg-muted'>
          No data source for {selectedSub.entityName}.
        </p>
      )
    }
    return (
      <SubEntityPanel
        key={selectedSub.id + currentKey}
        sub={selectedSub}
        dataSource={child}
        dataSourceManager={dataSourceManager}
        schemaRoot={schemaRoot}
        filter={childFilterOf(selectedSub, child)}
        layout={layoutOf(selectedSub.entityName)}
        onDive={(r) =>
          // referrers of a lookup entity: a link (new use case of the host) instead of diving
          selectedSub.kind == 'referrer' && enters(selectedSub.entityName)
            ? enterRecord!(r, child.entitySchema!)
            : dive(selectedSub, r)
        }
      />
    )
  }

  const structurePanel = (
    <div className='flex h-full min-h-0 flex-col'>
      <GuifadStructureTree
        typeLabel={typeLabel}
        anchorLabel={anchorLabel}
        subEntities={isCreation ? [] : subEntities}
        selectedId={selectedSub ? selectedSub.id : ANCHOR_NODE_ID}
        onSelect={setSideSelection}
        onDive={(s) => dive(s)}
        diveDisabledReason={blockedReason}
      />
      <div className='min-h-0 flex-1 overflow-auto border-t border-border'>{sideContent()}</div>
    </div>
  )

  const stackPanel = (
    <div className='h-full overflow-auto'>
      <GuifadStack
        entries={stackEntries}
        currentKey={currentKey}
        onSelect={selectFromStack}
        disabledReason={blockedReason}
        typeLabel={typeLabelOf(entitySchema.name, layouts, true, entitySchema)}
      />
    </div>
  )

  // ------------------------------------------------------------------ record links (lookups) and embedded
  const openRecord = enterRecord
    ? async (name: string, key: unknown) => {
        const ds: IDataSource | null = dataSourceManager.tryGetDataSource(name)
        if (!ds?.entitySchema) return
        try {
          const record: any = await ds.getRecord(key as any)
          if (record) enterRecord(record, ds.entitySchema)
        } catch (e: any) {
          showToast({ level: 'danger', title: 'Opening failed', message: String(e?.message ?? e) })
        }
      }
    : undefined
  const embeddedSections =
    currentMode == 'details' && currentRecord && !isCreation
      ? embedded.map((sub) => {
          const child: IDataSource | null = childDataSourceOf(sub)
          if (!child?.entitySchema) return null
          return (
            <GuifadEmbeddedSubEntity
              key={sub.id + currentKey}
              sub={sub}
              dataSource={child}
              dataSourceManager={dataSourceManager}
              schemaRoot={schemaRoot}
              parentSchema={entitySchema}
              parentRecord={currentRecord}
              layout={layoutOf(sub.entityName)}
              labelPosition={labelPosition}
              onDirtyChange={(d) =>
                setEmbeddedDirty((x) => (x[sub.id] == d ? x : { ...x, [sub.id]: d }))
              }
            />
          )
        })
      : null

  // ------------------------------------------------------------------ render
  return (
    <RecordUiProvider
      openRecord={openRecord}
      canOpenRecord={(name) => enters(name) && !!dataSourceManager.tryGetDataSource(name)}
      lookupDialogThreshold={layoutOf(entitySchema.name)?.lookupDialogThreshold}
    >
      <div className='UShell_Guifad flex h-full w-full flex-col overflow-hidden bg-surface text-sm text-fg'>
        <header className='border-b border-border px-2 py-1'>
          <GuifadBreadcrumbs
            levels={levels}
            onAscend={ascend}
            disabled={!!blockedReason}
            disabledReason={blockedReason ?? undefined}
          />
        </header>
        <SplitPane
          aria-label='Side panel'
          className='min-h-0 flex-1'
          defaultSize={300}
          minSize={200}
          maxSize={560}
          collapsible
          collapsedLabel='Side panel'
          storageKey='guifad.sidePanel'
          primaryClassName='bg-surface-sunken'
        >
          <aside
            aria-label='Side panel'
            className='UShell_Guifad_SidePanel flex h-full min-h-0 flex-col'
          >
            <Tabs
              aria-label='Side panel'
              size='small'
              fill
              className='flex h-full min-h-0 flex-col'
              panelClassName='min-h-0 flex-1'
              value={sideTab}
              onChange={setSideTab}
              items={[
                {
                  id: 'structure',
                  label: 'Structure',
                  icon: <StructureIcon />,
                  content: structurePanel,
                },
                { id: 'stack', label: 'Stack', icon: <StackIcon />, content: stackPanel },
              ]}
            />
          </aside>
          <section
            aria-label='Main panel'
            className='UShell_Guifad_MainPanel flex h-full min-h-0 min-w-0 flex-col'
            onKeyDown={(e) => {
              // pseudo-modal details: Escape goes back to the search list (not from inside a popup)
              if (e.key != 'Escape' || e.defaultPrevented || currentMode != 'details') return
              const target = e.target as HTMLElement
              if (
                target.closest(
                  '[role="dialog"], [role="listbox"], [role="menu"], [aria-expanded="true"]',
                )
              )
                return
              e.preventDefault()
              showList()
            }}
          >
            <div
              className='flex items-center gap-1 border-b border-border px-2 py-1'
              role='toolbar'
              aria-label='View'
            >
              <IconButton
                size='small'
                variant='subtle'
                icon={<SearchListIcon />}
                label='Search list'
                pressed={currentMode == 'list'}
                onClick={showList}
              />
              <IconButton
                size='small'
                variant='subtle'
                icon={<DetailsIcon />}
                label='Details'
                pressed={currentMode == 'details'}
                disabled={!currentRecord}
                onClick={() => showDetails()}
              />
              <span className='ml-2 truncate text-fg-muted'>
                {currentMode == 'list'
                  ? typeLabelOf(entitySchema.name, layouts, true, entitySchema)
                  : typeLabel}
              </span>
            </div>
            <div className='min-h-0 flex-1 overflow-auto'>
              {currentMode == 'list' && (
                <EntityTable
                  dataSourceManagerForNavigations={dataSourceManager}
                  dataSource={node.dataSource}
                  onRecordEnter={(r: any) => showDetails(r)}
                  onSelectedRecordsChange={onSelectedRecordsChange}
                  selectedRecord={currentRecord}
                  onCreateRecord={createRecord}
                  maxRecords={node.relationKind == 'one' && parentFilterActive ? 1 : undefined}
                  parentSchema={node.parent?.dataSource?.entitySchema}
                  entitySchema={entitySchema}
                  parent={node.parent?.record}
                  parentFilterActive={parentFilterActive}
                  onParentFilterChange={setParentFilterActive}
                  onRecordsLoaded={setListRecords}
                  layoutDescription={layoutDescription}
                  formStyleType={formStyleType}
                  formLabelPosition={labelPosition}
                  className='px-2 pb-1'
                  pageSizes={pageSizes}
                  reloadTriggerObject={reloadTrigger}
                ></EntityTable>
              )}
              {currentMode == 'details' && (
                <EntityForm
                  dataSourceManager={dataSourceManager}
                  dataSource={node.dataSource}
                  entity={currentRecord}
                  dirty={dirty}
                  setDirty={(d) => {
                    if (!d && isCreation) {
                      setCurrentRecord(null)
                      setCurrentMode('list')
                      setIsCreation(false)
                    }
                    setDirty(d)
                  }}
                  onSaved={(saved: any) => {
                    setCurrentRecord(saved)
                    setDirty(false)
                    setIsCreation(false)
                    onRecordSaved?.(saved, entitySchema)
                  }}
                  entityLayout={layoutOf(entitySchema.name)}
                  uow={uow}
                  persistUow={persistUow}
                  isCreation={isCreation}
                  labelPosition={labelPosition}
                  toolbarItems={
                    <Button size='small' variant='subtle' icon={<BackIcon />} onClick={showList}>
                      Back to Search List
                    </Button>
                  }
                >
                  {embeddedSections}
                </EntityForm>
              )}
            </div>
          </section>
        </SplitPane>
      </div>
    </RecordUiProvider>
  )
}

/** the side panel content of a sub entity node: 1:N = sub-items list, 1:1 = mini details of the child */
const SubEntityPanel: React.FC<{
  sub: GuifadSubEntity
  dataSource: IDataSource
  dataSourceManager: IDataSourceManagerWidget
  schemaRoot: SchemaRoot
  filter: any
  layout?: EntityLayout
  onDive: (record: any) => void
}> = ({ sub, dataSource, dataSourceManager, schemaRoot, filter, layout, onDive }) => {
  const [child, setChild] = useState<any | undefined>(undefined)
  useEffect(() => {
    if (sub.kind != 'one') return
    let cancelled = false
    setChild(undefined)
    dataSource
      .getRecords(filter ?? undefined, { pageNumber: 1, pageSize: 1 }, undefined)
      .then((r) => !cancelled && setChild(r?.page?.[0] ?? null))
      .catch(() => !cancelled && setChild(null))
    return () => {
      cancelled = true
    }
  }, [sub, dataSource, filter])
  if (sub.kind != 'one') {
    return (
      <GuifadSubItemsList
        aria-label={sub.label}
        dataSource={dataSource}
        dataSourceManager={dataSourceManager}
        schemaRoot={schemaRoot}
        filter={filter}
        layout={layout}
        onDive={onDive}
      />
    )
  }
  if (child === undefined) return <p className='m-0 px-3 py-2 text-sm text-fg-muted'>Loading ...</p>
  return (
    <GuifadMiniDetails
      dataSource={dataSource}
      dataSourceManager={dataSourceManager}
      schemaRoot={schemaRoot}
      record={child}
      layout={layout}
      emptyText='No entry exists here yet.'
    />
  )
}

export default Guifad1
