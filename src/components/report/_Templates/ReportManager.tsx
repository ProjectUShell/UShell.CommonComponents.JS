import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { EntitySchema } from 'fusefx-modeldescription'
import Button from '../../../controls/Button'
import IconButton from '../../../controls/IconButton'
import { Skeleton } from '../../../controls/LayoutBits'
import SplitPane from '../../../controls/SplitPane'
import { confirmDialog } from '../../../controls/confirmDialog'
import { showToast } from '../../../controls/Toast'
import { IReportRepository } from '../IReportRepository'
import { IReportService } from '../IReportService'
import { ReportDefinition } from '../ReportDefinition'
import { EnsureQueryClient, ReportError } from '../EnsureQueryClient'
import ReportManagerBreadcrumb from '../_Molecules/ReportManagerBreadcrumb'
import ReportEditor from '../_Organisms/ReportEditor'
import ReportExplorer from '../_Organisms/ReportExplorer'
import ReportResultViewer from '../_Organisms/ReportResultViewer'

/** Reports of a repository: list, editor and result. */
export const ReportManager1: React.FC<{
  reportRepository: IReportRepository
  reportSerivce: IReportService
  /** @deprecated without effect, the colors follow the theme */
  dark?: boolean
  initialReport?: ReportDefinition
}> = ({ reportRepository, reportSerivce, dark, initialReport }) => {
  return (
    <EnsureQueryClient>
      <ReportManager1Inner
        reportRepository={reportRepository}
        reportSerivce={reportSerivce}
        dark={dark}
        initialReport={initialReport}
      ></ReportManager1Inner>
    </EnsureQueryClient>
  )
}

export const ReportManager1Inner: React.FC<{
  reportRepository: IReportRepository
  reportSerivce: IReportService
  /** @deprecated without effect, the colors follow the theme */
  dark?: boolean
  initialReport?: ReportDefinition
}> = ({ reportRepository, reportSerivce, dark, initialReport }) => {
  const [r, setR] = useState(0)
  const { isLoading, error, data } = useQuery({
    queryKey: ['reportRepository', reportRepository, r],
    queryFn: async () => reportRepository.getReports(),
    // the open report stays open while the list is loaded again after a save
    placeholderData: (previous: ReportDefinition[] | undefined) => previous,
  })

  if (error) {
    return <ReportError error={error} what='The reports could not be loaded'></ReportError>
  }

  if (isLoading) {
    return <Skeleton lines={4} />
  }

  if (!data) {
    return <div>No data</div>
  }

  return (
    <ReportManager
      reportCollection={data}
      reportSerivce={reportSerivce}
      addOrUpdateReport={async (r: ReportDefinition) => {
        // refresh the list after the repository finished (errors are shown by ReportManager)
        try {
          await reportRepository.addOrUpdateReport(r)
        } finally {
          setR((x) => x + 1)
        }
      }}
      deleteReport={async (r) => {
        try {
          await reportRepository.deleteReport(r)
        } finally {
          setR((x) => x + 1)
        }
      }}
      canSaveReport={(r) => reportRepository.canSaveReport(r)}
      dark={dark}
      initialReport={initialReport}
    ></ReportManager>
  )
}

function getErrorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

const RefreshIcon = () => (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.4'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    <path d='M13 8a5 5 0 1 1-1.5-3.5L13 6M13 2.8V6H9.8' />
  </svg>
)

const same = (a: ReportDefinition | null, b: ReportDefinition | null): boolean =>
  JSON.stringify(a) == JSON.stringify(b)

export interface ReportManagerProps {
  reportCollection: ReportDefinition[]
  /** may return a promise: errors are caught (the report stays open) */
  addOrUpdateReport: (r: ReportDefinition) => void | Promise<unknown>
  /** may return a promise: the report is closed after it was deleted successfully */
  deleteReport: (r: ReportDefinition) => void | Promise<unknown>
  canSaveReport: (r: ReportDefinition) => { success: boolean; reason: string }
  reportSerivce: IReportService
  /** @deprecated without effect, the colors follow the theme */
  dark?: boolean
  /** opens this report; if it does not exist, a new one with this name */
  reportName?: string
  initialReport?: ReportDefinition
}

/**
 * Lists stored reports, shows their result and lets the user build and change them. A stored report
 * opens with its result only, "Edit" shows the editor beside it.
 */
export const ReportManager: React.FC<ReportManagerProps> = ({
  reportCollection,
  addOrUpdateReport,
  deleteReport,
  canSaveReport,
  reportSerivce,
  reportName,
  initialReport,
}) => {
  const [currentReport, setCurrentReport] = useState<ReportDefinition | null>(null)
  // the state that is stored; null: a new report
  const [storedReport, setStoredReport] = useState<ReportDefinition | null>(null)
  // to recognize changes of a new report
  const [openedReport, setOpenedReport] = useState<ReportDefinition | null>(null)
  const [editing, setEditing] = useState<boolean>(false)
  const [reloadKey, setReloadKey] = useState<number>(0)
  const [entitySchema, setEntitySchema] = useState<EntitySchema | null>(null)
  const [entitySchemaError, setEntitySchemaError] = useState<unknown>(null)

  function open(report: ReportDefinition | null, options: { isNew?: boolean } = {}) {
    setCurrentReport(report)
    setOpenedReport(report)
    setStoredReport(options.isNew ? null : report)
    setEditing(!!options.isNew)
  }

  useEffect(() => {
    if (!initialReport) return
    open(initialReport, { isNew: !reportCollection.some((r) => r.name == initialReport.name) })
  }, [initialReport])

  useEffect(() => {
    let cancelled = false
    setEntitySchemaError(null)
    Promise.resolve()
      .then(() => reportSerivce.getEntitySchema())
      .then((es: EntitySchema) => {
        if (!cancelled) setEntitySchema(es)
      })
      .catch((e) => {
        if (!cancelled) setEntitySchemaError(e ?? new Error('unknown error'))
      })
    return () => {
      cancelled = true
    }
  }, [reportSerivce])

  useEffect(() => {
    if (!reportName) return
    const existing = reportCollection.find((r) => r.name == reportName)
    open(existing ?? { ...new ReportDefinition(), name: reportName, type: 'Table' }, {
      isNew: !existing,
    })
  }, [reportName])

  if (entitySchemaError) {
    return (
      <ReportError
        error={entitySchemaError}
        what='The schema of the reports could not be loaded'
      ></ReportError>
    )
  }
  if (!entitySchema) return <Skeleton lines={4} />

  const changed: boolean = !same(currentReport, openedReport)
  const renamed: boolean = !!storedReport && currentReport?.name != storedReport.name

  function createNewReport() {
    const names: string[] = reportCollection.map((r) => r.name)
    let name = 'New Report'
    for (let i = 2; names.includes(name); i++) name = `New Report ${i}`
    open({ ...new ReportDefinition(), name, horizontal: true }, { isNew: true })
  }

  async function close() {
    if (
      changed &&
      !(await confirmDialog({
        title: 'Discard the changes?',
        message: `The changes of "${currentReport?.name}" are not saved.`,
        confirmLabel: 'Discard',
        danger: true,
      }))
    )
      return
    open(null)
  }

  async function save(r: ReportDefinition) {
    const overwrites: boolean =
      r.name != storedReport?.name && reportCollection.some((x) => x.name == r.name)
    if (
      overwrites &&
      !(await confirmDialog({
        title: 'Replace the report?',
        message: `There is already a report "${r.name}".`,
        confirmLabel: 'Replace',
        danger: true,
      }))
    )
      return
    try {
      await addOrUpdateReport(r)
      setStoredReport(r)
      setOpenedReport(r)
      showToast({ level: 'success', message: `Report "${r.name}" saved` })
    } catch (e) {
      showToast({
        level: 'danger',
        message: `Report could not be saved: ${getErrorMessage(e)}`,
      })
    }
  }

  async function remove() {
    if (!storedReport) {
      await close()
      return
    }
    const confirmed: boolean = await confirmDialog({
      title: 'Delete the report?',
      message: `"${storedReport.name}" will be deleted.`,
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!confirmed) return
    try {
      await deleteReport(storedReport)
      open(null)
    } catch (e) {
      // the report stays open when it could not be deleted
      showToast({
        level: 'danger',
        message: `Report could not be deleted: ${getErrorMessage(e)}`,
      })
    }
  }

  const result = currentReport && (
    <ReportResultViewer
      report={currentReport}
      reportService={reportSerivce}
      entitySchema={entitySchema}
      reloadKey={reloadKey}
      actions={
        <IconButton
          size='small'
          variant='subtle'
          icon={<RefreshIcon />}
          label='Load again'
          onClick={() => setReloadKey((k) => k + 1)}
        />
      }
    />
  )

  return (
    <div className='UShell_ReportManager flex h-full w-full min-w-0 flex-col gap-2 p-2'>
      <div className='UShell_ReportManager_TopBar flex items-center justify-between gap-2'>
        <ReportManagerBreadcrumb
          reportCollection={reportCollection}
          report={currentReport}
          setReport={(r) => (r ? open(r) : void close())}
        />
        {currentReport && (
          <div className='flex items-center gap-2'>
            {changed && <span className='text-xs text-fg-muted'>Not saved</span>}
            <Button size='small' aria-pressed={editing} onClick={() => setEditing((e) => !e)}>
              {editing ? 'Hide editor' : 'Edit'}
            </Button>
          </div>
        )}
      </div>
      <div className='min-h-0 flex-1 overflow-hidden'>
        {!currentReport ? (
          <ReportExplorer
            reportCollection={reportCollection}
            favoritesKey={entitySchema.name}
            enterReport={(r) => open(r)}
            createNewReport={createNewReport}
          />
        ) : editing ? (
          <SplitPane
            aria-label='Width of the editor'
            defaultSize='40%'
            minSize={280}
            maxSize='70%'
            storageKey='UShell_ReportManager_Split'
          >
            <ReportEditor
              entitySchema={entitySchema}
              schemaRoot={reportSerivce.schemaRoot}
              dataSourceManager={reportSerivce.dataSourceManager}
              supportsDateParts={reportSerivce.supportsDateParts}
              report={currentReport}
              setReport={(r) => setCurrentReport({ ...r })}
              saveReport={(r) => void save(r)}
              saveLabel={renamed ? 'Save as new report' : 'Save'}
              deleteReport={() => void remove()}
              deleteLabel={storedReport ? 'Delete' : 'Discard'}
              canSave={canSaveReport}
            />
            {result}
          </SplitPane>
        ) : (
          result
        )}
      </div>
    </div>
  )
}

export default ReportManager
