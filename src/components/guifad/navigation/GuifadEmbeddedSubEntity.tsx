import React, { useEffect, useMemo, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'
import { getParentFilter, setParentId } from '../../../data/DataSourceService'
import { useDataSourceForm } from '../../../binding/useDataSourceForm'
import DataSourceForm from '../../../binding/DataSourceForm'
import Checkbox from '../../../controls/Checkbox'
import { confirmDialog } from '../../../controls/confirmDialog'
import { showToast } from '../../../controls/Toast'
import { GuifadSubEntity } from './guifadModel'

/**
 * A 1:1 / 1:0..1 sub entity embedded in the entity details (GuiFAD "embedded", for leaf entities): the group
 * label carries a checkbox - checked = the sub entity exists. Checking creates it (saved with its own Save),
 * unchecking deletes it after a confirmation.
 */
const GuifadEmbeddedSubEntity: React.FC<{
  sub: GuifadSubEntity
  dataSource: IDataSource
  dataSourceManager: IDataSourceManagerWidget
  schemaRoot: SchemaRoot
  parentSchema: EntitySchema
  parentRecord: any
  layout?: EntityLayout
  labelPosition?: 'top' | 'left'
  onDirtyChange?: (dirty: boolean) => void
}> = ({
  sub,
  dataSource,
  dataSourceManager,
  schemaRoot,
  parentSchema,
  parentRecord,
  layout,
  labelPosition,
  onDirtyChange,
}) => {
  const filter = useMemo(
    () => getParentFilter(schemaRoot, parentSchema, dataSource.entitySchema!, parentRecord),
    [schemaRoot, parentSchema, dataSource, parentRecord],
  )
  // undefined: loading, null: does not exist
  const [existing, setExisting] = useState<any | null | undefined>(undefined)
  const [created, setCreated] = useState<any | null>(null)
  useEffect(() => {
    let cancelled = false
    setExisting(undefined)
    setCreated(null)
    dataSource
      .getRecords(filter ?? undefined, { pageNumber: 1, pageSize: 1 }, undefined)
      .then((r) => !cancelled && setExisting(r?.page?.[0] ?? null))
      .catch(() => !cancelled && setExisting(null))
    return () => {
      cancelled = true
    }
  }, [dataSource, filter])

  const record: any | null = created ?? existing ?? null
  const form = useDataSourceForm(dataSource, {
    dataSourceManager,
    schemaRoot,
    layout,
    record,
    isNew: !!created,
    onSaved: (saved) => {
      setExisting(saved)
      setCreated(null)
    },
  })
  const dirty: boolean = !!record && (form.dirty || !!created)
  useEffect(() => {
    onDirtyChange?.(dirty)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty])
  useEffect(() => () => onDirtyChange?.(false), [])

  async function toggle(checked: boolean) {
    if (checked) {
      const child: any = dataSource.entityFactoryMethod()
      setParentId(child, schemaRoot, parentSchema, dataSource.entitySchema!, parentRecord)
      setCreated(child)
      return
    }
    if (created) {
      if (form.dirty && !(await form.confirmDiscard())) return
      setCreated(null)
      return
    }
    if (!existing) return
    const ok: boolean = await confirmDialog({
      title: `Remove ${sub.label}?`,
      message: 'The record is deleted.',
      confirmLabel: 'Delete',
      danger: true,
    })
    if (!ok) return
    try {
      await dataSource.entityDeleteMethod([existing])
      setExisting(null)
    } catch (e: any) {
      showToast({ level: 'danger', title: 'Delete failed', message: String(e?.message ?? e) })
    }
  }

  return (
    <section
      aria-label={sub.label}
      className='UShell_GuifadEmbedded mx-2 mb-3 rounded-panel border border-border'
    >
      <div className='flex items-center gap-2 border-b border-border px-3 py-2'>
        <Checkbox
          label={<span className='font-semibold'>{sub.label}</span>}
          checked={!!record}
          disabled={existing === undefined}
          onChange={(c) => toggle(c)}
        />
        {created && <span className='text-xs text-fg-muted'>new - not saved yet</span>}
      </div>
      {existing === undefined ? (
        <p className='m-0 px-3 py-2 text-sm text-fg-muted'>Loading ...</p>
      ) : record ? (
        <div className='px-3 py-2'>
          <DataSourceForm
            form={form}
            toolbar='bottom'
            sectionsAs='plain'
            labelPosition={labelPosition}
            warnOnUnload={false}
            aria-label={sub.label}
          />
        </div>
      ) : (
        <p className='m-0 px-3 py-2 text-sm text-fg-muted'>
          Does not exist. Check the box to add it.
        </p>
      )}
    </section>
  )
}

export default GuifadEmbeddedSubEntity
