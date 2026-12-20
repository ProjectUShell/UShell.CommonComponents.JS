import React, { useEffect, useRef, useState } from 'react'
import Button from '../controls/Button'
import Select from '../controls/Select'
import TextInput from '../controls/TextInput'
import NumberInput from '../controls/NumberInput'
import DateInput from '../controls/DateInput'
import Checkbox from '../controls/Checkbox'
import RadioGroup from '../controls/RadioGroup'
import {
  ColumnFilterKind,
  ColumnFilterValue,
  TextFilterOperator,
  isEmptyColumnFilter,
} from './columnFilters'

export interface ColumnFilterEditorProps {
  kind: ColumnFilterKind
  /** column header (for the accessible names) */
  label: string
  value?: ColumnFilterValue | null
  /** null removes the filter */
  onChange: (value: ColumnFilterValue | null) => void
  /** closes the panel after apply / clear */
  onClose?: () => void
  /** fixed choices ('choice' and 'boolean') */
  choices?: { value: unknown; label: string }[]
  /** options of a lookup column (search text from the user; called with '' first) */
  loadOptions?: (search: string) => Promise<{ value: unknown; label: string }[]>
  /** offers "is empty" / "is not empty" (fields that are not required) */
  nullable?: boolean
  locale?: string
}

type Mode = 'value' | 'empty' | 'notEmpty'

const textOperators: { value: TextFilterOperator; label: string }[] = [
  { value: 'contains', label: 'contains' },
  { value: 'startsWith', label: 'starts with' },
  { value: 'endsWith', label: 'ends with' },
  { value: 'equals', label: 'equals' },
  { value: 'notEquals', label: 'does not equal' },
]

/**
 * Editor of one column filter (the content of the funnel popover of a DataSourceTable column):
 * text with operator, number or date range, yes/no, known values, referenced records.
 * The value is applied with Enter or "Apply".
 */
const ColumnFilterEditor: React.FC<ColumnFilterEditorProps> = ({
  kind,
  label,
  value,
  onChange,
  onClose,
  choices,
  loadOptions,
  nullable = true,
  locale,
}) => {
  const [mode, setMode] = useState<Mode>(
    value?.kind == 'empty' ? 'empty' : value?.kind == 'notEmpty' ? 'notEmpty' : 'value',
  )
  const [operator, setOperator] = useState<TextFilterOperator>(
    value?.kind == 'text' ? value.operator : kind == 'guid' ? 'equals' : 'contains',
  )
  const [text, setText] = useState<string>(value?.kind == 'text' ? value.value : '')
  const [from, setFrom] = useState<any>(value?.kind == 'range' ? (value.from ?? null) : null)
  const [to, setTo] = useState<any>(value?.kind == 'range' ? (value.to ?? null) : null)
  const [selected, setSelected] = useState<unknown[]>(value?.kind == 'choice' ? value.values : [])

  // lookup options (search on the server)
  const [options, setOptions] = useState<{ value: unknown; label: string }[]>([])
  const [loading, setLoading] = useState(false)
  const request = useRef(0)
  const search = (s: string) => {
    if (!loadOptions) return
    const id: number = ++request.current
    setLoading(true)
    loadOptions(s)
      .then((o) => {
        if (id == request.current) setOptions(o)
      })
      .catch(() => {
        if (id == request.current) setOptions([])
      })
      .finally(() => {
        if (id == request.current) setLoading(false)
      })
  }
  useEffect(() => {
    if (kind == 'lookup') search('')
  }, [kind])

  const build = (): ColumnFilterValue | null => {
    if (mode == 'empty') return { kind: 'empty' }
    if (mode == 'notEmpty') return { kind: 'notEmpty' }
    let result: ColumnFilterValue
    switch (kind) {
      case 'number':
      case 'date':
      case 'datetime':
        result = { kind: 'range', from, to }
        break
      case 'boolean':
      case 'choice':
      case 'lookup':
        result = { kind: 'choice', values: selected }
        break
      default:
        result = { kind: 'text', operator, value: text }
    }
    return isEmptyColumnFilter(result) ? null : result
  }
  const apply = () => {
    onChange(build())
    onClose?.()
  }
  const clear = () => {
    onChange(null)
    onClose?.()
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (
      e.key == 'Enter' &&
      !(e.target as HTMLElement).closest('[role="listbox"], [role="combobox"]')
    ) {
      e.preventDefault()
      apply()
    }
  }

  const toggle = (v: unknown) =>
    setSelected((s) => (s.some((x) => x === v) ? s.filter((x) => x !== v) : [...s, v]))

  let editor: React.ReactNode
  switch (kind) {
    case 'number':
      editor = (
        <div className='flex items-center gap-2'>
          <NumberInput
            aria-label={`${label} from`}
            placeholder='from'
            value={from}
            onChange={setFrom}
            locale={locale}
            autoFocus
          />
          <span className='text-fg-muted'>–</span>
          <NumberInput
            aria-label={`${label} to`}
            placeholder='to'
            value={to}
            onChange={setTo}
            locale={locale}
          />
        </div>
      )
      break
    case 'date':
    case 'datetime':
      editor = (
        <div className='flex flex-col gap-2'>
          <DateInput
            aria-label={`${label} from`}
            type={kind == 'date' ? 'date' : 'datetime-local'}
            value={from}
            onChange={setFrom}
            autoFocus
          />
          <DateInput
            aria-label={`${label} to`}
            type={kind == 'date' ? 'date' : 'datetime-local'}
            value={to}
            onChange={setTo}
          />
        </div>
      )
      break
    case 'boolean':
      editor = (
        <RadioGroup
          label={label}
          orientation='horizontal'
          options={[
            { value: 'any', label: 'Any' },
            ...(choices ?? []).map((c) => ({ value: String(c.value), label: c.label })),
          ]}
          value={selected.length == 1 ? String(selected[0]) : 'any'}
          onChange={(v) => setSelected(v == 'any' ? [] : [v == 'true'])}
        />
      )
      break
    case 'choice':
      editor = (
        <div role='group' aria-label={label} className='flex max-h-60 flex-col gap-1 overflow-auto'>
          {(choices ?? []).map((c) => (
            <Checkbox
              key={String(c.value)}
              label={c.label}
              checked={selected.some((x) => x === c.value)}
              onChange={() => toggle(c.value)}
            />
          ))}
        </div>
      )
      break
    case 'lookup': {
      // keep the labels of selected entries that are not in the current search result
      const known: { value: unknown; label: string }[] = [...options]
      editor = (
        <Select<any>
          multiple
          aria-label={label}
          placeholder='Search …'
          options={known.map((o) => ({ value: o.value, label: o.label }))}
          value={selected as any[]}
          onChange={(values) => setSelected(values)}
          onSearchChange={search}
          filterLocally={false}
          loading={loading}
          searchable
          autoFocus
          openOnFocus
        />
      )
      break
    }
    default:
      editor = (
        <div className='flex flex-col gap-2'>
          {kind != 'guid' && (
            <Select<TextFilterOperator>
              aria-label={`${label} operator`}
              size='small'
              options={textOperators}
              value={operator}
              onChange={(v) => v && setOperator(v)}
            />
          )}
          <TextInput
            aria-label={`${label} value`}
            value={text}
            onChange={(v) => setText(v)}
            clearable
            autoFocus
          />
        </div>
      )
  }

  return (
    <div className='flex w-64 flex-col gap-3' onKeyDown={onKeyDown}>
      <div className='text-xs font-semibold text-fg-muted'>Filter {label}</div>
      {nullable && (
        <RadioGroup
          label='Condition'
          orientation='horizontal'
          options={[
            { value: 'value', label: 'Value' },
            { value: 'empty', label: 'Empty' },
            { value: 'notEmpty', label: 'Not empty' },
          ]}
          value={mode}
          onChange={(m) => setMode(m as Mode)}
        />
      )}
      {mode == 'value' && editor}
      <div className='flex justify-end gap-2 border-t border-border pt-2'>
        <Button size='small' variant='subtle' onClick={clear}>
          Clear
        </Button>
        <Button size='small' variant='primary' onClick={apply}>
          Apply
        </Button>
      </div>
    </div>
  )
}

export default ColumnFilterEditor
