import React from 'react'
import { RelationSchema } from 'fusefx-modeldescription'
import LookupSelect from '../binding/LookupSelect'
import FormField from '../controls/FormField'
import { IDataSourceManagerWidget } from '../components/guifad/_Templates/IDataSourceManagerWidget'

/**
 * @deprecated since 2.0 use `LookupSelect` (binding): search on the server, paging, multiple selection.
 * This shell keeps the former props; the style props are ignored, the look follows the theme.
 */
const LookUpSelect: React.FC<{
  label?: string
  dataSourceManager: IDataSourceManagerWidget
  lookUpRelation: RelationSchema
  initialValue: any
  onValueSet: (keyValues: any[]) => void
  allowNull: boolean
  inputClassName?: string
  styleType?: number
  classNameBg?: string
  classNameHoverBg?: string
  classNameHoverBgDark?: string
  classNameDropdownBg?: string
  classNameDropdownHoverBg?: string
  showLabel?: boolean
  allowCrud?: boolean
}> = ({
  dataSourceManager,
  lookUpRelation,
  initialValue,
  onValueSet,
  allowNull,
  showLabel = true,
  label = lookUpRelation.foreignNavigationName && lookUpRelation.foreignNavigationName != ''
    ? lookUpRelation.foreignNavigationName
    : lookUpRelation.foreignKeyIndexName,
}) => {
  const select = (
    <LookupSelect
      dataSourceManager={dataSourceManager}
      entityName={lookUpRelation.primaryEntityName}
      value={initialValue === '' ? null : initialValue}
      clearable={allowNull}
      required={!allowNull}
      aria-label={showLabel ? undefined : label}
      onChange={(key: unknown) => onValueSet(key as any)}
    />
  )
  return showLabel ? <FormField label={label}>{select}</FormField> : select
}

export default LookUpSelect
