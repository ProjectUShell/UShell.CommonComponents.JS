/*
 * What a standard module says about itself. The descriptions are the single source for the docs, the
 * checks at runtime and the property editor of the designer, so they are plain data (except `component`).
 */
import React from 'react'
import { IWidget } from 'ushell-modulebase'
import { parseReportValue } from '../components/report/reportEvaluation'

/**
 * Type of a parameter; decides the editor in the designer:
 * 'entity' (name of an entity), 'field' / 'fields' (names of its fields), 'layout' (LayoutDescriptionRoot),
 * 'filter' (LogicalExpression), 'sorting' ([{ key, descending }]), 'values' ({ field: value }),
 * 'recordKey' (key of a record), 'numbers' (list of numbers), 'texts' (list of texts), 'service' (name of an entry in `services`), 'command' (`uniqueCommandKey`), 'url', 'markdown' (one text or a list of lines), 'choices' (several of the choices),
 * 'range' ({ from, to } as numbers), 'object' (one object, described by `items`),
 * 'groups' (field or period like month(OrderDate), also a list), 'aggregates' (count(1), sum(Field), also a list), 'items' (list of objects, described by `items`),
 * 'value' (any value of a field), 'module' (`widgetClass` of a standard module), 'moduleParameters' (parameters of that module)
 */
export type ModuleParameterType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'choice'
  | 'numbers'
  | 'texts'
  | 'service'
  | 'command'
  | 'url'
  | 'markdown'
  | 'entity'
  | 'field'
  | 'fields'
  | 'layout'
  | 'filter'
  | 'sorting'
  | 'values'
  | 'recordKey'
  | 'choices'
  | 'range'
  | 'items'
  | 'object'
  | 'groups'
  | 'aggregates'
  | 'value'
  | 'module'
  | 'moduleParameters'

export interface ModuleParameter {
  /** field of the unit of work (`unitOfWorkDefaults` of the use case) */
  name: string
  title: string
  type: ModuleParameterType
  description: string
  required?: boolean
  /** value that is used when the parameter is missing */
  default?: unknown
  /** for the types 'choice' and 'choices' */
  choices?: { value: string | number; label: string }[]
  /** for the types 'items' and 'object': the fields (of each entry) */
  items?: ModuleParameter[]
  /** for type 'field': the parameter with the field whose referenced entity has this one */
  fieldOf?: string
  /** other names that are accepted as well (older descriptions) */
  aliases?: string[]
  /** group in the property editor */
  group?: 'Data' | 'Display' | 'Behavior'
  /** set per opened tab (by a command), rarely in the use case itself */
  perInstance?: boolean
}

export interface ModuleEvent {
  /** key below `events` in the unit of work */
  name: string
  title: string
  description: string
  /** values a command can use with `commandArgs://<name>` */
  args: { name: string; description: string }[]
  /** may also be a map { entity name: command key } because records of several entities occur */
  perEntity?: boolean
}

/** a value the module writes to the unit of work; commands read it with `unitOfWork://<name>` */
export interface ModuleOutput {
  name: string
  title: string
  description: string
}

export interface StandardModule {
  /** `widgetClass` of the use case (upper and lower case do not matter) */
  widgetClass: string
  /** older names of the same module */
  aliases?: string[]
  title: string
  description: string
  category: 'Records' | 'Planning' | 'Analysis' | 'Assistants' | 'Documents' | 'Content'
  /** name of the icon set */
  icon: string
  parameters: ModuleParameter[]
  events: ModuleEvent[]
  outputs: ModuleOutput[]
  component: React.FC<{ widget: IWidget }>
}

export interface ModuleProblem {
  parameter: string
  message: string
}

/** the value of a parameter: by its name, by an alias, otherwise the default */
export function parameterValue(parameter: ModuleParameter, unitOfWork: any): any {
  for (const name of [parameter.name, ...(parameter.aliases ?? [])]) {
    const value: any = unitOfWork?.[name]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return parameter.default
}

/** all parameters as object, with aliases and defaults resolved */
export function resolveParameters<T = any>(parameters: ModuleParameter[], unitOfWork: any): T {
  const result: any = {}
  parameters.forEach((p) => (result[p.name] = parameterValue(p, unitOfWork)))
  return result as T
}

const isObject = (v: unknown): boolean => !!v && typeof v == 'object' && !Array.isArray(v)
const isListOf = (v: unknown, type: string): boolean =>
  Array.isArray(v) && v.every((x) => typeof x == type)

/** what the value should be; undefined when it fits */
function expected(p: ModuleParameter, value: unknown): string | undefined {
  switch (p.type) {
    case 'text':
    case 'entity':
    case 'service':
    case 'command':
    case 'url':
    case 'module':
    case 'field':
      return typeof value == 'string' ? undefined : 'a text'
    case 'number':
      return typeof value == 'number' ? undefined : 'a number'
    case 'boolean':
      return typeof value == 'boolean' ? undefined : 'true or false'
    case 'numbers':
      return isListOf(value, 'number') ? undefined : 'a list of numbers'
    case 'markdown':
      return typeof value == 'string' || isListOf(value, 'string')
        ? undefined
        : 'a text or a list of lines'
    case 'texts':
      return isListOf(value, 'string') ? undefined : 'a list of texts'
    case 'fields':
      return isListOf(value, 'string') ? undefined : 'a list of field names'
    case 'choice':
      return p.choices?.some((c) => c.value === value)
        ? undefined
        : 'one of ' + (p.choices ?? []).map((c) => c.value).join(', ')
    case 'choices':
      return Array.isArray(value) &&
        value.length > 0 &&
        value.every((v) => p.choices?.some((c) => c.value === v))
        ? undefined
        : 'a list with some of ' + (p.choices ?? []).map((c) => c.value).join(', ')
    case 'range':
      return typeof (value as any)?.from == 'number' && typeof (value as any)?.to == 'number'
        ? undefined
        : '{ from, to } with numbers'
    case 'items':
      return Array.isArray(value) && value.every(isObject) ? undefined : 'a list of objects'
    case 'sorting':
      return Array.isArray(value) && value.every((s: any) => typeof s?.key == 'string')
        ? undefined
        : 'a list of { key, descending }'
    case 'groups':
      return typeof value == 'string' || isListOf(value, 'string')
        ? undefined
        : 'a field or a list of fields'
    case 'aggregates':
      return (typeof value == 'string' || isListOf(value, 'string')) &&
        ([] as any[]).concat(value).every((v) => !!parseReportValue(v))
        ? undefined
        : 'count(1), sum(Field), avg(Field), min(Field), max(Field) or a list of them'
    case 'layout':
    case 'filter':
    case 'object':
    case 'values':
    case 'moduleParameters':
      return isObject(value) ? undefined : 'an object'
    default:
      return undefined
  }
}

/** missing and wrong parameters of a unit of work (for the module itself and for the designer) */
export function checkParameters(parameters: ModuleParameter[], unitOfWork: any): ModuleProblem[] {
  const problems: ModuleProblem[] = []
  parameters.forEach((p) => {
    const value: unknown = parameterValue(p, unitOfWork)
    if (value === undefined || value === null) {
      if (p.required) problems.push({ parameter: p.name, message: `'${p.name}' is missing.` })
      return
    }
    const type: string | undefined = expected(p, value)
    if (type) problems.push({ parameter: p.name, message: `'${p.name}' has to be ${type}.` })
    else if (p.type == 'object' && p.items)
      checkParameters(p.items, value).forEach((problem) =>
        problems.push({
          parameter: `${p.name}.${problem.parameter}`,
          message: `${p.name}: ${problem.message}`,
        }),
      )
    else if (p.type == 'items' && p.items)
      (value as any[]).forEach((entry, i) =>
        checkParameters(p.items!, entry).forEach((problem) =>
          problems.push({
            parameter: `${p.name}.${i}.${problem.parameter}`,
            message: `${p.name}, entry ${i + 1}: ${problem.message}`,
          }),
        ),
      )
  })
  return problems
}
