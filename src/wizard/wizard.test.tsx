import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { IDataSource } from 'ushell-modulebase'
import FormField from '../controls/FormField'
import TextInput from '../controls/TextInput'
import IbanInput from '../controls/IbanInput'
import Stepper from '../controls/Stepper'
import Wizard, { WizardProps } from './Wizard'
import DataSourceWizard, { DataSourceWizardProps } from './DataSourceWizard'
import { WizardStep } from './useWizard'

const input = (name: string, label: string) => (w: any) => (
  <FormField label={label} error={w.errorOf(name)}>
    <TextInput {...w.bind(name)} />
  </FormField>
)

const steps = (): WizardStep<any>[] => [
  {
    id: 'person',
    title: 'Person',
    fields: ['name'],
    validate: (v) => ({ name: v.name ? null : 'Enter a name' }),
    render: input('name', 'Name'),
  },
  {
    id: 'permit',
    title: 'Work permit',
    fields: ['permit'],
    when: (v) => v.name == 'Ann',
    render: input('permit', 'Permit'),
  },
  {
    id: 'car',
    title: 'Car',
    fields: ['car'],
    optional: true,
    validate: (v) => (v.car == 'x' ? { car: 'No such car' } : null),
    render: input('car', 'Plate'),
  },
  { id: 'check', title: 'Summary', summary: true },
]

const show = (props: Partial<WizardProps<any>> = {}) =>
  render(<Wizard steps={steps()} initialValues={{ name: '', permit: '', car: '' }} {...props} />)
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const title = (name: string) => screen.findByRole('heading', { name })

beforeEach(() => localStorage.clear())

describe('Wizard', () => {
  it('checks a step before it opens the next one, keeps values and finishes once', async () => {
    const onFinish = vi.fn(async () => undefined)
    show({ onFinish })
    expect(screen.queryByText('Enter a name')).toBeNull()
    click('Next')
    expect(await screen.findByText('Enter a name')).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')))
    type('Name', 'Bob')
    click('Next')
    const heading = await title('Car')
    await waitFor(() => expect(document.activeElement).toBe(heading))
    click('Back')
    await title('Person')
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Bob')
    click('Next')
    await title('Car')
    type('Plate', 'B-1')
    click('Next')
    await title('Summary')
    expect(screen.getByText('B-1')).toBeTruthy()
    click('Finish')
    expect(await screen.findByText('Finished')).toBeTruthy()
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(onFinish).toHaveBeenCalledWith({ name: 'Bob', permit: '', car: 'B-1' })
  })

  it('shows conditional steps, skips optional ones and resets their values', async () => {
    const onFinish = vi.fn()
    show({ onFinish })
    expect(screen.queryByText('Work permit')).toBeNull()
    type('Name', 'Ann')
    expect(screen.getByText('Work permit')).toBeTruthy()
    click('Next')
    await title('Work permit')
    click('Next')
    await title('Car')
    type('Plate', 'x')
    click('Skip')
    await title('Summary')
    expect(screen.getByText('Skipped')).toBeTruthy()
    click('Finish')
    await screen.findByText('Finished')
    expect(onFinish.mock.calls[0][0]).toEqual({ name: 'Ann', permit: '', car: '' })
  })

  it('finishes when the last step is skipped', async () => {
    const onFinish = vi.fn()
    show({ steps: steps().slice(0, 3), onFinish })
    type('Name', 'Bob')
    click('Next')
    await title('Car')
    type('Plate', 'x')
    click('Skip')
    await screen.findByText('Finished')
    expect(onFinish.mock.calls[0][0].car).toBe('')
  })

  it('leads only to visited steps, or everywhere with free navigation', async () => {
    const { unmount } = show()
    expect((screen.getByRole('button', { name: /Car/ }) as HTMLButtonElement).disabled).toBe(true)
    type('Name', 'Bob')
    click('Next')
    await title('Car')
    click(/Person/)
    await title('Person')
    // forward again: the current step is checked
    type('Name', '')
    click(/Car/)
    expect(await screen.findByText('Enter a name')).toBeTruthy()
    unmount()

    show({ navigation: 'free' })
    click(/Summary/)
    await title('Summary')
    expect(screen.getByRole('button', { name: /Person\s*\(has errors\)/ })).toBeTruthy()
    click('Finish')
    expect(await screen.findByText('Enter a name')).toBeTruthy()
  })

  it('runs asynchronous checks when a step is left, again only after a change', async () => {
    const check = vi.fn(async (v: any) => (v.name == 'Bob' ? { name: 'Already used' } : null))
    const list = steps()
    list[0].check = check
    show({ steps: list })
    type('Name', 'Bob')
    click('Next')
    expect(await screen.findByText('Already used')).toBeTruthy()
    // trying again asks the server again
    click('Next')
    await waitFor(() => expect(check).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.getByText('Already used')).toBeTruthy())
    type('Name', 'Rob')
    expect(screen.queryByText('Already used')).toBeNull()
    click('Next')
    await title('Car')
    expect(check).toHaveBeenCalledTimes(3)
    click('Next')
    await title('Summary')
    click('Finish')
    await screen.findByText('Finished')
    expect(check).toHaveBeenCalledTimes(3)
  })

  it('shows a failed check and errors of onFinish at the step of the field', async () => {
    const onFinish = vi
      .fn()
      .mockRejectedValueOnce({ title: 'Invalid', errors: { Name: ['Name is taken'] } })
      .mockRejectedValueOnce(new Error('Timeout'))
      .mockResolvedValue(undefined)
    show({ steps: [steps()[0], steps()[3]], onFinish })
    type('Name', 'Bob')
    click('Next')
    await title('Summary')
    click('Finish')
    expect(await screen.findByText('Name is taken')).toBeTruthy()
    type('Name', 'Rob')
    click('Next')
    await title('Summary')
    click('Finish')
    expect(await screen.findByText('Timeout')).toBeTruthy()
    click('Finish')
    expect(await screen.findByText('Finished')).toBeTruthy()
  })

  it('goes on with Enter and stops at a control that reports an error itself', async () => {
    const onFinish = vi.fn()
    show({
      initialValues: { iban: '' },
      steps: [
        {
          id: 'bank',
          title: 'Bank',
          render: (w) => (
            <FormField label='IBAN'>
              <IbanInput {...w.bind('iban')} />
            </FormField>
          ),
        },
        { id: 'end', title: 'End', render: () => 'Done' },
      ],
      onFinish,
    })
    const iban = screen.getByLabelText('IBAN')
    fireEvent.change(iban, { target: { value: 'DE89370400440532013001' } })
    fireEvent.blur(iban)
    click('Next')
    expect(screen.getByRole('heading', { name: 'Bank' })).toBeTruthy()
    fireEvent.change(iban, { target: { value: 'DE89370400440532013000' } })
    fireEvent.keyDown(iban, { key: 'Enter' })
    await title('End')
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('stores the progress and continues, start over clears it', async () => {
    const onProgressChange = vi.fn()
    const first = show({ storageKey: 'test', onProgressChange })
    expect(onProgressChange).not.toHaveBeenCalled()
    type('Name', 'Bob')
    click('Next')
    await title('Car')
    expect(onProgressChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ stepId: 'car', visited: ['person', 'car'] }),
    )
    first.unmount()
    // finishing or starting over reports null
    const report = vi.fn()
    const second = show({
      initialProgress: {
        values: { name: 'Bob' },
        stepId: 'check',
        visited: ['person', 'car', 'check'],
        skipped: [],
      },
      onProgressChange: report,
    })
    click('Finish')
    await screen.findByText('Finished')
    expect(report).toHaveBeenLastCalledWith(null)
    second.unmount()

    show({ storageKey: 'test' })
    await title('Car')
    expect(screen.getByText('You are continuing an earlier entry.')).toBeTruthy()
    click('Start over')
    await title('Person')
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('')
    expect(localStorage.getItem('UShell.Wizard.test')).toBeNull()
  })

  it('ignores an unusable stored progress', async () => {
    localStorage.setItem('UShell.Wizard.test', '{"stepId":"gone","values":{"name":"Bob"}}')
    const { unmount } = show({ storageKey: 'test' })
    await title('Person')
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Bob')
    unmount()
    localStorage.setItem('UShell.Wizard.test', '"broken"')
    show({ storageKey: 'test' })
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('')
  })

  it('asks before entries are discarded', async () => {
    const onCancel = vi.fn()
    show({ onCancel })
    click('Cancel')
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1))
    type('Name', 'Bob')
    click('Cancel')
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
    await waitFor(() => expect(screen.queryByText('Discard the entries?')).toBeNull())
    expect(onCancel).toHaveBeenCalledTimes(1)
    click('Cancel')
    fireEvent.click(await screen.findByRole('button', { name: 'Discard' }))
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(2))
  })
})

describe('Stepper', () => {
  it('shows the state as text and the compact form', () => {
    const list = [
      { id: 'a', label: 'Request', state: 'done' as const },
      { id: 'b', label: 'Check' },
    ]
    const { rerender } = render(<Stepper steps={list} current='b' />)
    expect(screen.getByText('(done)')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getAllByRole('listitem')[1].getAttribute('aria-current')).toBe('step')
    rerender(<Stepper steps={list} current='b' compact />)
    expect(screen.getByText(/Step 2 of 2/)).toBeTruthy()
  })
})

// ------------------------------------------------------------------ data source
const field = (name: string, fieldType: string, extra: any = {}) => ({
  name,
  type: fieldType,
  maxLength: 0,
  summary: '',
  required: false,
  defaultValue: null,
  dbGeneratedIdentity: false,
  setabilityFlags: 7,
  identityLabel: false,
  filterable: 0,
  systemInternal: false,
  knownValueRangeName: null,
  ...extra,
})
const person: EntitySchema = {
  name: 'Person',
  primaryKeyIndexName: 'PK',
  indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
  fields: [
    field('Id', 'Int32', { required: true, dbGeneratedIdentity: true }),
    field('Name', 'String', { required: true }),
    field('Permit', 'String', { required: true }),
    field('Salary', 'Decimal'),
    field('ValidFrom', 'DateTime'),
    field('ValidTo', 'DateTime'),
  ],
} as any
const schemaRoot: SchemaRoot = { entities: [person], relations: [], knownValueRanges: [] } as any

const source = (records: any[] = []) => {
  const ds = {
    dataSourceUid: 'persons',
    entitySchema: person,
    entityFactoryMethod: () => ({ id: 0, name: '', permit: '' }),
    entityInsertMethod: vi.fn(async (_: any) => ({ id: 99 }) as any),
    entityUpdateMethod: vi.fn(async (_: any) => true as any),
    getRecord: vi.fn(async (key: any) => records.find((r) => r.id == key) ?? null),
    getEntityRefs: async () => ({ page: [], total: 0 }) as any,
  }
  return ds as unknown as IDataSource & typeof ds
}
const recordSteps: WizardStep<any>[] = [
  { id: 'person', title: 'Person', fields: ['Name'] },
  { id: 'permit', title: 'Work permit', fields: ['Permit'], when: (v) => v.name == 'Ann' },
  { id: 'contract', title: 'Contract', fields: ['Salary', 'ValidFrom'], optional: true },
  { id: 'check', title: 'Summary', summary: true },
]
const layout: any = {
  entityName: 'Person',
  fieldLayouts: [
    { fieldName: 'Salary', valueFormat: 'currency', currency: 'EUR' },
    {
      fieldName: 'ValidFrom',
      displayLabel: 'Valid',
      valueFormat: 'period',
      periodEndField: 'ValidTo',
    },
  ],
}
const showRecord = (ds: IDataSource, props: Partial<DataSourceWizardProps> = {}) =>
  render(
    <DataSourceWizard
      dataSource={ds}
      schemaRoot={schemaRoot}
      layout={layout}
      steps={recordSteps}
      {...props}
    />,
  )

describe('DataSourceWizard', () => {
  it('checks the fields of a step and inserts one record', async () => {
    const ds = source()
    const onSaved = vi.fn()
    showRecord(ds, { onSaved })
    await title('Person')
    click('Next')
    expect(await screen.findByText('Required')).toBeTruthy()
    type(/^Name/, 'Bob')
    click('Next')
    await title('Contract')
    type(/^Salary/, '4250')
    click('Next')
    await title('Summary')
    expect(within(screen.getByRole('region', { name: 'Contract' })).getByText(/4.250/)).toBeTruthy()
    // the required permit does not apply to Bob
    click('Finish')
    await screen.findByText('Finished')
    expect(ds.entityInsertMethod).toHaveBeenCalledTimes(1)
    expect(ds.entityInsertMethod.mock.calls[0][0]).toMatchObject({ name: 'Bob', salary: 4250 })
    expect(onSaved.mock.calls[0]).toEqual([expect.objectContaining({ id: 99 }), true])
  })

  it('does not save values of steps that do not apply any more or are skipped', async () => {
    const ds = source()
    showRecord(ds)
    await title('Person')
    type(/^Name/, 'Ann')
    click('Next')
    await title('Work permit')
    type(/^Permit/, 'P1')
    click('Back')
    await title('Person')
    type(/^Name/, 'Bob')
    click('Next')
    await title('Contract')
    type(/^Salary/, 'abc')
    click('Skip')
    await title('Summary')
    click('Finish')
    await screen.findByText('Finished')
    expect(ds.entityInsertMethod.mock.calls[0][0].permit).toBe('')
    expect(ds.entityInsertMethod.mock.calls[0][0].salary ?? null).toBeNull()
  })

  it('leads to the step of a server error', async () => {
    const ds = source()
    ds.entityInsertMethod.mockRejectedValueOnce({ title: 'Invalid', errors: { Name: ['Taken'] } })
    showRecord(ds)
    await title('Person')
    type(/^Name/, 'Bob')
    click('Next')
    await title('Contract')
    click('Next')
    await title('Summary')
    click('Finish')
    expect(await screen.findByText('Taken')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Person' })).toBeTruthy()
    type(/^Name/, 'Rob')
    click(/Summary/)
    await title('Summary')
    click('Finish')
    expect(await screen.findByText('Finished')).toBeTruthy()
  })

  it('names an error of a field that no step shows', async () => {
    const ds = source()
    showRecord(ds, { steps: [recordSteps[2], recordSteps[3]] })
    await title('Contract')
    click('Next')
    await title('Summary')
    click('Finish')
    expect(await screen.findByText(/Name: Required/)).toBeTruthy()
    expect(ds.entityInsertMethod).not.toHaveBeenCalled()
  })

  it('a required lookup starts empty, not with the 0 of a new number', async () => {
    const entity: any = {
      ...person,
      indices: [
        ...(person as any).indices,
        { name: 'FK', unique: false, memberFieldNames: ['CountryId'] },
      ],
      fields: [person.fields[0], field('CountryId', 'Int32', { required: true })],
    }
    const root: any = {
      entities: [entity],
      relations: [
        {
          primaryEntityName: 'Country',
          foreignEntityName: 'Person',
          foreignKeyIndexName: 'FK',
          isLookupRelation: true,
          foreignNavigationName: 'Country',
        },
      ],
      knownValueRanges: [],
    }
    const ds = {
      ...source(),
      entitySchema: entity,
      entityFactoryMethod: () => ({ id: 0, countryId: 0 }),
    }
    showRecord(ds as any, {
      schemaRoot: root,
      steps: [{ id: 'c', title: 'Country', fields: ['CountryId'] }],
    })
    await title('Country')
    click('Finish')
    expect(await screen.findByText('Required')).toBeTruthy()
    expect(ds.entityInsertMethod).not.toHaveBeenCalled()
  })

  it('edits a loaded record and continues with the changed values only', async () => {
    const record = { id: 7, name: 'Bob', permit: 'x', salary: 1 }
    const ds = source([record])
    const first = showRecord(ds, { recordKey: 7, storageKey: 'p', navigation: 'free' })
    await screen.findByDisplayValue('Bob')
    type(/^Name/, 'Rob')
    click(/Contract/)
    await title('Contract')
    first.unmount()

    const ds2 = source([{ ...record, salary: 2 }])
    showRecord(ds2, { recordKey: 7, storageKey: 'p', navigation: 'free' })
    await title('Contract')
    expect((screen.getByLabelText(/^Salary/) as HTMLInputElement).value).toMatch(/^2/)
    click(/Summary/)
    await title('Summary')
    click('Finish')
    await screen.findByText('Finished')
    expect(ds2.entityUpdateMethod.mock.calls[0][0]).toMatchObject({ id: 7, name: 'Rob', salary: 2 })
  })
})
