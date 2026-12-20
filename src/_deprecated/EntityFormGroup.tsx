import { FieldSchema, RelationSchema } from 'fusefx-modeldescription'
import React from 'react'
import Group from '../components/guifad/_Atoms/Group'
import { LayoutPartition } from '../[Move2LayoutDescription]/EntityLayout'
import UForm from './UForm'
import { IDataSourceManagerWidget } from '../components/guifad/_Templates/IDataSourceManagerWidget'
import { FieldLayout } from '../[Move2LayoutDescription]/FieldLayout'

/** fields of a layout partition in the order of the partition (field names case insensitive) */
export function getPartitionFields(p: LayoutPartition, fields: FieldSchema[]): FieldSchema[] {
  const result: FieldSchema[] = []
  ;(p.fields ?? []).forEach((lf) => {
    const field: FieldSchema | undefined = fields.find(
      (f) => f.name.toLocaleLowerCase() == (lf ?? '').toLocaleLowerCase(),
    )
    if (field && !result.includes(field)) result.push(field)
  })
  return result
}

/** lookup relations whose foreign key field is part of a layout partition (case insensitive) */
export function getPartitionFkRelations(
  p: LayoutPartition,
  fkRelations: RelationSchema[],
): RelationSchema[] {
  const fieldNames: string[] = (p.fields ?? []).map((fn) => (fn ?? '').toLocaleLowerCase())
  return fkRelations.filter((fk) =>
    fieldNames.includes((fk.foreignKeyIndexName ?? '').toLocaleLowerCase()),
  )
}

const EntityFormGroup: React.FC<{
  label?: string
  allFields: FieldSchema[]
  fieldsToDisplay: FieldSchema[]
  currentEntity: any
  changeValue: (field: FieldSchema, newValue: any) => void
  fkRelations: RelationSchema[]
  fkRelationsToDisplay: RelationSchema[]
  dataSourceManager?: IDataSourceManagerWidget
  changeLookUpValues: (l: RelationSchema, keyValues: any) => void
  partitions: LayoutPartition[]
  labelPosition: 'left' | 'top'
  fieldLayouts: FieldLayout[]
  readOnly: boolean
  classNameBg?: string
  classNameInputBg?: string
  classNameInputHoverBg?: string
  classNameInputHoverBgDark?: string
  classNameDropdownBg?: string
  classNameDropdownHoverBg?: string
  styleType?: number
  isCreation?: boolean
  onValidationChanged?: (errors: { [fieldName: string]: string | null }) => void
  minWidthInput?: number
}> = ({
  label,
  allFields,
  fieldsToDisplay,
  currentEntity,
  changeValue,
  fkRelations,
  fkRelationsToDisplay,
  dataSourceManager,
  changeLookUpValues,
  partitions,
  labelPosition,
  fieldLayouts,
  readOnly,
  classNameBg,
  classNameInputBg,
  classNameInputHoverBg,
  classNameInputHoverBgDark,
  classNameDropdownBg,
  classNameDropdownHoverBg,
  styleType,
  isCreation = false,
  onValidationChanged,
  minWidthInput,
}) => {
  return (
    <>
      {partitions.length > 0 && (
        <Group name={label} className='p-1 rounded-md '>
          <div className='flex gap-1 w-full h-full border-0 border-red-400'>
            {partitions
              .filter((p) => p.type == 'column')
              .map((p, i) => (
                <div key={(p.name || '') + i} className='w-full h-full'>
                  <EntityFormGroup
                    allFields={allFields}
                    fieldsToDisplay={getPartitionFields(p, allFields)}
                    currentEntity={currentEntity}
                    changeValue={changeValue}
                    fkRelations={fkRelations}
                    fkRelationsToDisplay={getPartitionFkRelations(p, fkRelations)}
                    dataSourceManager={dataSourceManager}
                    changeLookUpValues={changeLookUpValues}
                    partitions={p.children || []}
                    labelPosition={labelPosition}
                    fieldLayouts={fieldLayouts}
                    readOnly={readOnly}
                    classNameBg={classNameBg}
                    classNameInputBg={classNameInputBg}
                    classNameInputHoverBg={classNameInputHoverBg}
                    classNameInputHoverBgDark={classNameInputHoverBgDark}
                    classNameDropdownBg={classNameDropdownBg}
                    classNameDropdownHoverBg={classNameDropdownHoverBg}
                    styleType={styleType}
                    isCreation={isCreation}
                    onValidationChanged={onValidationChanged}
                    minWidthInput={minWidthInput}
                  ></EntityFormGroup>
                </div>
              ))}
          </div>
        </Group>
      )}
      {(fieldsToDisplay.length > 0 || fkRelationsToDisplay.length > 0) && (
        <Group name={label} className='p-1'>
          <UForm
            changeLookUpValues={changeLookUpValues}
            changeValue={changeValue}
            currentEntity={currentEntity}
            dataSourceManager={dataSourceManager}
            fieldsToDisplay={fieldsToDisplay}
            fkRelationsToDisplay={fkRelationsToDisplay}
            labelPosition={labelPosition}
            fieldLayouts={fieldLayouts}
            readOnly={readOnly}
            classNameBg={classNameBg}
            classNameInputBg={classNameInputBg}
            classNameInputHoverBg={classNameInputHoverBg}
            classNameInputHoverBgDark={classNameInputHoverBgDark}
            classNameDropdownBg={classNameDropdownBg}
            classNameDropdownHoverBg={classNameDropdownHoverBg}
            styleType={styleType}
            isCreation={isCreation}
            onValidationChanged={onValidationChanged}
            minWidthInput={minWidthInput}
          ></UForm>
        </Group>
      )}
    </>
  )
}

export default EntityFormGroup
