import { EntitySchema, FieldSchema, IndexSchema } from 'fusefx-modeldescription'
import { matchOnPrimaryKeyIndex } from 'fusefx-modeldescription/lib/utils'
import {
  LogicalExpression,
  PagingParams,
  SortingField,
  PaginatedList,
} from 'fusefx-repositorycontract'
import { IDataSource } from 'ushell-modulebase'
import { applyFilter, applyPaging, applySorting } from '../utils/LogicUtils'
import { EntitySchemaService } from './EntitySchemaService'
import { copyValueFields } from '../utils/ObjectUtils'
import { newGuid } from '../utils/Guid'

export class ObjectGraphDataSource implements IDataSource {
  dataSourceUid: string = newGuid()
  entitySchema: EntitySchema

  private objectGraph: any
  private propertyPath: string
  private onGraphChanged: (g: any) => void
  constructor(
    entitySchema: EntitySchema,
    objectGraph: any,
    propertyPath: string,
    onGraphChanged?: (g: any) => void,
  ) {
    this.entitySchema = entitySchema
    this.objectGraph = objectGraph
    this.propertyPath = propertyPath
    this.onGraphChanged = onGraphChanged || ((g) => {})
  }

  entityFactoryMethod() {
    const result: any = {}
    const keyProps: string[] = EntitySchemaService.getPrimaryKeyProps(this.entitySchema)

    for (let fn of this.entitySchema.fields) {
      const isKey: boolean = keyProps.includes(fn.name)
      if (isKey && EntitySchemaService.isNumber(fn.type)) {
        // numeric max (sort() compared as text: [9, 10] -> 10 was taken twice)
        const allIds: number[] = this.getRecordsInternal()
          .page.map((e) => Number(e[fn.name]))
          .filter((n) => !Number.isNaN(n))
        result[fn.name] = Math.max(0, ...allIds) + 1
      } else if (isKey && fn.type.toLocaleLowerCase() == 'guid') {
        result[fn.name] = newGuid()
      } else if (fn.identityLabel) {
        const allRunningNumbers: number[] = this.getRecordsInternal().page.map((r) => {
          const match = /\((\d+)\)$/.exec(String(r[fn.name] ?? ''))
          return match ? Number.parseInt(match[1]) : 0
        })
        const maxRn = Math.max(0, ...allRunningNumbers)
        result[fn.name] = `New ${this.entitySchema.name} (${maxRn + 1})`
      } else {
        if (fn.defaultValue) {
          result[fn.name] = fn.defaultValue
        } else if (fn.required) {
          switch (fn.type.toLocaleLowerCase()) {
            case 'int32':
            case 'int64':
            case 'float':
            case 'decimal':
            case 'bool':
            case 'boolean':
              result[fn.name] = 0
              break
            case 'datetime':
              result[fn.name] = new Date(1900, 1, 1)
              break
            case 'string':
            default:
              result[fn.name] = ''
          }
        } else {
          result[fn.name] = null
        }
      }
    }
    console.debug('creating', result)
    return result
  }
  entityUpdateMethod(entity: any[]) {
    console.debug('updating', entity)
    return new Promise<boolean>((res) => {
      if (this.propertyPath == '') {
        copyValueFields(entity, this.objectGraph)
        this.onGraphChanged(this.objectGraph)
        return res(true)
      }
      if (!(this.propertyPath in this.objectGraph)) return res(true)
      const existingEntityIndex: number = this.objectGraph[this.propertyPath].findIndex((e: any) =>
        matchOnPrimaryKeyIndex(e, entity, this.entitySchema),
      )
      if (existingEntityIndex >= 0) {
        this.objectGraph[this.propertyPath][existingEntityIndex] = entity
      } else {
        this.objectGraph[this.propertyPath].push(entity)
      }
      this.onGraphChanged(this.objectGraph)
      return res(true)
    })
  }
  entityInsertMethod(entity: any[]) {
    console.debug('inserting', entity)
    return new Promise<boolean>((res) => {
      if (this.propertyPath == '') {
        copyValueFields(entity, this.objectGraph)
        this.onGraphChanged(this.objectGraph)
        return res(true)
      }
      if (!(this.propertyPath in this.objectGraph)) return res(true)
      this.objectGraph[this.propertyPath].push(entity)
      this.onGraphChanged(this.objectGraph)
      return res(true)
    })
  }
  entityDeleteMethod(entities: any[]) {
    for (let entity of entities) {
      const records: any[] = this.objectGraph[this.propertyPath] ?? []
      const idx: number = EntitySchemaService.findIndexWithMatchingIdentity(
        records,
        entity,
        this.entitySchema,
      )
      // splice(-1) removed the LAST record when the entity was not found
      if (idx >= 0) records.splice(idx, 1)
    }
    this.onGraphChanged(this.objectGraph)
    return new Promise<boolean>((res) => res(true))
  }
  extractIdentityFrom(entity: object): object {
    throw new Error('Method not implemented.')
  }
  containsIdentityOf(entity: object): Promise<boolean> {
    throw new Error('Method not implemented.')
  }
  getRecords(
    filter?: LogicalExpression,
    pagingParams?: PagingParams,
    sortingParams?: SortingField[],
  ): Promise<PaginatedList> {
    return new Promise<PaginatedList>((res) => {
      return res(this.getRecordsInternal(filter, pagingParams, sortingParams))
    })
  }
  getRecordsInternal(
    filter?: LogicalExpression,
    pagingParams?: PagingParams,
    sortingParams?: SortingField[],
  ): PaginatedList {
    let result: any[] = this.objectGraph[this.propertyPath] ?? []
    if (filter) {
      result = applyFilter(result, filter, this.entitySchema)
    }
    if (sortingParams) {
      result = applySorting(
        result,
        sortingParams,
        sortingParams.map((sp) => {
          return {
            fieldType:
              this.entitySchema.fields.find(
                (f) => f.name.toLocaleLowerCase() == sp.fieldName.toLocaleLowerCase(),
              )?.type ?? 'string',
          }
        }),
      )
    }
    // total = all matching records, not the length of the page (the pager never showed page 2)
    const total: number = result.length
    if (pagingParams) {
      result = applyPaging(result, pagingParams)
    }
    return { page: result, total: total }
  }
  getRecord(identityFields: object): Promise<object> {
    throw new Error('Method not implemented.')
  }
  getEntityRefs(
    filter?: LogicalExpression,
    pagingParams?: PagingParams,
    sortingParams?: SortingField[],
  ): Promise<PaginatedList> {
    return this.getRecords(filter, pagingParams, sortingParams).then((pl) => {
      return {
        page: pl.page.map((v) => {
          const key = EntitySchemaService.getPrimaryKey(this.entitySchema, v)
          const label = EntitySchemaService.getLabelByEntitySchema(this.entitySchema, v)
          return {
            key: key,
            label: label,
          }
        }),
        total: pl.total,
      }
    })
    return new Promise<PaginatedList>((res) => res({ page: [], total: 0 }))
  }
}
