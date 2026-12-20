import { EntitySchema } from 'fusefx-modeldescription'
import {
  LogicalExpression,
  PagingParams,
  SortingField,
  PaginatedList,
} from 'fusefx-repositorycontract'
import { IDataSource, IDataSourceCapabilities } from 'ushell-modulebase'
import { FuseDataStore } from './FuseDataStore'
import { EntitySchemaService } from './EntitySchemaService'
import {
  evaluateDeleteResult,
  getPagingArgs,
  countFilter,
  unwrapReturn,
  sortedByArg,
  mapCapabilities,
} from './FuseDataSourceHelpers'

export class FuseDataSourceRoute implements IDataSource {
  private url: string

  constructor(url: string, entitySchema: EntitySchema, dataStore: FuseDataStore) {
    this.url = url
    this.entitySchema = entitySchema
    this.dataSourceUid = `${this.url}_${this.entitySchema?.name}`
    this.dataStore = dataStore
  }

  dataSourceUid = ''
  dataStore: FuseDataStore
  entitySchema?: EntitySchema | undefined
  entityFactoryMethod(): any {
    return EntitySchemaService.createNewEntity(this.entitySchema!)
  }
  entityUpdateMethod(entity: any[]): Promise<boolean> {
    return this.dataStore
      .post(
        this.url + `${this.entitySchema!.name}/AddOrUpdateEntity`,
        {
          entity: entity,
        },
        this.entitySchema!,
      )
      .then((r) => {
        if (r.fault) {
          console.error('AddOrUpdate failed', { entity: entity, fault: r.fault })
          throw r.fault //TODO => fault in signature of IDataSource?
        }
        return r.return
      })
  }
  entityInsertMethod(entity: any[]): Promise<boolean> {
    return this.dataStore
      .post(
        this.url + `${this.entitySchema!.name}/AddOrUpdateEntity`,
        {
          entity: entity,
        },
        this.entitySchema!,
      )
      .then((r) => {
        if (r.fault) {
          console.error('AddOrUpdate failed', { entity: entity, fault: r.fault })
          // like entityUpdateMethod: a failed insert must not look like a success
          throw r.fault
        }
        return r.return
      })
  }
  entityDeleteMethod(entities: any[]): Promise<boolean> {
    const idsToDelete: any[] = entities.map((e) =>
      EntitySchemaService.getPrimaryKey(this.entitySchema!, e),
    )
    return this.dataStore
      .post(this.url + `${this.entitySchema!.name}/TryDeleteEntities`, {
        keysToDelete: idsToDelete,
      })
      .then((r) => evaluateDeleteResult(r, idsToDelete))
  }
  extractIdentityFrom(entity: object): object {
    throw new Error('Method not implemented.')
  }
  containsIdentityOf(entity: object): Promise<boolean> {
    throw new Error('Method not implemented.')
  }
  getRecords(
    filter?: LogicalExpression | undefined,
    pagingParams?: PagingParams | undefined,
    sortingParams?: SortingField[] | undefined,
  ): Promise<PaginatedList> {
    return this.dataStore
      .post(
        this.url + `${this.entitySchema!.name}/GetEntities`,
        {
          filter: filter,
          limit: pagingParams?.pageSize,
          skip: pagingParams ? (pagingParams?.pageNumber - 1) * pagingParams?.pageSize : 0,
          sortedBy: sortingParams?.map((sp) => (sp.descending ? '^' + sp.fieldName : sp.fieldName)),
        },
        this.entitySchema!,
      )
      .then((r) => {
        return this.dataStore
          .post(this.url + `${this.entitySchema!.name}/Count`, { filter: countFilter(filter) })
          .then((c) => {
            return { page: r.return, total: c.return }
          })
      })
  }
  getRecord(identityFields: object): Promise<object> {
    const filter: LogicalExpression = EntitySchemaService.getPrimaryKeyExpression(
      this.entitySchema!,
      identityFields,
    )
    return this.getRecords(filter).then((r) => {
      if (r.total == 0 || !r.page || r.page.length == 0) {
        return null as any
      }
      return r.page[0]
    })
  }
  getEntityRefs(
    filter?: LogicalExpression | undefined,
    pagingParams?: PagingParams | undefined,
    sortingParams?: SortingField[] | undefined,
  ): Promise<PaginatedList> {
    return this.dataStore
      .post(
        this.url + `${this.entitySchema!.name}/GetEntityRefs`,
        {
          filter: filter,
          ...getPagingArgs(pagingParams),
          sortedBy: sortingParams?.map((sp) => (sp.descending ? '^' + sp.fieldName : sp.fieldName)),
        },
        this.entitySchema!,
      )
      .then((r) => {
        const page: any[] = r?.return ?? []
        if (!getPagingArgs(pagingParams).limit) {
          // no paging: the answer contains all matching refs
          return { page: page, total: page.length }
        }
        return this.dataStore
          .post(this.url + `${this.entitySchema!.name}/Count`, { filter: countFilter(filter) })
          .then((c) => {
            return { page: page, total: c.return }
          })
      })
  }

  // ---------------------------------------------------------------- optional members (ModuleBase 1.1)

  /** number of records matching the filter (FUSE-fx `Count`) */
  count(filter?: LogicalExpression): Promise<number> {
    return this.dataStore
      .post(this.url + `${this.entitySchema!.name}/Count`, { filter: countFilter(filter) })
      .then((r) => Number(unwrapReturn(r, 'Count') ?? 0))
  }

  /** FUSE-fx `MassupdateByKeys`: the same values in several records (needs `supportsMassupdate`) */
  massupdateByKeys(keys: any[], fields: { [fieldName: string]: any }): Promise<any[]> {
    return this.dataStore
      .post(this.url + `${this.entitySchema!.name}/MassupdateByKeys`, {
        keysToUpdate: keys,
        fields: fields,
      })
      .then((r) => unwrapReturn<any[]>(r, 'MassupdateByKeys') ?? [])
  }

  /** FUSE-fx `Massupdate`: the same values in all records matching the filter */
  massupdate(filter: LogicalExpression, fields: { [fieldName: string]: any }): Promise<any[]> {
    return this.dataStore
      .post(this.url + `${this.entitySchema!.name}/Massupdate`, {
        filter: countFilter(filter),
        fields: fields,
      })
      .then((r) => unwrapReturn<any[]>(r, 'Massupdate') ?? [])
  }

  private capabilities?: Promise<IDataSourceCapabilities>
  /** FUSE-fx `GetCapabilities` (asked once per data source; unknown if the backend fails) */
  getCapabilities(): Promise<IDataSourceCapabilities> {
    if (!this.capabilities) {
      this.capabilities = this.dataStore
        .post(this.url + `${this.entitySchema!.name}/GetCapabilities`, {})
        .then((r) => mapCapabilities(unwrapReturn(r, 'GetCapabilities')))
        .catch(() => ({}))
    }
    return this.capabilities
  }

  /** free text search of the backend (FUSE-fx `GetEntitiesBySearchExpression`) */
  getRecordsBySearchExpression(
    searchExpression: string,
    pagingParams?: PagingParams,
    sortingParams?: SortingField[],
  ): Promise<PaginatedList> {
    const name: string = this.entitySchema!.name
    return Promise.all([
      this.dataStore.post(
        this.url + `${name}/GetEntitiesBySearchExpression`,
        { searchExpression, sortedBy: sortedByArg(sortingParams), ...getPagingArgs(pagingParams) },
        this.entitySchema!,
      ),
      this.dataStore.post(this.url + `${name}/CountBySearchExpression`, { searchExpression }),
    ]).then(([r, c]) => ({
      page: unwrapReturn<any[]>(r, 'GetEntitiesBySearchExpression') ?? [],
      total: Number(unwrapReturn(c, 'CountBySearchExpression') ?? 0),
    }))
  }
}
