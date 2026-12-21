//import { BehaviorSubject, Observable, from, of } from 'rxjs';
//import { IDataSource } from 'ushell-modulebase';
//import { EntitySchema } from 'fusefx-modeldescription';

import { EntitySchema } from 'fusefx-modeldescription'
import {
  LogicalExpression,
  PagingParams,
  SortingField,
  PaginatedList,
} from 'fusefx-repositorycontract'
import { IDataSource } from 'ushell-modulebase'
import { EntitySchemaService } from './EntitySchemaService'
import { applyFilter, applyPaging, applySorting } from '../utils/LogicUtils'

export class LocalStoreDataSource implements IDataSource {
  constructor(dataSourceUid: string, entitySchema?: EntitySchema) {
    this.dataSourceUid = dataSourceUid
    this.entitySchema = entitySchema
    this.reload()
  }
  extractIdentityFrom(entity: object): object {
    throw new Error('Method not implemented.')
  }
  getRecord(identityFields: object): Promise<object> {
    const wanted: any =
      identityFields && typeof identityFields == 'object'
        ? (EntitySchemaService.getPrimaryKey(this.entitySchema!, identityFields) ?? identityFields)
        : identityFields
    return Promise.resolve(
      this.records.find((r) =>
        EntitySchemaService.compareDeep(
          EntitySchemaService.getPrimaryKey(this.entitySchema!, r),
          wanted,
        ),
      )!,
    )
  }

  /** a new record with a single numeric key gets the next free id (like an identity column) */
  private assignKeyIfMissing(entity: any): void {
    const keyProps: string[] = EntitySchemaService.getPrimaryKeyProps(this.entitySchema!)
    if (keyProps.length != 1) return
    const field = this.entitySchema!.fields.find((f) => f.name == keyProps[0])
    if (!field || !EntitySchemaService.isNumber(field.type)) return
    const current: any = EntitySchemaService.getPrimaryKey(this.entitySchema!, entity)
    if (current !== undefined && current !== null && current !== '') return
    const ids: number[] = this.records
      .map((r) => Number(EntitySchemaService.getPrimaryKey(this.entitySchema!, r)))
      .filter((n) => !Number.isNaN(n))
    entity[keyProps[0]] = Math.max(0, ...ids) + 1
  }

  private addOrUpdate(entity: object): Promise<boolean> {
    let found: any = EntitySchemaService.findEntryWithMatchingIdentity(
      this.records,
      entity,
      this.entitySchema!,
    )
    if (found) {
      this.records[this.records.indexOf(found)] = entity
    } else {
      this.assignKeyIfMissing(entity)
      this.records.push(entity)
    }
    this.persist()
    return Promise.resolve(true)
  }

  entityUpdateMethod: (entity: any[]) => Promise<boolean> = this.addOrUpdate
  entityInsertMethod: (entity: any[]) => Promise<boolean> = this.addOrUpdate
  entityDeleteMethod(entity: any[]): Promise<boolean> {
    // the interface says a list, former callers pass a single record
    const entities: any[] = Array.isArray(entity) ? entity : [entity]
    let deleted: boolean = false
    entities.forEach((e) => {
      const found: any = EntitySchemaService.findEntryWithMatchingIdentity(
        this.records,
        e,
        this.entitySchema!,
      )
      if (!found) return
      // splice returns the REMOVED records - assigning it kept only the deleted one
      this.records.splice(this.records.indexOf(found), 1)
      deleted = true
    })
    if (deleted) this.persist()
    return Promise.resolve(deleted)
  }
  containsIdentityOf(entity: object): Promise<boolean> {
    throw new Error('Method not implemented.')
  }
  getRecords(
    filter?: LogicalExpression,
    pagingParams?: PagingParams,
    sortingParams?: SortingField[],
  ): Promise<PaginatedList> {
    let result: any[] = filter
      ? applyFilter(this.records, filter, this.entitySchema!)
      : this.records
    if (sortingParams && sortingParams.length > 0) {
      const columns = sortingParams.map((sp) => ({
        fieldType:
          this.entitySchema?.fields.find(
            (f) => f.name.toLocaleLowerCase() == sp.fieldName.toLocaleLowerCase(),
          )?.type ?? 'string',
      }))
      result = applySorting(result, sortingParams, columns)
    }
    const total: number = result.length
    if (pagingParams && pagingParams.pageSize > 0) result = applyPaging(result, pagingParams)
    // copies: callers must not change the store by changing the returned list
    return Promise.resolve({ page: [...result], total: total })
  }
  getEntityRefs(
    filter?: LogicalExpression,
    pagingParams?: PagingParams,
    sortingParams?: SortingField[],
  ): Promise<PaginatedList> {
    // same filter, sorting and paging as getRecords (lookups resolve labels by key filters)
    return this.getRecords(filter, pagingParams, sortingParams).then((list) => ({
      page: list.page.map((r) => ({
        key: EntitySchemaService.getPrimaryKey(this.entitySchema!, r),
        label: this.entitySchema
          ? EntitySchemaService.getLabelByEntitySchema(this.entitySchema, r)
          : String(EntitySchemaService.getPrimaryKey(this.entitySchema!, r)),
      })),
      total: list.total,
    }))
  }

  /** number of records matching the filter */
  count(filter?: LogicalExpression): Promise<number> {
    return this.getRecords(filter).then((list) => list.total)
  }

  private records: object[] = []

  private reload() {
    this.records = []
    let raw: string | null = null
    try {
      raw = localStorage.getItem('datastore_' + this.dataSourceUid)
      if (raw) {
        const parsed: any = JSON.parse(raw)
        this.records = Array.isArray(parsed) ? parsed : []
      }
    } catch (e) {
      console.error(`Local store '${this.dataSourceUid}' could not be read, starting empty`, e)
    }
  }

  public dataSourceUid: string
  public entitySchema?: EntitySchema

  public entityFactoryMethod(): any {
    return EntitySchemaService.createNewEntity(this.entitySchema!)
  }
  // public readonly entityUpdateMethod: (entity: object)=>Observable<boolean>;
  // public readonly entityInsertMethod: (entity: object)=>Observable<boolean> = null;
  // public readonly entityDeleteMethod: (entity: object)=>Observable<boolean> = null;

  // public extractIdentityFrom(entity: object): object {
  //   EntitySchemaService.findEntryWithMatchingIdentity
  //   if (this.entitySchema) {
  //     let iFound = this.entitySchema.indices.findIndex(
  //       (itm, idx, arr) => this.entitySchema.primaryKeyIndexName == itm.name,
  //     )
  //     let pkFieldNames = this.entitySchema.indices[iFound].memberFieldNames
  //     let newObj = {}
  //     for (var pkFieldName of pkFieldNames) {
  //       if (!entity[pkFieldName]) {
  //         console.error("Entity does not have the required key property '" + pkFieldName + "'")
  //         newObj[pkFieldName] = null
  //       } else {
  //         newObj[pkFieldName] = entity[pkFieldName]
  //       }
  //     }
  //     return newObj
  //   } else {
  //     return entity
  //   }
  // }

  // private pickEntityByIdentityOf(entity: object): object {
  //   this.reload()
  //   let identityToSerach = JSON.stringify(this.extractIdentityFrom(entity))
  //   for (var record of this.records) {
  //     if (JSON.stringify(this.extractIdentityFrom(record)) == identityToSerach) {
  //       return record
  //     }
  //   }
  //   return null
  // }

  // public containsIdentityOf(entity: object): Observable<boolean>{
  //    let found = this.pickEntityByIdentityOf(entity);
  //     if(found){
  //         console.warn(entity);
  //         return new BehaviorSubject<boolean>(true);
  //     }
  //     else{
  //         console.info(entity);
  //         return new BehaviorSubject<boolean>(false);
  //     }
  // }

  // Only for this datasource
  public setAllRecords(records: object[]) {
    this.records = records
    this.persist()
  }

  private persist() {
    localStorage.setItem('datastore_' + this.dataSourceUid, JSON.stringify(this.records))
  }

  // public getRecords(): Observable<object[]>{
  //     this.reload();
  //     return new BehaviorSubject<object[]>(this.records);
  // }

  // public getRecord(identityFields: object): Observable<object> {
  //   let foundEntity = this.pickEntityByIdentityOf(identityFields)
  //   console.warn('foundeentity:')
  //   console.warn(foundEntity)
  //   return from([foundEntity])
  // }
}
