import React, { useEffect, useRef, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import FormField from '../controls/FormField'
import Button from '../controls/Button'
import Card from '../controls/Card'
import Tabs from '../controls/Tabs'
import Accordion from '../controls/Accordion'
import Alert from '../controls/Alert'
import { Skeleton } from '../controls/LayoutBits'
import SchemaFieldControl, { SchemaFieldControlProps } from './SchemaFieldControl'
import { FormSection, SchemaFormField } from './schemaFields'
import { DataSourceFormState, UseDataSourceFormOptions, useDataSourceForm } from './useDataSourceForm'

export interface DataSourceFormProps<T = any> extends UseDataSourceFormOptions<T> {
  dataSource?: IDataSource | null
  /** state of an own `useDataSourceForm` (then the binding options of this component are ignored) */
  form?: DataSourceFormState<T>
  /** how the sections of the layout are shown (default 'cards') */
  sectionsAs?: 'cards' | 'tabs' | 'accordion' | 'plain'
  /** columns of the fields: 'auto' (default) fills the width with columns of at least ~18rem */
  columns?: 1 | 2 | 3 | 'auto'
  /** label above (default) or left of the control */
  labelPosition?: 'top' | 'left'
  /** where the Save / Discard / Cancel buttons are ('none': own buttons via the hook) */
  toolbar?: 'top' | 'bottom' | 'none'
  /** heading of the form */
  title?: React.ReactNode
  description?: React.ReactNode
  saveLabel?: string
  /** shows "Cancel" - asks before unsaved changes are discarded */
  onCancel?: () => void
  /** extra buttons in the toolbar */
  actions?: React.ReactNode
  /** asks before the page is left with unsaved changes (default true) */
  warnOnUnload?: boolean
  /** own control for a field (return undefined for the default control) */
  renderControl?: (
    field: SchemaFormField,
    props: SchemaFieldControlProps,
  ) => React.ReactNode | undefined
  /** "New ..." in lookups whose layout allows it (`allowCrudForLookUp`) - return the new key */
  onCreateLookupRecord?: (field: SchemaFormField) => unknown | Promise<unknown>
  'aria-label'?: string
  className?: string
}

const gridClass: { [k: string]: string } = {
  '1': 'grid grid-cols-1',
  '2': 'grid grid-cols-1 @lg:grid-cols-2',
  '3': 'grid grid-cols-1 @lg:grid-cols-2 @3xl:grid-cols-3',
  auto: 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]',
}

/**
 * A complete form for a record of an `IDataSource` (FUSE-fx repository, local store, ...): fields
 * and sections from the schema and the layout, lookups, validation, Save / Discard / Cancel, server
 * errors at the field and a prompt before unsaved changes are lost.
 *
 * @example
 * <DataSourceForm dataSource={persons} dataSourceManager={manager} recordKey={42}
 *   onSaved={(p) => showToast({ level: 'success', title: 'Saved' })} />
 */
function DataSourceForm<T = any>(props: DataSourceFormProps<T>) {
  const {
    dataSource,
    form: externalForm,
    sectionsAs = 'cards',
    columns = 'auto',
    labelPosition = 'top',
    toolbar = 'bottom',
    title,
    description,
    saveLabel,
    onCancel,
    actions,
    warnOnUnload = true,
    renderControl,
    onCreateLookupRecord,
    className,
  } = props
  const ownForm = useDataSourceForm<T>(externalForm ? null : dataSource, props)
  const form: DataSourceFormState<T> = externalForm ?? ownForm
  const rootRef = useRef<HTMLDivElement>(null)
  const [saveAttempt, setSaveAttempt] = useState(0)

  // ask before the page is left with unsaved changes
  useEffect(() => {
    if (!warnOnUnload || !form.dirty) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [warnOnUnload, form.dirty])

  // after a failed save the first invalid field gets the focus
  useEffect(() => {
    if (saveAttempt == 0) return
    const invalid = rootRef.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]:not([disabled])',
    )
    invalid?.focus()
  }, [saveAttempt])

  const save = async () => {
    const ok: boolean = await form.save()
    if (!ok) setSaveAttempt((n) => n + 1)
  }
  const cancel = async () => {
    if (await form.confirmDiscard()) onCancel?.()
  }

  const fieldByName = (name: string) => form.fields.find((f) => f.name == name)

  const renderField = (field: SchemaFormField) => {
    const readOnly: boolean = form.isReadOnly(field.name)
    const controlProps: SchemaFieldControlProps = {
      field,
      value: form.getValue(field.name),
      onChange: (v) => form.setValue(field.name, v),
      onBlur: () => form.touch(field.name),
      readOnly,
      dataSourceManager: props.dataSourceManager,
      onCreateLookupRecord,
      getOtherValue: form.getValue,
      setOtherValue: form.setValue,
    }
    const control: React.ReactNode = renderControl?.(field, controlProps) ?? (
      <SchemaFieldControl {...controlProps} />
    )
    const wide: boolean = field.kind == 'multiline'
    return (
      <FormField
        key={field.name}
        label={field.label}
        description={field.description}
        error={
          form.errorOf(field.name) ??
          (field.periodEnd && form.errorOf(field.periodEnd.name)) ??
          (field.currencies && field.currencyField && form.errorOf(field.currencyField))
        }
        required={field.required && !readOnly}
        orientation={labelPosition == 'left' ? 'horizontal' : 'vertical'}
        className={wide ? 'col-span-full' : undefined}
      >
        {control}
      </FormField>
    )
  }

  const renderFields = (names: string[]) => {
    const list: SchemaFormField[] = names
      .map(fieldByName)
      .filter((f): f is SchemaFormField => !!f && !f.hidden && form.applies(f.name))
    if (list.length == 0) return null
    return <div className={['gap-x-4 gap-y-3', gridClass[String(columns)]].join(' ')}>{list.map(renderField)}</div>
  }

  const renderSectionBody = (s: FormSection): React.ReactNode => (
    <div className='flex flex-col gap-4'>
      {renderFields(s.fields)}
      {s.columns && (
        <div className='grid grid-cols-1 gap-4 @2xl:grid-cols-[repeat(auto-fit,minmax(0,1fr))]'>
          {s.columns.map((c) => (
            <div key={c.id} className='flex min-w-0 flex-col gap-2'>
              {c.title && <h4 className='text-sm font-semibold text-fg-muted'>{c.title}</h4>}
              {renderSectionBody({ ...c, title: undefined })}
            </div>
          ))}
        </div>
      )}
      {s.children?.map((c) => (
        <div key={c.id} className='flex flex-col gap-2'>
          {c.title && <h4 className='text-sm font-semibold text-fg-muted'>{c.title}</h4>}
          {renderSectionBody(c)}
        </div>
      ))}
    </div>
  )

  // all field names of a section (for error counts)
  const namesOf = (s: FormSection): string[] => [
    ...s.fields,
    ...(s.columns ?? []).flatMap(namesOf),
    ...(s.children ?? []).flatMap(namesOf),
  ]
  // a section without title: the titles of its columns ('Business / Identity')
  const titleOf = (s: FormSection, i: number): string =>
    s.title ??
    ((s.columns ?? []).map((c) => c.title).filter(Boolean).join(' / ') || `Section ${i + 1}`)
  const errorCount = (s: FormSection) => namesOf(s).filter((n) => !!form.errorOf(n)).length

  const renderSections = () => {
    const sections: FormSection[] = form.sections
    const single: boolean = sections.length == 1 && !sections[0].title
    if (single || sectionsAs == 'plain')
      return (
        <div className='flex flex-col gap-6'>
          {sections.map((s) => (
            <section key={s.id} className='flex flex-col gap-3' aria-label={s.title}>
              {s.title && !single && <h3 className='text-base font-semibold'>{s.title}</h3>}
              {renderSectionBody(s)}
            </section>
          ))}
        </div>
      )
    if (sectionsAs == 'tabs')
      return (
        <Tabs
          aria-label='Sections'
          keepMounted
          items={sections.map((s, i) => {
            const n: number = errorCount(s)
            return {
              id: s.id,
              label: titleOf(s, i),
              badge: n > 0 ? <span className='text-danger'>{n}</span> : undefined,
              content: <div className='pt-3'>{renderSectionBody(s)}</div>,
            }
          })}
        />
      )
    if (sectionsAs == 'accordion')
      return (
        <Accordion
          multiple
          defaultValue={sections.map((s) => s.id)}
          items={sections.map((s, i) => {
            const n: number = errorCount(s)
            return {
              id: s.id,
              title: (
                <span className='flex items-center gap-2'>
                  {titleOf(s, i)}
                  {n > 0 && <span className='text-xs text-danger'>({n} errors)</span>}
                </span>
              ),
              content: renderSectionBody(s),
            }
          })}
        />
      )
    return (
      <div className='flex flex-col gap-4'>
        {sections.map((s, i) => (
          <Card
            key={s.id}
            title={s.title ?? (s.columns ? undefined : i == 0 ? undefined : 'More')}
            headingLevel={3}
          >
            {renderSectionBody(s)}
          </Card>
        ))}
      </div>
    )
  }

  const toolbarNode: React.ReactNode =
    toolbar == 'none' || form.readOnly || !!form.loadError ? null : (
      <div className='flex flex-wrap items-center gap-2'>
        <Button
          variant='primary'
          onClick={save}
          loading={form.saving}
          disabled={form.saving || (!form.dirty && !form.isNew)}
        >
          {saveLabel ?? (form.isNew ? 'Create' : 'Save')}
        </Button>
        {form.dirty && !form.isNew && (
          <Button variant='subtle' onClick={form.reset} disabled={form.saving}>
            Discard changes
          </Button>
        )}
        {onCancel && (
          <Button variant='subtle' onClick={cancel} disabled={form.saving}>
            Cancel
          </Button>
        )}
        {actions}
        <span className='ml-auto text-sm text-fg-muted' role='status' aria-live='polite'>
          {form.saving ? 'Saving ...' : form.dirty ? 'Unsaved changes' : ''}
        </span>
      </div>
    )

  let body: React.ReactNode
  if (form.loading && !form.dirty)
    body = (
      <div className='flex flex-col gap-3' aria-busy='true'>
        <Skeleton variant='text' lines={6} />
      </div>
    )
  else if (form.loadError)
    body = (
      <Alert level='danger' title='The record could not be loaded'>
        {String((form.loadError as any)?.message ?? form.loadError)}
      </Alert>
    )
  else body = renderSections()

  return (
    <div
      ref={rootRef}
      role='form'
      aria-label={props['aria-label'] ?? (typeof title == 'string' ? title : undefined)}
      className={['@container flex flex-col gap-4', className].filter(Boolean).join(' ')}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLocaleLowerCase() == 's' && toolbar != 'none') {
          e.preventDefault()
          if (!form.saving) save()
        }
      }}
    >
      {(title || description) && (
        <div className='flex flex-col gap-1'>
          {title && <h2 className='text-lg font-semibold'>{title}</h2>}
          {description && <p className='text-sm text-fg-muted'>{description}</p>}
        </div>
      )}
      {toolbar == 'top' && toolbarNode}
      {form.formError && (
        <Alert level='danger' title='Not saved' onDismiss={() => form.setFormError(null)}>
          {form.formError}
        </Alert>
      )}
      {body}
      {toolbar == 'bottom' && toolbarNode}
    </div>
  )
}

export default DataSourceForm
