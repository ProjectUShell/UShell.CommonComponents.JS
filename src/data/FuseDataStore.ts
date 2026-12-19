import { IDataSource, IDataStore, IDataSourceManagerBase } from 'ushell-modulebase'
import { SchemaRoot, EntitySchema } from 'fusefx-modeldescription'
import { FuseDataSourceBody } from './FuseDataSourceBody'
import { FuseDataSourceRoute } from './FuseDataSourceRoute'
import { FuseDataSourceMethod } from './FuseDataSourceMethod'
import { lowerFirstLetter } from '../utils/StringUtils'
import { FieldOperators, LegacyEqualOperator } from './FieldOperators'
import { LogicalExpression } from 'fusefx-repositorycontract'

/**
 * Thrown by FuseDataStore when a backend call fails (HTTP error or UJMW fault), so callers
 * (e.g. react-query) end up in their error state instead of working with an undefined result.
 */
export class FuseRequestError extends Error {
  constructor(
    public readonly url: string,
    public readonly status: number,
    public readonly backendMessage: string,
  ) {
    super(`FUSE request failed (${status}) '${url}': ${backendMessage}`)
    this.name = 'FuseRequestError'
  }
}

/**
 * Thrown by FuseDataStore.init() / getSchemaRoot() when no SchemaRoot is available.
 * `cause` holds the original error (e.g. a FuseRequestError with status and backend message).
 */
export class SchemaRootLoadError extends Error {
  public readonly cause: any
  public readonly status: number | undefined
  constructor(
    public readonly url: string,
    message: string,
    cause?: any,
  ) {
    super(`Loading the SchemaRoot from '${url}' failed: ${message}`)
    this.name = 'SchemaRootLoadError'
    this.cause = cause
    this.status = cause instanceof FuseRequestError ? cause.status : undefined
  }
  /** for consumers that compared the old string error */
  toString(): string {
    return this.message
  }
}

function extractFaultMessage(contentString: string): string {
  if (!contentString) return ''
  try {
    const parsed: any = JSON.parse(contentString)
    if (parsed && typeof parsed.fault === 'string') return parsed.fault
    if (parsed && typeof parsed.title === 'string') return parsed.title
  } catch (e) {
    // not JSON
  }
  return contentString.length > 500 ? contentString.substring(0, 500) + '...' : contentString
}

/** returns a copy of the filter with legacy operators replaced by their FUSE contract equivalent */
export function normalizeFilterForBackend(filter: LogicalExpression): LogicalExpression {
  if (!filter) return filter
  return {
    ...filter,
    predicates: (filter.predicates || []).map((p) =>
      p.operator === LegacyEqualOperator ? { ...p, operator: FieldOperators.Equal } : p,
    ),
    subTree: (filter.subTree || []).map((t) => normalizeFilterForBackend(t)),
  }
}

export class FuseDataStore implements IDataStore, IDataSourceManagerBase {
  /**
   * Token provider shared by ALL FuseDataStore instances (legacy, global).
   * Prefer the per-instance provider (`setTokenProvider` / constructor argument `getToken`),
   * which takes precedence over this one.
   * The returned value is sent as 'Authorization' header; null/undefined/'' (or 'Bearer null')
   * sends no header.
   */
  public static getTokenMethod: ((tokenSourceUid: string) => string) | null = null

  private _GetToken: ((tokenSourceUid: string) => string | null | undefined) | null = null

  /**
   * Sets a token provider for this store only (takes precedence over the static
   * `FuseDataStore.getTokenMethod`). Pass null to fall back to the static one.
   */
  public setTokenProvider(
    getToken: ((tokenSourceUid: string) => string | null | undefined) | null,
  ): void {
    this._GetToken = getToken
  }

  private getAuthorizationHeader(): string | null {
    const getToken = this._GetToken ?? FuseDataStore.getTokenMethod
    if (!getToken) return null
    const token: any = getToken(this._TokenSourceUid)
    if (token === null || token === undefined) return null
    const tokenString: string = String(token).trim()
    if (tokenString == '' || tokenString == 'null' || tokenString == 'undefined') return null
    if (/^bearer\s+(null|undefined)?$/i.test(tokenString)) return null
    return tokenString
  }

  safeParseJson(jsonString: string, entitySchema: EntitySchema) {
    if (!jsonString || jsonString.trim() == '') return null
    let longFields = entitySchema.fields
      .filter((f) => ['int64', 'long'].includes(f.type.toLocaleLowerCase()))
      .map((f) => f.name)

    if (longFields.length == 0) {
      return JSON.parse(jsonString)
    }
    longFields.forEach((longField) => {
      const longFieldLower = lowerFirstLetter(longField)
      if (longFields.indexOf(longFieldLower) == -1) {
        longFields.push(longFieldLower)
      }
      if (longFields.indexOf(longFieldLower.toUpperCase()) == -1) {
        longFields.push(longFieldLower.toUpperCase())
      }
    })

    // Escape special regex characters in field names
    const escapedFields = longFields.map((field) => field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

    // Create a regex pattern that matches any of the specified fields followed by an integer
    // (negative values included; not followed by a fraction/exponent, which would not be an int64)
    const fieldPattern = escapedFields.join('|')
    const int64Regex = new RegExp(`("(${fieldPattern})"\\s*:\\s*)(-?\\d+)(?![\\d.eE])`, 'g')

    // Replace values of these fields with string versions by adding quotes around the numbers
    const safeJsonString = jsonString.replace(int64Regex, '$1"$3"')

    // Parse the modified JSON string
    return JSON.parse(safeJsonString)
  }

  public async post(
    url: string,
    bodyParams: any = null,
    entitySchema: EntitySchema | null = null,
  ): Promise<any> {
    const headers: any = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    }
    const authorizationHeader: string | null = this.getAuthorizationHeader()
    if (authorizationHeader) {
      headers['Authorization'] = authorizationHeader
    }
    // never mutate the caller's object (it may be reused, e.g. as react-query key)
    bodyParams = bodyParams ? { ...bodyParams } : bodyParams
    if (this._GetAdditionalBodyArgs) {
      if (!bodyParams) {
        bodyParams = {}
      }
      const additionalBodyArgs: any = this._GetAdditionalBodyArgs()
      for (let additionalKey in additionalBodyArgs) {
        bodyParams[additionalKey] = additionalBodyArgs[additionalKey]
      }
    }
    if (this._GetAdditionalHeaderArgs) {
      const additionalHeaderArgs: any = this._GetAdditionalHeaderArgs()
      for (let additionalKey in additionalHeaderArgs) {
        headers[additionalKey] = JSON.stringify(additionalHeaderArgs[additionalKey])
      }
    }
    if (bodyParams && bodyParams.filter) {
      bodyParams.filter = normalizeFilterForBackend(bodyParams.filter)
    }
    const rawResponse = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: bodyParams ? JSON.stringify(bodyParams) : null,
    })
    const contentString: string = await rawResponse.text()
    if (!rawResponse.ok) {
      throw new FuseRequestError(url, rawResponse.status, extractFaultMessage(contentString))
    }
    const content: any = entitySchema
      ? this.safeParseJson(contentString, entitySchema)
      : contentString
        ? JSON.parse(contentString)
        : null
    if (content && typeof content.fault === 'string' && content.fault) {
      // UJMW reports exceptions of the service method as 'fault'
      throw new FuseRequestError(url, rawResponse.status, content.fault)
    }
    return content
  }

  private _Url: string
  private _EntitySchemaUrl: string
  private _SchemaRoot: SchemaRoot | null = null
  private _RoutePattern: 'body' | 'route' | 'method' = 'body'
  private _TokenSourceUid = ''
  private _GetAdditionalBodyArgs: (() => any) | null = null
  private _GetSchemaRootMethod: string | null = null
  private _GetAdditionalHeaderArgs: (() => any) | null = null

  constructor(
    url: string,
    routePattern: 'body' | 'route' | 'method',
    entitySchemaUrl?: string,
    tokenSourceUid?: string,
    getAdditionalBodyArgs?: () => any,
    getSchemaRootMethod?: any,
    getAdditionalHeaderArgs?: () => any,
    getToken?: (tokenSourceUid: string) => string | null | undefined,
  ) {
    this._Url = url
    this._EntitySchemaUrl = entitySchemaUrl ? entitySchemaUrl : url
    this._RoutePattern = routePattern
    this._TokenSourceUid = tokenSourceUid ? tokenSourceUid : ''
    this._GetAdditionalBodyArgs = getAdditionalBodyArgs ? getAdditionalBodyArgs : null
    this._GetSchemaRootMethod = getSchemaRootMethod ? getSchemaRootMethod : null
    this._GetAdditionalHeaderArgs = getAdditionalHeaderArgs ? getAdditionalHeaderArgs : null
    this._GetToken = getToken ? getToken : null
  }

  init(): Promise<void> {
    const gsr: string = this._GetSchemaRootMethod ? this._GetSchemaRootMethod : 'GetSchemaRoot'
    const url: string = this._EntitySchemaUrl + gsr
    return this.post(url).then(
      (r) => {
        const sr: SchemaRoot | null = r ? r.return : null
        if (!sr) {
          throw new SchemaRootLoadError(url, 'no SchemaRoot returned')
        }
        this._SchemaRoot = sr
      },
      (e: any) => {
        throw new SchemaRootLoadError(url, e?.message ?? String(e), e)
      },
    )
  }

  getSchemaRoot(): SchemaRoot {
    if (this._SchemaRoot) {
      return this._SchemaRoot
    }
    throw new SchemaRootLoadError(
      this._EntitySchemaUrl,
      'no SchemaRoot (init() not called or failed)',
    )
  }

  tryGetDataSource(enityName: string): IDataSource | null {
    const es: EntitySchema | undefined = this.getSchemaRoot().entities.find(
      (e) => e.name == enityName,
    )
    if (!es) {
      return null
    }
    switch (this._RoutePattern) {
      case 'body':
        return new FuseDataSourceBody(this._Url, es, this)
      case 'route':
        return new FuseDataSourceRoute(this._Url, es, this)
      case 'method':
        return new FuseDataSourceMethod(this._Url, es, this)
    }
  }
}
