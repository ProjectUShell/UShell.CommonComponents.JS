import React, { useEffect, useMemo, useState } from 'react'
import { IDataSource, IDataSourceManagerWidget } from 'ushell-modulebase'
import LookupSelect, { SingleLookupSelectProps } from './LookupSelect'
import IconButton from '../controls/IconButton'
import Button from '../controls/Button'
import Dialog from '../controls/Dialog'
import DataSourceTable from './DataSourceTable'
import { EntitySchemaService } from '../data/EntitySchemaService'
import { DEFAULT_LOOKUP_DIALOG_THRESHOLD, useRecordUi } from './recordLinks'
import { cx } from '../controls/controlStyles'

const icon = (d: string) => (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.5'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    <path d={d} />
  </svg>
)
const MoreIcon = () => icon('M3.5 8h.01M8 8h.01M12.5 8h.01')
const OpenIcon = () => icon('M9 2.5h4.5V7M13.5 2.5 7.5 8.5M12 9.5v4H2.5V4h4')

/** number of entries of a lookup data source (cached per data source for the page) */
const countCache = new WeakMap<IDataSource, Promise<number>>()
function entryCount(dataSource: IDataSource): Promise<number> {
  let p: Promise<number> | undefined = countCache.get(dataSource)
  if (!p) {
    p = (
      dataSource.count
        ? dataSource.count(undefined)
        : dataSource
            .getEntityRefs(undefined, { pageNumber: 1, pageSize: 1 }, undefined)
            .then((r: any) => Number(r?.total ?? 0))
    ).catch(() => 0)
    countCache.set(dataSource, p)
  }
  return p
}

export interface LookupFieldProps extends Omit<SingleLookupSelectProps, 'multiple'> {
  /** label of the referenced entity (dialog title, link) */
  entityLabel?: string
  /** more entries than this: [...] search dialog (default: RecordUiProvider, else 50) */
  dialogThreshold?: number
}

/**
 * A lookup (N:1) after the GuiFAD rules: a combobox (`LookupSelect`); with many entries also a [...] button
 * that opens a search list in a dialog; a selected entry gets an "open" link when its entity can be
 * administrated (`RecordUiProvider` `canOpenRecord` / `openRecord`).
 */
const LookupField: React.FC<LookupFieldProps> = (props) => {
  const {
    dataSourceManager,
    entityName,
    entityLabel,
    dialogThreshold,
    value,
    onChange,
    readOnly,
    disabled,
  } = props
  const ui = useRecordUi()
  const dataSource: IDataSource | null = useMemo(
    () =>
      props.dataSource ??
      (entityName ? (dataSourceManager?.tryGetDataSource(entityName) ?? null) : null),
    [props.dataSource, dataSourceManager, entityName],
  )
  const threshold: number =
    dialogThreshold ?? ui.lookupDialogThreshold ?? DEFAULT_LOOKUP_DIALOG_THRESHOLD
  const [count, setCount] = useState<number | null>(null)
  useEffect(() => {
    if (!dataSource || readOnly) return
    let cancelled = false
    entryCount(dataSource).then((n) => !cancelled && setCount(n))
    return () => {
      cancelled = true
    }
  }, [dataSource, readOnly])
  const [dialogOpen, setDialogOpen] = useState(false)
  const name: string = entityName ?? dataSource?.entitySchema?.name ?? ''
  const label: string = entityLabel || name
  const hasValue: boolean = value !== null && value !== undefined && value !== ''
  const canOpen: boolean =
    hasValue && !!name && !!ui.openRecord && (ui.canOpenRecord?.(name) ?? true)
  const withDialog: boolean =
    !readOnly && !disabled && !!dataSource && count !== null && count > threshold

  return (
    <div className={cx('flex min-w-0 items-center gap-1', props.className)}>
      <LookupSelect
        {...(props as SingleLookupSelectProps)}
        dataSource={dataSource}
        className='min-w-0 flex-1'
      />
      {withDialog && (
        <IconButton
          size='small'
          variant='subtle'
          icon={<MoreIcon />}
          label={`Search ${label}`}
          onClick={() => setDialogOpen(true)}
        />
      )}
      {canOpen && (
        <IconButton
          size='small'
          variant='subtle'
          icon={<OpenIcon />}
          label={`Open ${label}`}
          onClick={() => ui.openRecord!(name, value)}
        />
      )}
      {dialogOpen && dataSource && (
        <LookupSearchDialog
          dataSource={dataSource}
          dataSourceManager={dataSourceManager}
          title={`Choose ${label}`}
          onChoose={(key) => {
            setDialogOpen(false)
            onChange?.(key, null)
          }}
          onClose={() => setDialogOpen(false)}
        />
      )}
    </div>
  )
}

/** the modal search list of a lookup: search, filter, select a row (double click or Choose) */
export const LookupSearchDialog: React.FC<{
  dataSource: IDataSource
  dataSourceManager?: IDataSourceManagerWidget | null
  title: string
  onChoose: (key: unknown) => void
  onClose: () => void
}> = ({ dataSource, dataSourceManager, title, onChoose, onClose }) => {
  const [selected, setSelected] = useState<any | null>(null)
  const keyOf = (record: any): unknown =>
    EntitySchemaService.getPrimaryKey(dataSource.entitySchema!, record)
  return (
    <Dialog
      open
      title={title}
      size='large'
      onClose={onClose}
      footer={
        <>
          <Button variant='subtle' onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant='primary'
            disabled={!selected}
            onClick={() => selected && onChoose(keyOf(selected))}
          >
            Choose
          </Button>
        </>
      }
    >
      <div className='h-[60vh] min-h-64'>
        <DataSourceTable
          aria-label={title}
          className='h-full'
          dataSource={dataSource}
          dataSourceManager={dataSourceManager ?? undefined}
          selectionMode='single'
          selectionStyle='row'
          activeStyle='strong'
          onSelectionChange={(_, records) => setSelected(records[0] ?? null)}
          activeId={null}
          onRowOpen={(r) => onChoose(keyOf(r))}
          advancedFilter={false}
          savedFilters={false}
        />
      </div>
    </Dialog>
  )
}

export default LookupField
