import React, { useMemo, useRef } from 'react'
import Icon from '../../../icons/Icon'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import Button from '../../../controls/Button'
import Checkbox from '../../../controls/Checkbox'
import FormField from '../../../controls/FormField'
import IconButton from '../../../controls/IconButton'
import NumberInput from '../../../controls/NumberInput'
import Select, { SelectOption } from '../../../controls/Select'
import TextInput from '../../../controls/TextInput'
import { SchemaColumn } from '../../../binding/schemaColumns'
import { ChartType, ReportChartDefinition } from '../ReportDefinition'
import { AggregateFunction, DATE_PARTS, parseReportValue } from '../reportEvaluation'
import { describeReportKey } from '../ReportUtils'
import { EntityLayout } from '../../../[Move2LayoutDescription]/EntityLayout'
import { LayoutDescriptionRoot } from '../../../[Move2LayoutDescription]/LayoutDescriptionRoot'
import { useReportFields } from '../useReportFields'

const CHART_TYPES: SelectOption<ChartType>[] = [
  { value: 'Table', label: 'Table' },
  { value: 'Bar', label: 'Bars' },
  { value: 'Line', label: 'Line' },
  { value: 'Area', label: 'Area' },
  { value: 'Pie', label: 'Pie' },
  { value: 'Donut', label: 'Donut' },
]
const FUNCTIONS: SelectOption<AggregateFunction>[] = [
  { value: 'count', label: 'Count' },
  { value: 'sum', label: 'Sum' },
  { value: 'avg', label: 'Average' },
  { value: 'min', label: 'Minimum' },
  { value: 'max', label: 'Maximum' },
]

const isNumber = (c: SchemaColumn): boolean =>
  ['integer', 'number', 'decimal', 'currency', 'percent'].includes(c.type ?? '')
const isDate = (c: SchemaColumn): boolean => c.type == 'date' || c.type == 'datetime'

const RemoveIcon = () => <Icon name='x' size='small' />

export interface ReportChartEditorProps {
  entitySchema: EntitySchema
  reportChartDefinition: ReportChartDefinition
  onUpdateDefinition: (updatedDefinition: ReportChartDefinition) => void
  /** relations and known values (labels of the fields) */
  schemaRoot?: SchemaRoot | null
  /** labels and static dropdown entries */
  layout?: EntityLayout | LayoutDescriptionRoot | null
  /** offers periods of date fields for group by, e.g. "Order Date (month)" */
  supportsDateParts?: boolean
}

/** the form of a report: name, chart type, groups, values, sorting */
const ReportChartEditor: React.FC<ReportChartEditorProps> = ({
  entitySchema,
  reportChartDefinition: definition,
  onUpdateDefinition,
  schemaRoot,
  layout,
  supportsDateParts = false,
}) => {
  const { columns, labels } = useReportFields(entitySchema, schemaRoot, layout)
  const groupBy: string[] = definition.groupBy ?? []
  const stackBy: string[] = definition.stackBy ?? []
  const values: string[] = definition.reportValues ?? []

  // the definition prop is never mutated: every change creates a new definition. The latest
  // emitted definition is kept so several changes in the same tick build on each other.
  const latest = useRef<ReportChartDefinition>(definition)
  latest.current = definition
  function update(changes: Partial<ReportChartDefinition>) {
    const next: ReportChartDefinition = { ...latest.current, ...changes }
    // a sorting by something that is no longer in the report is dropped
    const key: string = (next.sortedBy ?? '').replace('^', '')
    const removed: boolean =
      [...groupBy, ...values].includes(key) &&
      ![...(next.groupBy ?? []), ...(next.reportValues ?? [])].includes(key)
    if (removed) next.sortedBy = ''
    latest.current = next
    onUpdateDefinition(next)
  }

  const label = (key: string): string => describeReportKey(key, labels)
  /** keeps stored entries that are not in the schema visible, so they can be removed */
  const withStored = (
    options: SelectOption<string>[],
    stored: string[],
  ): SelectOption<string>[] => [
    ...options,
    ...stored
      .filter((s) => !!s && !options.some((o) => o.value == s))
      .map((s) => ({ value: s, label: label(s) })),
  ]
  const groupOptions: SelectOption<string>[] = useMemo(
    () => [
      ...columns.map((c) => ({ value: c.fieldName, label: label(c.fieldName), group: 'Fields' })),
      ...(supportsDateParts
        ? columns.filter(isDate).flatMap((c) =>
            DATE_PARTS.map((part) => {
              const value: string = `${part}(${c.fieldName})`
              return { value, label: label(value), group: 'Periods' }
            }),
          )
        : []),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columns, supportsDateParts],
  )

  const fieldsFor = (fn: AggregateFunction): SchemaColumn[] => {
    if (fn == 'sum' || fn == 'avg')
      return columns.filter((c) => isNumber(c) && !c.lookupEntityName && !c.choices)
    if (fn == 'min' || fn == 'max') return columns.filter((c) => isNumber(c) || isDate(c))
    return columns
  }
  const setValue = (index: number, fn: AggregateFunction, field?: string) => {
    const fields: SchemaColumn[] = fieldsFor(fn)
    const valid: boolean = !!field && fields.some((c) => c.fieldName == field)
    const chosen: string | undefined = valid ? field : fn == 'count' ? '1' : fields[0]?.fieldName
    if (!chosen) return
    update({ reportValues: values.map((v, i) => (i == index ? `${fn}(${chosen})` : v)) })
  }
  /** the next value that is not in the report yet: the count, then sums */
  const nextValue: string | undefined = [
    'count(1)',
    ...fieldsFor('sum').map((c) => `sum(${c.fieldName})`),
    ...fieldsFor('avg').map((c) => `avg(${c.fieldName})`),
  ].find((v) => !values.some((x) => x.toLowerCase() == v.toLowerCase()))

  const sortedBy: string = definition.sortedBy ?? ''
  const sortKey: string = sortedBy.replace('^', '')
  const descending: boolean = sortedBy.startsWith('^')
  const isBar: boolean = definition.type == 'Bar'
  const isPie: boolean = definition.type == 'Pie' || definition.type == 'Donut'

  return (
    <div className='UShell_ReportEditorChart @container w-full'>
      <div className='grid grid-cols-1 gap-3 @md:grid-cols-2'>
        <FormField label='Name' required>
          <TextInput value={definition.name ?? ''} onChange={(name) => update({ name })} />
        </FormField>
        <FormField label='Folder' description='Sub folders with "/"'>
          <TextInput value={definition.folder ?? ''} onChange={(folder) => update({ folder })} />
        </FormField>
        <FormField label='Show as'>
          <Select
            options={CHART_TYPES}
            value={definition.type}
            onChange={(type) => type && update({ type })}
          />
        </FormField>
        {isBar && (
          <FormField label='Direction'>
            <Select
              options={[
                { value: true, label: 'Columns (upright)' },
                { value: false, label: 'Bars (lying)' },
              ]}
              value={!!definition.horizontal}
              onChange={(horizontal) => horizontal !== null && update({ horizontal })}
            />
          </FormField>
        )}
        <FormField label='Group by' className='@md:col-span-2' description='One row or bar each'>
          <Select
            multiple
            options={withStored(groupOptions, groupBy)}
            value={groupBy}
            onChange={(v) => update({ groupBy: v })}
          />
        </FormField>
        <FormField
          label='Split by'
          className='@md:col-span-2'
          description={isPie ? 'Not shown in a pie' : 'One color each'}
        >
          <Select
            multiple
            options={withStored(groupOptions, stackBy)}
            value={stackBy}
            onChange={(v) => update({ stackBy: v })}
          />
        </FormField>
        {isBar && stackBy.length > 0 && (
          <Checkbox
            className='@md:col-span-2'
            label='Side by side instead of stacked'
            checked={!!definition.sideBySide}
            onChange={(sideBySide) => update({ sideBySide })}
          />
        )}
        <fieldset className='m-0 flex min-w-0 flex-col gap-2 border-0 p-0 @md:col-span-2'>
          <legend className='mb-1 p-0 text-sm font-medium'>Values</legend>
          {values.length == 0 && <span className='text-sm text-fg-muted'>Count of records</span>}
          {values.map((v, i) => {
            const parsed = parseReportValue(v)
            return (
              <div key={i} className='flex items-center gap-2' role='group' aria-label={label(v)}>
                {parsed ? (
                  <>
                    <Select
                      aria-label='Function'
                      className='w-32 shrink-0'
                      options={FUNCTIONS.filter((f) => fieldsFor(f.value).length > 0)}
                      value={parsed.fn}
                      onChange={(fn) => fn && setValue(i, fn, parsed.field)}
                    />
                    <Select
                      aria-label='Field'
                      className='min-w-0 flex-1'
                      options={withStored(
                        [
                          ...(parsed.fn == 'count' ? [{ value: '1', label: 'Records' }] : []),
                          ...fieldsFor(parsed.fn).map((c) => ({
                            value: c.fieldName,
                            label: label(c.fieldName),
                          })),
                        ],
                        [parsed.field ?? '1'],
                      )}
                      value={parsed.field ?? '1'}
                      onChange={(field) => field && setValue(i, parsed.fn, field)}
                    />
                  </>
                ) : (
                  // an own expression of a backend service
                  <code className='min-w-0 flex-1 truncate text-sm'>{v}</code>
                )}
                <IconButton
                  icon={<RemoveIcon />}
                  label='Remove value'
                  variant='subtle'
                  onClick={() => update({ reportValues: values.filter((_, x) => x != i) })}
                />
              </div>
            )
          })}
          <div>
            <Button
              size='small'
              disabled={!nextValue}
              onClick={() => nextValue && update({ reportValues: [...values, nextValue] })}
            >
              Add value
            </Button>
          </div>
        </fieldset>
        <FormField label='Sort by'>
          <Select
            clearable
            placeholder='Group'
            options={withStored(
              [...groupBy, ...(values.length ? values : ['count(1)'])].map((k) => ({
                value: k,
                label: label(k),
              })),
              [sortKey],
            )}
            value={sortKey || null}
            // the largest value first
            onChange={(k) =>
              update({ sortedBy: !k ? '' : descending || parseReportValue(k) ? '^' + k : k })
            }
          />
        </FormField>
        <FormField label='Order'>
          <Select
            disabled={!sortKey}
            options={[
              { value: false, label: 'Ascending' },
              { value: true, label: 'Descending' },
            ]}
            value={descending}
            onChange={(d) => d !== null && update({ sortedBy: (d ? '^' : '') + sortKey })}
          />
        </FormField>
        <FormField label='Groups in the chart' description='The table shows all'>
          <NumberInput
            min={1}
            decimals={0}
            value={definition.limit ?? null}
            onChange={(limit) => limit !== null && limit >= 1 && update({ limit })}
          />
        </FormField>
        <FormField label='Hide in names' description='Text that is removed from the group names'>
          <TextInput
            value={definition.prefixToRemove ?? ''}
            onChange={(prefixToRemove) => update({ prefixToRemove })}
          />
        </FormField>
      </div>
    </div>
  )
}

export default ReportChartEditor
