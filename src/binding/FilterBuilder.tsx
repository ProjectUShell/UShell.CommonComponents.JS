import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import Button from '../controls/Button'
import IconButton from '../controls/IconButton'
import Select from '../controls/Select'
import TextInput from '../controls/TextInput'
import NumberInput from '../controls/NumberInput'
import DateInput from '../controls/DateInput'
import Checkbox from '../controls/Checkbox'
import { ControlSize, cx } from '../controls/controlStyles'
import {
  FilterCondition,
  FilterField,
  FilterGroup,
  countConditions,
  countIncomplete,
  expressionToFilterGroup,
  filterGroupToExpression,
  isValuelessOperator,
  newCondition,
  newGroup,
  operatorsOf,
} from './filterModel'
import { LookupOption } from './lookupOptions'

export interface FilterBuilderProps {
  /** the fields that can be filtered (see `filterFieldsOf` for schema columns) */
  fields: FilterField[]
  /** the expression (controlled); changes of the tree are reported through onChange */
  value?: LogicalExpression | null
  defaultValue?: LogicalExpression | null
  /**
   * the expression of all complete conditions (null: no condition); `incomplete` counts the
   * conditions that are still missing a field, operator or value
   */
  onChange?: (
    expression: LogicalExpression | null,
    state: { incomplete: number; conditions: number },
  ) => void
  /** options of lookup fields for a search text (e.g. `lookupOptionsLoader(manager, entityName)`) */
  loadLookupOptions?: (field: FilterField, search: string) => Promise<LookupOption[]>
  /** deepest nesting of groups (1 = no sub groups, default 3) */
  maxDepth?: number
  /** offers "not" for groups (default true) */
  allowNegation?: boolean
  size?: ControlSize
  disabled?: boolean
  locale?: string
  'aria-label'?: string
  className?: string
}

const PlusIcon = () => (
  <svg
    viewBox='0 0 16 16'
    className='h-3.5 w-3.5'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.8'
    aria-hidden='true'
  >
    <path d='M8 3v10M3 8h10' strokeLinecap='round' />
  </svg>
)
const RemoveIcon = () => (
  <svg
    viewBox='0 0 16 16'
    className='h-3.5 w-3.5'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.6'
    aria-hidden='true'
  >
    <path
      d='M3 4.5h10M6.5 4.5V3h3v1.5M5 4.5l.6 8.5h4.8l.6-8.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
)

/** replaces an item anywhere in the tree (immutable) */
function updateTree(
  group: FilterGroup,
  id: string,
  fn: (item: FilterCondition | FilterGroup) => FilterCondition | FilterGroup | null,
): FilterGroup {
  if (group.id == id) return (fn(group) as FilterGroup) ?? group
  const items: (FilterCondition | FilterGroup)[] = []
  group.items.forEach((item) => {
    if (item.id == id) {
      const next = fn(item)
      if (next) items.push(next)
    } else items.push(item.type == 'group' ? updateTree(item, id, fn) : item)
  })
  return { ...group, items }
}

// ------------------------------------------------------------------ value editors

const LookupValue: React.FC<{
  field: FilterField
  value: unknown
  multiple: boolean
  onChange: (v: unknown) => void
  load?: (field: FilterField, search: string) => Promise<LookupOption[]>
  size: ControlSize
  disabled?: boolean
  label: string
}> = ({ field, value, multiple, onChange, load, size, disabled, label }) => {
  const [options, setOptions] = useState<LookupOption[]>([])
  // labels of selected keys survive a new search result
  const [known, setKnown] = useState<LookupOption[]>([])
  const [loading, setLoading] = useState(false)
  const request = useRef(0)
  const search = useCallback(
    (text: string) => {
      if (!load) return
      const id: number = ++request.current
      setLoading(true)
      load(field, text)
        .then((o) => {
          if (id != request.current) return
          setOptions(o)
          setKnown((k) => [...k, ...o.filter((x) => !k.some((y) => y.value === x.value))])
        })
        .catch(() => id == request.current && setOptions([]))
        .finally(() => id == request.current && setLoading(false))
    },
    [load, field],
  )
  useEffect(() => search(''), [search])
  const selected: unknown[] = Array.isArray(value)
    ? value
    : value === undefined || value === null
      ? []
      : [value]
  const all: LookupOption[] = [
    ...options,
    ...known.filter(
      (k) => selected.some((s) => s === k.value) && !options.some((o) => o.value === k.value),
    ),
    ...selected
      .filter((s) => !options.some((o) => o.value === s) && !known.some((k) => k.value === s))
      .map((s) => ({ value: s, label: String(s) })),
  ]
  const common = {
    'aria-label': label,
    options: all.map((o) => ({ value: o.value, label: o.label })),
    onSearchChange: search,
    filterLocally: false,
    loading,
    searchable: true,
    size,
    disabled,
    placeholder: 'Search …',
    className: 'min-w-48 flex-1',
  }
  return multiple ? (
    <Select<any> multiple {...common} value={selected as any[]} onChange={(v) => onChange(v)} />
  ) : (
    <Select<any> {...common} value={selected[0] ?? null} onChange={(v) => onChange(v)} />
  )
}

const ValueEditor: React.FC<{
  field: FilterField
  condition: FilterCondition
  onChange: (v: unknown) => void
  load?: (field: FilterField, search: string) => Promise<LookupOption[]>
  size: ControlSize
  disabled?: boolean
  locale?: string
}> = ({ field, condition, onChange, load, size, disabled, locale }) => {
  const label: string = `${field.label} value`
  const multiple: boolean = condition.operator == 'in'
  const value: unknown = condition.value
  switch (field.kind) {
    case 'number':
      return (
        <NumberInput
          aria-label={label}
          size={size}
          disabled={disabled}
          locale={locale}
          value={typeof value == 'number' ? value : null}
          onChange={(v) => onChange(v)}
          className='min-w-32 flex-1'
        />
      )
    case 'date':
    case 'datetime':
      return (
        <DateInput
          aria-label={label}
          size={size}
          type={field.kind == 'date' ? 'date' : 'datetime-local'}
          value={typeof value == 'string' ? value : null}
          onChange={(v) => onChange(v)}
          className='min-w-40 flex-1'
        />
      )
    case 'lookup':
      return (
        <LookupValue
          field={field}
          value={value}
          multiple={multiple}
          onChange={onChange}
          load={load}
          size={size}
          disabled={disabled}
          label={label}
        />
      )
    case 'boolean':
    case 'choice': {
      const options = (
        field.choices ??
        (field.kind == 'boolean'
          ? [
              { value: true, label: 'Yes' },
              { value: false, label: 'No' },
            ]
          : [])
      ).map((c) => ({ value: c.value, label: c.label }))
      return multiple ? (
        <Select<any>
          multiple
          aria-label={label}
          size={size}
          disabled={disabled}
          options={options}
          value={
            Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
          }
          onChange={(v) => onChange(v)}
          className='min-w-48 flex-1'
        />
      ) : (
        <Select<any>
          aria-label={label}
          size={size}
          disabled={disabled}
          options={options}
          value={Array.isArray(value) ? (value[0] ?? null) : (value ?? null)}
          onChange={(v) => onChange(v)}
          className='min-w-40 flex-1'
        />
      )
    }
    default:
      return (
        <TextInput
          aria-label={label}
          size={size}
          disabled={disabled}
          value={
            typeof value == 'string'
              ? value
              : value === undefined || value === null
                ? ''
                : String(value)
          }
          onChange={(v) => onChange(v)}
          className='min-w-40 flex-1'
        />
      )
  }
}

// ------------------------------------------------------------------ rows and groups

interface Ctx {
  fields: FilterField[]
  update: (
    id: string,
    fn: (item: FilterCondition | FilterGroup) => FilterCondition | FilterGroup | null,
  ) => void
  load?: (field: FilterField, search: string) => Promise<LookupOption[]>
  maxDepth: number
  allowNegation: boolean
  size: ControlSize
  disabled?: boolean
  locale?: string
}

const ConditionRow: React.FC<{ condition: FilterCondition; ctx: Ctx; index: number }> = ({
  condition,
  ctx,
  index,
}) => {
  const field: FilterField | undefined = ctx.fields.find((f) => f.name == condition.field)
  const operators = field ? operatorsOf(field.kind, field.required) : []
  const n: number = index + 1
  return (
    <div
      className='flex min-w-0 flex-1 flex-wrap items-center gap-2'
      role='group'
      aria-label={`Condition ${n}`}
    >
      <Select<string>
        aria-label={`Field of condition ${n}`}
        size={ctx.size}
        disabled={ctx.disabled}
        searchable={ctx.fields.length > 8}
        placeholder='Field'
        options={ctx.fields.map((f) => ({ value: f.name, label: f.label }))}
        value={condition.field ?? null}
        onChange={(name) => {
          const next: FilterField | undefined = ctx.fields.find((f) => f.name == name)
          ctx.update(condition.id, () => ({
            ...condition,
            field: name ?? undefined,
            // a new field: its first operator, no value (the type may differ)
            operator: next ? operatorsOf(next.kind, next.required)[0].value : undefined,
            value: undefined,
          }))
        }}
        className='w-44 shrink-0'
      />
      <Select<string>
        aria-label={`Operator of condition ${n}`}
        size={ctx.size}
        disabled={ctx.disabled || !field}
        placeholder='Operator'
        options={operators.map((o) => ({ value: o.value, label: o.label }))}
        value={condition.operator ?? null}
        onChange={(op) =>
          ctx.update(condition.id, () => {
            let value: unknown = condition.value
            // switching between one value and a list keeps what fits
            if (op == 'in' && value !== undefined && value !== null && !Array.isArray(value))
              value = [value]
            if (op != 'in' && Array.isArray(value)) value = value[0]
            if (isValuelessOperator(op as any)) value = undefined
            return { ...condition, operator: (op ?? undefined) as any, value }
          })
        }
        className='w-36 shrink-0'
      />
      {field && condition.operator && !isValuelessOperator(condition.operator) && (
        <ValueEditor
          field={field}
          condition={condition}
          onChange={(v) =>
            ctx.update(condition.id, (c) => ({ ...(c as FilterCondition), value: v }))
          }
          load={ctx.load}
          size={ctx.size}
          disabled={ctx.disabled}
          locale={ctx.locale}
        />
      )}
    </div>
  )
}

const Connector: React.FC<{ index: number; matchAll: boolean }> = ({ index, matchAll }) => (
  <span
    className='w-12 shrink-0 pt-1.5 text-right text-xs font-medium uppercase text-fg-muted'
    aria-hidden='true'
  >
    {index == 0 ? 'where' : matchAll ? 'and' : 'or'}
  </span>
)

const GroupBox: React.FC<{
  group: FilterGroup
  ctx: Ctx
  depth: number
  onRemove?: () => void
  label: string
}> = ({ group, ctx, depth, onRemove, label }) => {
  const setCombination = (matchAll: boolean) => ctx.update(group.id, () => ({ ...group, matchAll }))
  const add = (item: FilterCondition | FilterGroup) =>
    ctx.update(group.id, () => ({ ...group, items: [...group.items, item] }))
  return (
    <div
      role='group'
      aria-label={label}
      className={cx(
        'flex flex-col gap-2 rounded-panel border border-border p-2',
        depth % 2 == 0 ? 'bg-surface' : 'bg-surface-sunken',
      )}
    >
      <div className='flex flex-wrap items-center gap-2'>
        <div
          role='radiogroup'
          aria-label={`Combination of ${label.toLowerCase()}`}
          className='inline-flex rounded-control border border-border p-0.5'
        >
          {[true, false].map((all) => (
            <button
              key={String(all)}
              type='button'
              role='radio'
              aria-checked={group.matchAll == all}
              disabled={ctx.disabled}
              onClick={() => setCombination(all)}
              className={cx(
                'rounded-control px-2 py-0.5 text-xs font-medium outline-none focus-visible:ushell-focus',
                group.matchAll == all
                  ? 'bg-primary text-primary-fg'
                  : 'text-fg-muted hover:bg-hover',
              )}
            >
              {all ? 'All (and)' : 'Any (or)'}
            </button>
          ))}
        </div>
        {ctx.allowNegation && (
          <Checkbox
            label='Not'
            disabled={ctx.disabled}
            checked={group.negate}
            onChange={(c) => ctx.update(group.id, () => ({ ...group, negate: !!c }))}
          />
        )}
        <span className='flex-1' />
        <Button
          size='small'
          variant='subtle'
          icon={<PlusIcon />}
          disabled={ctx.disabled}
          onClick={() => add(newCondition())}
        >
          Condition
        </Button>
        {depth + 1 < ctx.maxDepth && (
          <Button
            size='small'
            variant='subtle'
            icon={<PlusIcon />}
            disabled={ctx.disabled}
            onClick={() => add(newGroup(!group.matchAll, [newCondition()]))}
          >
            Group
          </Button>
        )}
        {onRemove && (
          <IconButton
            size='small'
            variant='subtle'
            label={`Remove ${label.toLowerCase()}`}
            icon={<RemoveIcon />}
            disabled={ctx.disabled}
            onClick={onRemove}
          />
        )}
      </div>
      {group.items.length == 0 && (
        <div className='px-2 py-1 text-sm text-fg-muted'>No conditions - all records.</div>
      )}
      {group.items.map((item, i) => (
        <div key={item.id} className='flex items-start gap-2'>
          <Connector index={i} matchAll={group.matchAll} />
          {item.type == 'group' ? (
            <div className='min-w-0 flex-1'>
              <GroupBox
                group={item}
                ctx={ctx}
                depth={depth + 1}
                label={`Group ${i + 1}`}
                onRemove={() => ctx.update(item.id, () => null)}
              />
            </div>
          ) : (
            <>
              <ConditionRow condition={item} ctx={ctx} index={i} />
              <IconButton
                size={ctx.size}
                variant='subtle'
                label={`Remove condition ${i + 1}`}
                icon={<RemoveIcon />}
                disabled={ctx.disabled}
                onClick={() => ctx.update(item.id, () => null)}
              />
            </>
          )}
        </div>
      ))}
    </div>
  )
}

/**
 * Builds a filter of conditions in nested AND / OR groups (optionally negated) - the result is a
 * FUSE-fx LogicalExpression. Fields, operators and value inputs follow the field kinds: text,
 * number and date comparisons, yes/no, known values, referenced records (lookup with search).
 *
 * @example
 * const fields = filterFieldsOf(columnsFromSchema(entitySchema, { schemaRoot }))
 * <FilterBuilder fields={fields} value={expression} onChange={(e) => setExpression(e)} />
 */
const FilterBuilder: React.FC<FilterBuilderProps> = ({
  fields,
  value,
  defaultValue,
  onChange,
  loadLookupOptions,
  maxDepth = 3,
  allowNegation = true,
  size = 'small',
  disabled,
  locale,
  'aria-label': ariaLabel = 'Filter',
  className,
}) => {
  const [tree, setTree] = useState<FilterGroup>(() => {
    const g: FilterGroup = expressionToFilterGroup(
      value !== undefined ? value : defaultValue,
      fields,
    )
    return g.items.length == 0 ? { ...g, items: [newCondition()] } : g
  })
  const treeRef = useRef<FilterGroup>(tree)
  treeRef.current = tree
  // the last expression this builder reported: a controlled value equal to it is our own echo
  const reported = useRef<string>(JSON.stringify(value ?? defaultValue ?? null))
  useEffect(() => {
    if (value === undefined) return
    const key: string = JSON.stringify(value ?? null)
    if (key == reported.current) return
    reported.current = key
    const g: FilterGroup = expressionToFilterGroup(value, fields)
    setTree(g.items.length == 0 ? { ...g, items: [newCondition()] } : g)
  }, [value])

  const update = useCallback(
    (
      id: string,
      fn: (item: FilterCondition | FilterGroup) => FilterCondition | FilterGroup | null,
    ) => {
      // computed from the ref (not in a state updater): onChange is a side effect
      const next: FilterGroup = updateTree(treeRef.current, id, fn)
      treeRef.current = next
      setTree(next)
      const expression: LogicalExpression | null = filterGroupToExpression(next)
      reported.current = JSON.stringify(expression)
      onChange?.(expression, {
        incomplete: countIncomplete(next),
        conditions: countConditions(next),
      })
    },
    [onChange],
  )

  const ctx: Ctx = useMemo(
    () => ({
      fields,
      update,
      load: loadLookupOptions,
      maxDepth: Math.max(1, maxDepth),
      allowNegation,
      size,
      disabled,
      locale,
    }),
    [fields, update, loadLookupOptions, maxDepth, allowNegation, size, disabled, locale],
  )
  return (
    <div className={cx('flex flex-col gap-2 text-sm', className)}>
      <GroupBox group={tree} ctx={ctx} depth={0} label={ariaLabel} />
    </div>
  )
}

export default FilterBuilder
