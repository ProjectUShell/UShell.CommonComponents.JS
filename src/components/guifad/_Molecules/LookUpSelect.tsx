import React, { useEffect, useState } from 'react'
import { RelationSchema } from 'fusefx-modeldescription'
import { IDataSource, IDataSourceManagerBase } from 'ushell-modulebase'
import DropdownSelect from '../../../_Atoms/DropdownSelect'
import { PaginatedList } from 'fusefx-repositorycontract'
import ErrorPage from '../../../_Molecules/ErrorScreen'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'
import { EntitySchemaService } from '../../../data/EntitySchemaService'
import { buildIsInFilter } from '../../../utils/LogicUtils'

const maxLookUpEntries: number = 200

function sortLookUpList(l: { label: string; value: any }[]): void {
  l.sort((a, b) => String(a.label ?? '').localeCompare(String(b.label ?? '')))
}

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
  styleType,
  classNameBg,
  classNameHoverBg,
  classNameHoverBgDark,
  classNameDropdownBg,
  classNameDropdownHoverBg,
  showLabel = true,
  allowCrud = false,
  label = lookUpRelation.foreignNavigationName && lookUpRelation.foreignNavigationName != ''
    ? lookUpRelation.foreignNavigationName
    : lookUpRelation.foreignKeyIndexName,
}) => {
  const [lookUpList, setLookUpList] = useState<{ label: string; value: string }[] | null>(null)
  const [renderTrigger, setRenderTrigger] = useState(0)
  const [error, setError] = useState<any>(null)
  useEffect(() => {
    let cancelled = false
    try {
      const dataSource: IDataSource | null = dataSourceManager.tryGetDataSource(
        lookUpRelation.primaryEntityName,
      )
      if (!dataSource) {
        console.error('No DataSource for LookUps', lookUpRelation)
        setError('No DataSource for LookUps')
        return
      }
      setError(null)
      dataSource
        .getEntityRefs(undefined, { pageNumber: 1, pageSize: maxLookUpEntries }, undefined)
        .then((r: PaginatedList) => {
          if (cancelled) return
          const lul: { label: string; value: any }[] = (r?.page ?? []).map((e: any) => {
            return { value: e.key, label: e.label ?? '' }
          })
          sortLookUpList(lul)
          if (allowNull) {
            lul.unshift({ value: null, label: 'None' })
          }
          setLookUpList(lul)
        })
        .catch((err) => {
          if (!cancelled) setError(`Failed to get Entity Refs: ${err}`)
        })
    } catch (err) {
      setError(err)
    }
    return () => {
      cancelled = true
    }
  }, [lookUpRelation, dataSourceManager, renderTrigger, allowNull])

  // only the first entries are loaded: the currently selected entry may be missing - load it
  useEffect(() => {
    if (!lookUpList) return
    if (initialValue === undefined || initialValue === null || initialValue === '') return
    if (lookUpList.some((li) => li.value == initialValue)) return
    const dataSource: IDataSource | null = dataSourceManager.tryGetDataSource(
      lookUpRelation.primaryEntityName,
    )
    if (!dataSource?.entitySchema) return
    const keyFields: string[] = EntitySchemaService.getPrimaryKeyProps(dataSource.entitySchema)
    if (keyFields.length != 1) return
    let cancelled = false
    Promise.resolve()
      .then(() =>
        dataSource.getEntityRefs(buildIsInFilter(keyFields[0], [initialValue]), {
          pageNumber: 1,
          pageSize: 1,
        }),
      )
      .then((r: PaginatedList) => {
        if (cancelled) return
        const ref: any = r?.page?.[0]
        // unknown key: show the raw key instead of an empty selection
        const entry = ref
          ? { value: ref.key, label: ref.label ?? String(ref.key) }
          : { value: initialValue, label: String(initialValue) }
        setLookUpList((l) => {
          if (!l || l.some((li) => li.value == entry.value)) return l
          const withEntry = [...l, entry]
          const noneEntry = allowNull ? withEntry.filter((li) => li.value === null) : []
          const others = withEntry.filter((li) => !(allowNull && li.value === null))
          sortLookUpList(others)
          return [...noneEntry, ...others]
        })
      })
      .catch((err) => console.warn('Failed to load the selected lookup entry', err))
    return () => {
      cancelled = true
    }
  }, [lookUpList, initialValue, dataSourceManager, lookUpRelation, allowNull])

  function createNew(): void {
    console.debug('createNew LookUp')
    const dataSource: IDataSource | null = dataSourceManager.tryGetDataSource(
      lookUpRelation.primaryEntityName,
    )
    if (!dataSource) {
      console.error('No DataSource for LookUps', lookUpRelation)
      setError('No DataSource for LookUps')
      return
    }

    dataSource
      .entityInsertMethod(dataSource.entityFactoryMethod())
      .then(() => setRenderTrigger((r) => r + 1))
      .catch((ex) => setError(`Creating the entry failed: ${ex?.message ?? ex}`))
  }

  if (error) {
    return <ErrorPage messages={[error.toString()]}></ErrorPage>
  }
  return (
    <>
      {showLabel && <label className='block mb-2 text-xs font-medium'>{label}</label>}
      <DropdownSelect
        options={lookUpList ?? []}
        onOptionSet={(o) => {
          onValueSet(o?.value)
        }}
        initialOption={(lookUpList ?? []).find((li) => li.value == initialValue)}
        topOffset={0}
        classNameBg={classNameBg}
        classNameHoverBg={classNameHoverBg}
        classNameHoverBgDark={classNameHoverBgDark}
        classNameDropdownBg={classNameDropdownBg}
        classNameDropdownHoverBg={classNameDropdownHoverBg}
        styleType={styleType}
        additionalElements={
          allowCrud
            ? [
                <div
                  className='w-full flex justify-center items-center align-middle'
                  key={lookUpRelation.primaryEntityName}
                >
                  <button
                    className='p-2 m-2 w-full bg-green-200 hover:bg-green-300 dark:bg-green-600 dark:hover:bg-green-700 rounded-lg'
                    onMouseDown={(e) => {
                      createNew()
                    }}
                  >
                    Create New
                  </button>
                </div>,
              ]
            : undefined
        }
      ></DropdownSelect>
    </>
  )
}

export default LookUpSelect
