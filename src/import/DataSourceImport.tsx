import React, { useEffect, useMemo, useState } from 'react'
import { IndexSchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSource, IDataSourceCapabilities, IDataSourceManagerWidget } from 'ushell-modulebase'
import {
  SchemaFieldOptions,
  createRecordOf,
  fieldsFromSchema,
  propertyKeyOf,
} from '../binding/schemaFields'
import Alert from '../controls/Alert'
import { EmptyState } from '../controls/LayoutBits'
import { EntitySchemaService } from '../data/EntitySchemaService'
import ImportWizard, { ImportWizardProps } from './ImportWizard'
import { findByKeys, lookupResolver } from './importBinding'
import { ImportField, ImportRow, completeField } from './importModel'

export interface DataSourceImportProps
  extends
    Omit<ImportWizardProps, 'fields' | 'saveRow' | 'findExisting' | 'primaryKey' | 'readValue'>,
    Pick<SchemaFieldOptions, 'schemaRoot' | 'layout' | 'include' | 'exclude' | 'showParentKeys'> {
  dataSource: IDataSource | null | undefined
  /** changes of the generated fields by name, e.g. `aliases`; keep the list (`useMemo`) */
  fields?: (Partial<ImportField> & { name: string })[]
  /** values of all new records that are not in the file, e.g. the key of the parent record */
  defaultValues?: { [field: string]: unknown }
}

/** key fields to start with: a unique index the user can fill */
function uniqueFieldsOf(dataSource: IDataSource, fields: ImportField[]): string[] {
  const index: IndexSchema | undefined = (dataSource.entitySchema!.indices ?? []).find(
    (i) =>
      i.unique &&
      i.memberFieldNames.length > 0 &&
      i.memberFieldNames.every((m) => fields.some((f) => f.name == m)),
  )
  return index?.memberFieldNames ?? []
}

/**
 * Import assistant for an `IDataSource` (FUSE-fx repository): fields, types, checks and references come from
 * the schema and the layout. Every row is stored on its own; a failed row does not stop the others.
 *
 * @example
 * <DataSourceImport dataSource={persons} dataSourceManager={manager} keyFields={['Email']} allowUpdate />
 */
const DataSourceImport: React.FC<DataSourceImportProps> = ({
  dataSource,
  schemaRoot: ownSchemaRoot,
  layout,
  include,
  exclude,
  showParentKeys,
  fields: own,
  defaultValues,
  allowUpdate = false,
  keyFields,
  ...rest
}) => {
  const manager: IDataSourceManagerWidget | null | undefined = rest.dataSourceManager
  const [capabilities, setCapabilities] = useState<IDataSourceCapabilities>({})
  useEffect(() => {
    let current = true
    setCapabilities({})
    dataSource
      ?.getCapabilities?.()
      .then((c) => current && setCapabilities(c ?? {}))
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [dataSource])

  const schemaRoot: SchemaRoot | null | undefined = useMemo(() => {
    if (ownSchemaRoot) return ownSchemaRoot
    try {
      return manager?.getSchemaRoot?.()
    } catch {
      return undefined
    }
  }, [ownSchemaRoot, manager])
  const fields: ImportField[] = useMemo(() => {
    if (!dataSource?.entitySchema) return []
    const lower = (s: string) => s.toLocaleLowerCase()
    const preset: string[] = Object.keys(defaultValues ?? {}).map(lower)
    return fieldsFromSchema(dataSource.entitySchema, {
      schemaRoot,
      layout,
      include,
      exclude,
      showParentKeys,
      combineFields: false,
    })
      .filter((f) => !f.hidden && f.settableOnCreate && !preset.includes(lower(f.name)))
      .map((f) => {
        const field: ImportField = {
          ...f,
          ...own?.find((o) => lower(o.name) == lower(f.name)),
          name: f.name,
        }
        if (!field.resolve && manager && field.kind == 'lookup' && field.lookupEntityName)
          field.resolve = lookupResolver(manager, field.lookupEntityName)
        return field
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    dataSource,
    schemaRoot,
    manager,
    layout,
    own,
    showParentKeys,
    JSON.stringify([include, exclude, Object.keys(defaultValues ?? {})]),
  ])

  if (!dataSource?.entitySchema)
    return <EmptyState kind='error' title='The data source is not available' />
  if (capabilities.canAdd === false)
    return <Alert level='warning'>New records cannot be stored here.</Alert>

  const saveRow = (row: ImportRow): Promise<unknown> => {
    const isNew: boolean = !row.existing
    const record: any = isNew
      ? createRecordOf(dataSource, fields, defaultValues)
      : { ...row.existing }
    Object.keys(row.values).forEach((name) => {
      const value: unknown = row.values[name] ?? null
      // an empty cell keeps the start value of a new record
      if (isNew && value === null) return
      record[propertyKeyOf(record, name)] = value
    })
    return isNew ? dataSource.entityInsertMethod(record) : dataSource.entityUpdateMethod(record)
  }
  return (
    <ImportWizard
      // another entity: everything starts over
      key={dataSource.dataSourceUid}
      {...rest}
      fields={fields}
      keyFields={keyFields ?? uniqueFieldsOf(dataSource, fields)}
      primaryKey={EntitySchemaService.getPrimaryKeyProps(dataSource.entitySchema)}
      allowUpdate={allowUpdate && capabilities.canUpdate !== false}
      findExisting={(keys, signal) =>
        findByKeys(dataSource, fields.map(completeField), keys, signal)
      }
      readValue={(record, name) => record?.[propertyKeyOf(record, name)]}
      saveRow={saveRow}
    />
  )
}

export default DataSourceImport
