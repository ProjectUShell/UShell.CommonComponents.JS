import React, { useMemo, useState } from 'react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSourceManagerWidget } from 'ushell-modulebase'
import FilterBuilder from '../../../binding/FilterBuilder'
import {
  countConditions,
  expressionToFilterGroup,
  filterFieldsOf,
} from '../../../binding/filterModel'
import { lookupOptionsLoader } from '../../../binding/lookupOptions'
import Button from '../../../controls/Button'
import Tabs from '../../../controls/Tabs'
import Tooltip from '../../../controls/Tooltip'
import { ReportDefinition } from '../ReportDefinition'
import { cleanReportFilter } from '../ReportUtils'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../../../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { useReportFields } from '../useReportFields'
import ReportChartEditor from '../_Molecules/ReportChartEditor'

export interface ReportEditorProps {
  entitySchema: EntitySchema
  report: ReportDefinition
  setReport: (rd: ReportDefinition) => void
  saveReport: (rd: ReportDefinition) => void
  /** without it there is no "Delete" */
  deleteReport?: (rd: ReportDefinition) => void
  canSave: (rd: ReportDefinition) => { success: boolean; reason: string }
  /** relations and known values for labels and filter */
  schemaRoot?: SchemaRoot | null
  /** labels and static dropdown entries */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** finds referenced records in the filter */
  dataSourceManager?: IDataSourceManagerWidget | null
  /** offers periods (year, month, ...) of date fields */
  supportsDateParts?: boolean
  /** default 'Save' / 'Delete' */
  saveLabel?: string
  deleteLabel?: string
}

/** edits a report: chart (groups, values, sorting) and filter */
const ReportEditor: React.FC<ReportEditorProps> = ({
  entitySchema,
  report,
  setReport,
  saveReport,
  deleteReport,
  canSave,
  schemaRoot,
  layout,
  dataSourceManager,
  supportsDateParts,
  saveLabel = 'Save',
  deleteLabel = 'Delete',
}) => {
  const [tab, setTab] = useState<string>('chart')
  const { columns } = useReportFields(entitySchema, schemaRoot, layout)
  const fields = useMemo(() => filterFieldsOf(columns), [columns])
  const check: { success: boolean; reason: string } = report.name?.trim()
    ? canSave(report)
    : { success: false, reason: 'The report needs a name' }
  const filter = cleanReportFilter(report.filter)
  const conditions: number = filter ? countConditions(expressionToFilterGroup(filter, fields)) : 0
  const save = (
    <Button
      size='small'
      variant='primary'
      disabled={!check.success}
      onClick={() => saveReport(report)}
    >
      {saveLabel}
    </Button>
  )

  return (
    <div className='UShell_ReportEditor flex h-full w-full min-w-0 flex-col'>
      <Tabs
        fill
        className='min-h-0 flex-1'
        size='small'
        aria-label='Report'
        value={tab}
        onChange={setTab}
        panelClassName='overflow-auto p-3'
        actions={
          <div className='flex items-center gap-1'>
            {check.success ? (
              save
            ) : (
              // a disabled button gets no events: the wrapper carries the tooltip
              <Tooltip content={check.reason}>
                <span tabIndex={0}>{save}</span>
              </Tooltip>
            )}
            {deleteReport && (
              <Button size='small' variant='subtle' onClick={() => deleteReport(report)}>
                {deleteLabel}
              </Button>
            )}
          </div>
        }
        items={[
          {
            id: 'chart',
            label: 'Chart',
            content: () => (
              <ReportChartEditor
                entitySchema={entitySchema}
                schemaRoot={schemaRoot}
                layout={layout}
                supportsDateParts={supportsDateParts}
                reportChartDefinition={report}
                onUpdateDefinition={(d) => setReport({ ...report, ...d })}
              />
            ),
          },
          {
            id: 'query',
            label: 'Filter',
            badge: conditions || undefined,
            content: () => (
              <FilterBuilder
                aria-label='Filter of the report'
                fields={fields}
                value={report.filter ?? null}
                onChange={(e) => setReport({ ...report, filter: e ?? undefined })}
                loadLookupOptions={(field, search) =>
                  field.lookupEntityName
                    ? lookupOptionsLoader(dataSourceManager, field.lookupEntityName)(search)
                    : Promise.resolve([])
                }
              />
            ),
          },
        ]}
      />
    </div>
  )
}

export default ReportEditor
