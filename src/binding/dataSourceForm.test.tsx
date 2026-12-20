import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSource } from 'ushell-modulebase'
import {
  fieldsFromSchema,
  propertyKeyOf,
  sectionsFromLayout,
  validateFieldValue,
  SchemaFormField,
} from './schemaFields'
import DataSourceForm from './DataSourceForm'
import { fieldErrorsOf } from './useDataSourceForm'

const field = (name: string, type: string, extra: any = {}) => ({
  name,
  type,
  maxLength: 0,
  summary: '',
  required: false,
  defaultValue: null,
  dbGeneratedIdentity: false,
  setabilityFlags: 7,
  contentConcern: null,
  identityLabel: false,
  filterable: 0,
  systemInternal: false,
  knownValueRangeName: null,
  ...extra,
})

const person: EntitySchema = {
  name: 'Person',
  primaryKeyIndexName: 'PK',
  indices: [
    { name: 'PK', unique: true, memberFieldNames: ['Id'] },
    { name: 'FK_Country', unique: false, memberFieldNames: ['CountryId'] },
    { name: 'FK_Company', unique: false, memberFieldNames: ['CompanyId'] },
  ],
  fields: [
    field('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
    field('Name', 'String', { identityLabel: true, required: true, maxLength: 50 }),
    field('Age', 'Int32'),
    field('Salary', 'Decimal'),
    field('Active', 'Boolean', { required: true }),
    field('Verified', 'Boolean'),
    field('Kind', 'Int32', { knownValueRangeName: 'PersonKind' }),
    field('CountryId', 'Int32'),
    field('CompanyId', 'Int32'),
    field('BirthDate', 'DateTime'),
    field('Notes', 'String', { maxLength: 4000 }),
    field('Code', 'String', { setabilityFlags: 1 }),
    field('Secret', 'String', { systemInternal: true }),
  ],
} as any

const relation = (primary: string, index: string, lookup: boolean) => ({
  name: primary + '_Person',
  primaryEntityName: primary,
  foreignEntityName: 'Person',
  foreignKeyIndexName: index,
  isLookupRelation: lookup,
  primaryEntityIsOptional: true,
  foreignEntityIsMultiple: true,
  primaryNavigationName: 'Persons',
  foreignNavigationName: primary,
  primaryNavigationSummary: '',
  foreignNavigationSummary: '',
  cascadeDelete: false,
})

const schemaRoot: SchemaRoot = {
  entities: [person],
  relations: [relation('Country', 'FK_Country', true), relation('Company', 'FK_Company', false)],
  knownValueRanges: [
    {
      name: 'PersonKind',
      knownValues: [
        { valueSerialized: '1', label: 'Customer' },
        { valueSerialized: '2', label: 'Supplier' },
      ],
    },
  ],
} as any

const layout: any = {
  entityName: 'Person',
  fieldLayouts: [
    { fieldName: 'Salary', displayLabel: 'Monthly salary', unit: 'EUR', numberMin: 0, numberDecimals: 2 },
    { fieldName: 'BirthDate', showTimePortion: false, summary: 'Day of birth' },
    { fieldName: 'Age', required: true },
  ],
  partitions: [
    { name: 'Person', type: 'group', fields: ['Name', 'BirthDate'] },
    { name: 'Work', type: 'column', fields: ['Salary'] },
    { name: 'State', type: 'column', fields: ['Active'] },
  ],
}

const byName = (fields: SchemaFormField[], name: string) => fields.find((f) => f.name == name)!

describe('fieldsFromSchema', () => {
  const fields = fieldsFromSchema(person, { schemaRoot, layout })

  it('leaves out identities, system internal fields and parent keys; identity label first', () => {
    expect(fields.map((f) => f.name)).toEqual([
      'Name',
      'Age',
      'Salary',
      'Active',
      'Verified',
      'Kind',
      'CountryId',
      'BirthDate',
      'Notes',
      'Code',
    ])
    expect(
      fieldsFromSchema(person, { schemaRoot, showDbGenerated: true, showParentKeys: true }).map(
        (f) => f.name,
      ),
    ).toContain('CompanyId')
  })

  it('picks the control kind from type, layout, known values and lookups', () => {
    expect(byName(fields, 'Name').kind).toBe('text')
    expect(byName(fields, 'Notes').kind).toBe('multiline')
    expect(byName(fields, 'Age').kind).toBe('integer')
    expect(byName(fields, 'Salary').kind).toBe('number')
    expect(byName(fields, 'BirthDate').kind).toBe('date') // showTimePortion: false
    expect(byName(fields, 'Kind').kind).toBe('choice')
    expect(byName(fields, 'Kind').choices).toEqual([
      { value: 1, label: 'Customer' },
      { value: 2, label: 'Supplier' },
    ])
    const country = byName(fields, 'CountryId')
    expect(country.kind).toBe('lookup')
    expect(country.lookupEntityName).toBe('Country')
    expect(country.label).toBe('Country')
    // non-nullable booleans: switch; nullable: Yes / No / empty
    expect(byName(fields, 'Active').booleanAsSelect).toBe(false)
    expect(byName(fields, 'Verified').booleanAsSelect).toBe(true)
  })

  it('takes labels, units, limits, help texts from the layout; the layout can only tighten required', () => {
    const salary = byName(fields, 'Salary')
    expect(salary.label).toBe('Monthly salary')
    expect(salary.unit).toBe('EUR')
    expect(salary.min).toBe(0)
    expect(salary.decimals).toBe(2)
    expect(byName(fields, 'BirthDate').description).toBe('Day of birth')
    expect(byName(fields, 'Age').required).toBe(true)
    expect(byName(fields, 'Name').maxLength).toBe(50)
    expect(byName(fields, 'Code').settableOnCreate).toBe(true)
    expect(byName(fields, 'Code').settableOnUpdate).toBe(false)
  })
})

describe('sectionsFromLayout', () => {
  it('groups, columns side by side and the remaining fields', () => {
    const fields = fieldsFromSchema(person, { schemaRoot, layout })
    const sections = sectionsFromLayout(fields, layout, 'Person')
    expect(sections.map((s) => s.title)).toEqual(['Person', undefined, 'General'])
    expect(sections[0].fields).toEqual(['Name', 'BirthDate'])
    expect(sections[1].columns!.map((c) => [c.title, c.fields])).toEqual([
      ['Work', ['Salary']],
      ['State', ['Active']],
    ])
    expect(sections[2].fields).toEqual(['Age', 'Verified', 'Kind', 'CountryId', 'Notes', 'Code'])
    expect(sectionsFromLayout(fields, { ...layout, dislpayRemainingFields: false }, 'Person')).toHaveLength(2)
    expect(sectionsFromLayout(fields, null, 'Person')).toEqual([
      { id: 'all', fields: fields.map((f) => f.name) },
    ])
  })
})

describe('validateFieldValue', () => {
  const fields = fieldsFromSchema(person, { schemaRoot, layout })
  it('required, whole numbers and their range, limits, length and pattern', () => {
    expect(validateFieldValue(byName(fields, 'Name'), '  ')).toBe('Required')
    expect(validateFieldValue(byName(fields, 'Notes'), null)).toBeNull()
    expect(validateFieldValue(byName(fields, 'Age'), '1.5')).toBe('Enter a whole number')
    expect(validateFieldValue(byName(fields, 'Age'), 3000000000)).toMatch(/between/)
    expect(validateFieldValue(byName(fields, 'Salary'), -1)).toBe('Enter at least 0')
    expect(validateFieldValue(byName(fields, 'Name'), 'x'.repeat(51))).toMatch(/At most 50/)
    expect(
      validateFieldValue({ ...byName(fields, 'Name'), pattern: '^[A-Z]' } as any, 'anna'),
    ).toBe('Invalid format')
    expect(validateFieldValue({ ...byName(fields, 'Name'), kind: 'guid' } as any, 'nope')).toMatch(
      /GUID/,
    )
  })

  it('maps server errors (ASP.NET validation problem) to fields', () => {
    const fields2 = fieldsFromSchema(person, { schemaRoot })
    expect(
      fieldErrorsOf({ title: 'Invalid', errors: { name: ['Name is taken'] } }, fields2),
    ).toEqual({ fieldErrors: { Name: 'Name is taken' }, message: 'Invalid' })
    expect(fieldErrorsOf(new Error('Timeout'), fields2)).toEqual({
      fieldErrors: {},
      message: 'Timeout',
    })
  })

  it('finds the property of a record in its casing', () => {
    expect(propertyKeyOf({ firstName: 'a' }, 'FirstName')).toBe('firstName')
    expect(propertyKeyOf({ id: 1, name: 'x' }, 'BirthDate')).toBe('birthDate')
    expect(propertyKeyOf({ Id: 1 }, 'BirthDate')).toBe('BirthDate')
  })
})

// ------------------------------------------------------------------ the form

function fakeDataSource(records: any[], insertResult: any = { id: 99 }) {
  const ds = {
    dataSourceUid: 'persons',
    entitySchema: person,
    entityFactoryMethod: () => ({ id: 0, name: '', active: false }),
    entityInsertMethod: vi.fn(async (_e: any) => insertResult),
    entityUpdateMethod: vi.fn(async (_e: any) => true as any),
    entityDeleteMethod: vi.fn(async () => true),
    extractIdentityFrom: (e: any) => ({ id: e.id }),
    containsIdentityOf: async () => true,
    getRecords: async () => ({ page: records, total: records.length }) as any,
    getRecord: vi.fn(async (key: any) => records.find((r) => r.id == key) ?? null),
    getEntityRefs: async () => ({ page: [], total: 0 }) as any,
  }
  return ds as unknown as IDataSource & typeof ds
}

describe('DataSourceForm', () => {
  it('creates a record: required errors after "Create", then insert with the server key', async () => {
    const ds = fakeDataSource([])
    const onSaved = vi.fn()
    render(
      <DataSourceForm
        dataSource={ds}
        schemaRoot={schemaRoot}
        include={['Name', 'Age', 'Active']}
        onSaved={onSaved}
        aria-label='Person'
      />,
    )
    const create = await screen.findByRole('button', { name: 'Create' })
    fireEvent.click(create)
    expect(await screen.findByText('Required')).toBeTruthy()
    expect(ds.entityInsertMethod).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Anna' } })
    await waitFor(() => expect(screen.queryByText('Required')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    await waitFor(() => expect(ds.entityInsertMethod).toHaveBeenCalledTimes(1))
    expect(ds.entityInsertMethod.mock.calls[0][0]).toMatchObject({ name: 'Anna', active: false })
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(onSaved.mock.calls[0][0]).toMatchObject({ id: 99, name: 'Anna' })
    expect(onSaved.mock.calls[0][1]).toBe(true)
    // now an existing record
    expect(await screen.findByRole('button', { name: 'Save' })).toBeTruthy()
  })

  it('edits a loaded record: Save after a change, Discard resets, server errors at the field', async () => {
    const ds = fakeDataSource([{ id: 7, name: 'Bob', age: 40, active: true, code: 'B7' }])
    ds.entityUpdateMethod.mockRejectedValueOnce({
      title: 'Validation failed',
      errors: { Name: ['Name is already used'] },
    })
    render(
      <DataSourceForm
        dataSource={ds}
        schemaRoot={schemaRoot}
        recordKey={7}
        include={['Name', 'Age', 'Code']}
        aria-label='Person'
      />,
    )
    const name = (await screen.findByDisplayValue('Bob')) as HTMLInputElement
    expect(ds.getRecord).toHaveBeenCalledWith(7)
    const save = screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    // Code can only be set on creation
    expect((screen.getByDisplayValue('B7') as HTMLInputElement).readOnly).toBe(true)

    fireEvent.change(name, { target: { value: 'Robert' } })
    expect(await screen.findByText('Unsaved changes')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }))
    expect(await screen.findByDisplayValue('Bob')).toBeTruthy()

    fireEvent.change(screen.getByDisplayValue('Bob'), { target: { value: 'Robert' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Name is already used')).toBeTruthy()
    expect(screen.getByText('Validation failed')).toBeTruthy()
    expect(ds.entityUpdateMethod.mock.calls[0][0]).toMatchObject({ id: 7, name: 'Robert' })

    // the server error disappears when the field changes; the second save works
    fireEvent.change(screen.getByDisplayValue('Robert'), { target: { value: 'Rob' } })
    await waitFor(() => expect(screen.queryByText('Name is already used')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(ds.entityUpdateMethod).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByText('Unsaved changes')).toBeNull())
  })

  it('own rules, sections as tabs with error badges, read only form', async () => {
    const ds = fakeDataSource([{ id: 1, name: 'Ann', age: 15, active: true, salary: 10 }])
    const { unmount } = render(
      <DataSourceForm
        dataSource={ds}
        schemaRoot={schemaRoot}
        layout={layout}
        recordKey={1}
        sectionsAs='tabs'
        validate={{ Age: (v) => (v < 18 ? 'Must be an adult' : null) }}
        aria-label='Person'
      />,
    )
    await screen.findByDisplayValue('Ann')
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Person',
      'Work / State',
      'General',
    ])
    fireEvent.change(screen.getByDisplayValue('Ann'), { target: { value: 'Anne' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Must be an adult')).toBeTruthy()
    expect(screen.getByRole('tab', { name: /General/ }).textContent).toContain('1')
    expect(ds.entityUpdateMethod).not.toHaveBeenCalled()
    unmount()

    render(
      <DataSourceForm dataSource={ds} schemaRoot={schemaRoot} recordKey={1} readOnly aria-label='P' />,
    )
    expect(((await screen.findByDisplayValue('Ann')) as HTMLInputElement).readOnly).toBe(true)
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
  })

  it('date times: 00:00 is hidden when read only, editable fields keep the time', async () => {
    const ds = fakeDataSource([{ id: 3, name: 'Eve', birthDate: '1990-07-25T00:00:00' }])
    const { unmount } = render(
      <DataSourceForm dataSource={ds} recordKey={3} include={['BirthDate']} readOnly aria-label='P' />,
    )
    expect(((await screen.findByDisplayValue('1990-07-25')) as HTMLInputElement).type).toBe('date')
    unmount()
    render(<DataSourceForm dataSource={ds} recordKey={3} include={['BirthDate']} aria-label='P' />)
    expect(((await screen.findByDisplayValue('1990-07-25T00:00')) as HTMLInputElement).type).toBe(
      'datetime-local',
    )
  })
})
