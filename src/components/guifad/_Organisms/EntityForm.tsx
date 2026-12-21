import React, { useEffect, useMemo, useRef, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import FloppyDiskIcon from '../../../_Icons/FloppyDiskIcon'
import XMarkIcon from '../../../_Icons/XMarkIcon'
import BoltIcon from '../../../_Icons/BoltIcon'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'
import { fullfillsSchema } from '../../../utils/ObjectUtils'
import { EntitySchemaService } from '../../../data/EntitySchemaService'
import IconButton from '../../../controls/IconButton'
import Button from '../../../controls/Button'
import Select from '../../../controls/Select'
import FormField from '../../../controls/FormField'
import DataSourceForm from '../../../binding/DataSourceForm'
import { useDataSourceForm } from '../../../binding/useDataSourceForm'

/*
 * The record form of guifad - since 2.0 a shell over `DataSourceForm` / `useDataSourceForm` (same props):
 * fields, sections, lookups and validation come from the new form; the style props (classNameBg,
 * classNameInput*, classNameDropdown*, styleType, minWidthInput) are ignored, the look follows the theme.
 */

export interface EntityFormProps {
  dataSource: IDataSource
  dataSourceManager?: IDataSourceManagerWidget
  entity: any
  dirty: boolean
  setDirty?: (d: boolean) => void
  /** after a successful save, with the saved record (values set by the server included) */
  onSaved: (updatedEntity: any) => void
  onCanceled?: () => void
  entityLayout?: EntityLayout
  labelPosition?: 'top' | 'left'
  toolbar?: 'top' | 'bottom'
  readOnly?: boolean
  /** @deprecated the look follows the theme */
  classNameBg?: string
  /** @deprecated the look follows the theme */
  classNameInputBg?: string
  /** @deprecated the look follows the theme */
  classNameInputHoverBg?: string
  /** @deprecated the look follows the theme */
  classNameInputHoverBgDark?: string
  /** @deprecated the look follows the theme */
  classNameDropdownBg?: string
  /** @deprecated the look follows the theme */
  classNameDropdownHoverBg?: string
  /** @deprecated the look follows the theme */
  styleType?: number
  /** unit of work: the edited record is kept there (restored when the form mounts again while dirty) */
  uow?: any
  persistUow?: (uow: any) => void
  isCreation: boolean
  /** @deprecated the columns follow the width of the form */
  minWidthInput?: number
  /** own content at the start of the top toolbar */
  toolbarItems?: any
  /** own content below the fields, in the same scroll area (e.g. embedded sub entities) */
  children?: React.ReactNode
}

export type EntityForm1Props = Omit<EntityFormProps, 'dataSource' | 'entityLayout'> & {
  /** several data sources: entities of different types (inheritance) - a new record chooses its type */
  dataSources: IDataSource[]
  entityLayouts?: EntityLayout[]
}

const EntityForm: React.FC<EntityFormProps> = ({ dataSource, entityLayout, ...rest }) => (
  <EntityForm1
    {...rest}
    dataSources={[dataSource]}
    entityLayouts={entityLayout ? [entityLayout] : []}
  />
)

export const EntityForm1: React.FC<EntityForm1Props> = ({
  dataSourceManager,
  dataSources,
  entity,
  dirty,
  setDirty,
  onSaved,
  onCanceled,
  entityLayouts,
  labelPosition = 'top',
  toolbar = 'top',
  readOnly = false,
  uow,
  persistUow,
  isCreation = false,
  toolbarItems = <></>,
  children,
}) => {
  const guessDataSource = (e: any): IDataSource => {
    if (e) {
      for (const ds of dataSources) {
        if (ds.entitySchema && fullfillsSchema(e, ds.entitySchema)) return ds
      }
    }
    return dataSources[0]
  }

  // unsaved edits of this record (e.g. before the widget was mounted again) come back from the unit
  // of work - only on mount and only for the same record (same key, or both new)
  const keyOf = (e: any): string => {
    const ds: IDataSource = guessDataSource(e)
    if (!e || !ds?.entitySchema) return ''
    const key: any = EntitySchemaService.getPrimaryKey(ds.entitySchema, e)
    return key === undefined || key === null || key === 0 || key === '' ? '' : JSON.stringify(key)
  }
  const restored: any =
    dirty &&
    uow?.editingEntity &&
    !!uow.editingIsCreation == isCreation &&
    keyOf(uow.editingEntity) == keyOf(entity)
      ? uow.editingEntity
      : null
  const [startRecord, setStartRecord] = useState<any>(() => restored ?? { ...(entity ?? {}) })
  const [currentDataSource, setCurrentDataSource] = useState<IDataSource>(() =>
    guessDataSource(restored ?? entity),
  )
  const firstEntity = useRef(true)
  useEffect(() => {
    if (firstEntity.current) {
      firstEntity.current = false
      return
    }
    setStartRecord({ ...(entity ?? {}) })
    setCurrentDataSource(guessDataSource(entity))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity])

  const layout: EntityLayout | undefined = useMemo(
    () =>
      entityLayouts?.find(
        (el) =>
          el.entityName?.toLocaleLowerCase() ==
          currentDataSource?.entitySchema?.name?.toLocaleLowerCase(),
      ),
    [entityLayouts, currentDataSource],
  )

  const form = useDataSourceForm(currentDataSource, {
    dataSourceManager,
    record: startRecord,
    isNew: isCreation,
    layout,
    readOnly,
    onSaved: (saved: any) => {
      setDirty?.(false)
      onSaved(saved)
    },
  })

  // the dirty state of guifad follows the form
  useEffect(() => {
    if (form.dirty && !dirty) setDirty?.(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.dirty])

  // unsaved edits are kept in the unit of work (cleared when saved or discarded)
  useEffect(() => {
    if (!persistUow) return
    const unit: any = uow ?? {}
    const editing: any = form.dirty ? form.record : null
    if (!editing && !unit.editingEntity) return
    unit.editingEntity = editing
    unit.editingIsCreation = editing ? isCreation : undefined
    persistUow(unit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.record, form.dirty])

  const cancel = () => {
    form.reset()
    setDirty?.(false)
    onCanceled?.()
  }
  const canSave: boolean = !readOnly && !form.saving && (form.dirty || dirty || isCreation)

  return (
    <div
      className='UShell_EntityForm flex h-full w-full flex-col overflow-hidden'
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLocaleLowerCase() == 's') {
          e.preventDefault()
          if (canSave) form.save()
        }
      }}
    >
      {toolbar == 'top' && (
        <div
          className='UShell_EntityForm_Toolbar flex items-center gap-1 border-b border-border p-1'
          role='toolbar'
          aria-label='Record'
        >
          {toolbarItems}
          {setDirty && dirty && (
            <IconButton
              icon={<XMarkIcon size={1.25} />}
              label='Discard changes'
              variant='subtle'
              onClick={cancel}
            />
          )}
          {setDirty && !dirty && !readOnly && (
            <IconButton
              icon={<BoltIcon size={1.25} />}
              label='Edit'
              variant='subtle'
              onClick={() => setDirty(true)}
            />
          )}
          {!readOnly && (
            <IconButton
              icon={<FloppyDiskIcon size={1.25} />}
              label='Save (Ctrl+S)'
              variant='subtle'
              disabled={!canSave}
              onClick={() => form.save()}
            />
          )}
          {form.dirty && <span className='ml-2 text-xs text-fg-muted'>Unsaved changes</span>}
        </div>
      )}
      {dataSources.length > 1 && (
        <div className='px-3 pt-3'>
          <FormField label='Type'>
            <Select
              disabled={!isCreation}
              options={dataSources.map((ds) => ({
                label: ds.entitySchema!.name,
                value: ds.entitySchema!.name,
              }))}
              value={currentDataSource.entitySchema!.name}
              onChange={(name: string | null) => {
                const next: IDataSource | undefined = dataSources.find(
                  (ds) => ds.entitySchema!.name == name,
                )
                if (!next) return
                setStartRecord(next.entityFactoryMethod())
                setCurrentDataSource(next)
              }}
            />
          </FormField>
        </div>
      )}
      <div className='UShell_EntityForm_Body min-h-0 flex-1 overflow-auto p-3'>
        <DataSourceForm
          form={form}
          dataSource={currentDataSource}
          dataSourceManager={dataSourceManager}
          toolbar='none'
          labelPosition={labelPosition}
          warnOnUnload={false}
          aria-label={layout?.displayLabel || currentDataSource?.entitySchema?.name}
        />
        {children}
      </div>
      {toolbar == 'bottom' && (
        <div className='UShell_EntityForm_ToolbarBottom flex justify-end gap-2 border-t border-border p-2'>
          <Button variant='subtle' onClick={cancel} disabled={form.saving}>
            Cancel
          </Button>
          {!readOnly && (
            <Button variant='primary' onClick={() => form.save()} disabled={!canSave} loading={form.saving}>
              Ok
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export default EntityForm
