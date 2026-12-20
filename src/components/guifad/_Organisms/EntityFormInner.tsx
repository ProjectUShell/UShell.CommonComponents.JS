import React, { useEffect, useRef, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'
import DataSourceForm from '../../../binding/DataSourceForm'
import { useDataSourceForm } from '../../../binding/useDataSourceForm'

const int64Types: string[] = ['int64', 'uint64', 'long', 'ulong']

/**
 * Converts the value of a number input to the value of the entity field:
 * '' / null / undefined / unparsable -> null (never NaN),
 * float / decimal / double / single keep their decimals,
 * Int64 values beyond Number.MAX_SAFE_INTEGER stay strings (no loss of precision).
 */
export function convertNumberInput(fieldType: string, value: any): number | string | null {
  if (value === undefined || value === null) return null
  if (typeof value == 'number') return Number.isNaN(value) ? null : value
  const text: string = String(value).trim()
  if (text == '') return null
  const t: string = (fieldType || '').toLocaleLowerCase()
  if (int64Types.includes(t) && /^[-+]?\d+$/.test(text)) {
    const n: number = Number(text)
    return Number.isSafeInteger(n) ? n : text.replace(/^\+/, '')
  }
  const n: number = Number(text)
  return Number.isNaN(n) ? null : n
}

/**
 * The fields of a guifad record form without toolbar, controlled by the parent (`entity` / `onChange`).
 * @deprecated since 2.0 a shell over `DataSourceForm` / `useDataSourceForm` (use them in new code); the
 * style props are ignored, the look follows the theme.
 */
const EntityFormInner: React.FC<{
  dataSource: IDataSource
  dataSourceManager?: IDataSourceManagerWidget
  entity: any
  dirty: boolean
  setDirty?: (d: boolean) => void
  onChange: (updatedEntity: any) => void
  entityLayout?: EntityLayout
  labelPosition?: 'top' | 'left'
  readOnly?: boolean
  classNameBg?: string
  classNameInputBg?: string
  classNameInputHoverBg?: string
  classNameInputHoverBgDark?: string
  classNameDropdownBg?: string
  classNameDropdownHoverBg?: string
  styleType?: number
  uow: any
  persistUow: (uow: any) => void
  isCreation?: boolean
  onValidationChanged?: (errors: { [fieldName: string]: string | null }) => void
  minWidthInput?: number
}> = ({
  dataSourceManager,
  dataSource,
  entity,
  setDirty,
  onChange,
  entityLayout,
  labelPosition = 'top',
  readOnly = false,
  isCreation = false,
  onValidationChanged,
}) => {
  // the parent gets every change and usually passes it back as `entity`: only a different record
  // (not the one this form emitted) starts the form again
  const emitted = useRef<any>(null)
  const [startRecord, setStartRecord] = useState<any>(() => ({ ...(entity ?? {}) }))
  useEffect(() => {
    if (entity === emitted.current) return
    setStartRecord({ ...(entity ?? {}) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity])

  const form = useDataSourceForm(dataSource, {
    dataSourceManager,
    record: startRecord,
    isNew: isCreation,
    layout: entityLayout,
    readOnly,
  })

  useEffect(() => {
    if (!form.dirty) return
    // like before: the values are written into the entity object of the parent
    const target: any = entity && typeof entity == 'object' ? entity : {}
    Object.keys(form.record as any).forEach((k) => (target[k] = (form.record as any)[k]))
    emitted.current = target
    setDirty?.(true)
    onChange(target)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.record])

  useEffect(() => {
    if (!onValidationChanged) return
    const result: { [fieldName: string]: string | null } = {}
    form.visibleFields.forEach((f) => (result[f.name] = form.errors[f.name] ?? null))
    onValidationChanged(result)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.errors])

  return (
    <div className='UShell_EntityFormInner flex h-full flex-col overflow-auto px-1'>
      <DataSourceForm
        form={form}
        dataSource={dataSource}
        dataSourceManager={dataSourceManager}
        toolbar='none'
        labelPosition={labelPosition}
        warnOnUnload={false}
      />
    </div>
  )
}

export default EntityFormInner
