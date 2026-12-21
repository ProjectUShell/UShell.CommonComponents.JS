import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import Guifad1 from './Guifad1'

// a small model: Person 1:N Account, Person 1:1 Profile
const pk = { name: 'PK', unique: true, memberFieldNames: ['Id'] }
const personSchema: any = {
  name: 'Person',
  namePlural: 'Persons',
  primaryKeyIndexName: 'PK',
  identityLabelIndexName: 'IX_Name',
  indices: [pk, { name: 'IX_Name', unique: false, memberFieldNames: ['Name'] }],
  fields: [
    { name: 'Id', type: 'Int32', required: true, dbGeneratedIdentity: true, filterable: 0 },
    { name: 'Name', type: 'String', required: true, filterable: 0, setabilityFlags: 7 },
    { name: 'CountryId', type: 'Int32', required: false, filterable: 0, setabilityFlags: 7 },
  ],
}
personSchema.indices.push({ name: 'FK_Country', unique: false, memberFieldNames: ['CountryId'] })
const countrySchema: any = {
  name: 'Country',
  namePlural: 'Countries',
  primaryKeyIndexName: 'PK',
  indices: [pk],
  fields: [
    { name: 'Id', type: 'Int32', required: true, filterable: 0 },
    {
      name: 'Name',
      type: 'String',
      required: true,
      identityLabel: true,
      filterable: 0,
      setabilityFlags: 7,
    },
  ],
}
const accountSchema: any = {
  name: 'Account',
  namePlural: 'Accounts',
  primaryKeyIndexName: 'PK',
  identityLabelIndexName: 'IX_Number',
  indices: [
    pk,
    { name: 'IX_Number', unique: false, memberFieldNames: ['Number'] },
    { name: 'FK_Person', unique: false, memberFieldNames: ['PersonId'] },
  ],
  fields: [
    { name: 'Id', type: 'Int32', required: true, dbGeneratedIdentity: true, filterable: 0 },
    {
      name: 'Number',
      type: 'String',
      required: true,
      identityLabel: true,
      filterable: 0,
      setabilityFlags: 7,
    },
    { name: 'PersonId', type: 'Int32', required: true, filterable: 0, setabilityFlags: 7 },
  ],
}
const profileSchema: any = {
  name: 'Profile',
  namePlural: 'Profiles',
  primaryKeyIndexName: 'PK',
  indices: [pk, { name: 'FK_Person', unique: true, memberFieldNames: ['PersonId'] }],
  fields: [
    { name: 'Id', type: 'Int32', required: true, dbGeneratedIdentity: true, filterable: 0 },
    { name: 'Motto', type: 'String', required: false, filterable: 0, setabilityFlags: 7 },
    { name: 'PersonId', type: 'Int32', required: true, filterable: 0, setabilityFlags: 7 },
  ],
}
const relation = (foreign: string, nav: string, multiple: boolean): any => ({
  name: 'Person' + foreign,
  primaryEntityName: 'Person',
  foreignEntityName: foreign,
  foreignKeyIndexName: 'FK_Person',
  primaryNavigationName: nav,
  foreignNavigationName: 'Person',
  foreignEntityIsMultiple: multiple,
  isLookupRelation: false,
})
const schemaRoot: any = {
  entities: [personSchema, accountSchema, profileSchema, countrySchema],
  relations: [
    relation('Account', 'Accounts', true),
    relation('Profile', 'Profile', false),
    {
      name: 'CountryPerson',
      primaryEntityName: 'Country',
      foreignEntityName: 'Person',
      foreignKeyIndexName: 'FK_Country',
      primaryNavigationName: '',
      foreignNavigationName: 'Country',
      foreignEntityIsMultiple: true,
      isLookupRelation: true,
    },
  ],
}

/** in-memory data source that understands equality predicates (enough for parent filters) */
function memory(entitySchema: any, records: any[]): any {
  const matches = (filter: any, r: any): boolean => {
    if (!filter) return true
    const preds: boolean[] = (filter.predicates ?? []).map(
      (p: any) => String(r[p.fieldName]) == String(JSON.parse(p.valueSerialized)),
    )
    const subs: boolean[] = (filter.subTree ?? []).map((s: any) => matches(s, r))
    const all: boolean[] = [...preds, ...subs]
    const result: boolean = filter.matchAll === false ? all.some((x) => x) : all.every((x) => x)
    return filter.negate ? !result : result
  }
  return {
    dataSourceUid: entitySchema.name,
    entitySchema,
    getRecords: vi.fn((filter: any, paging: any) => {
      const all = records.filter((r) => matches(filter, r))
      const page = paging
        ? all.slice((paging.pageNumber - 1) * paging.pageSize, paging.pageNumber * paging.pageSize)
        : all
      return Promise.resolve({ page, total: all.length })
    }),
    getEntityRefs: vi.fn(() => Promise.resolve({ page: [], total: 0 })),
    getRecord: vi.fn((key: any) =>
      Promise.resolve(records.find((r) => r.Id == (key?.Id ?? key)) ?? null),
    ),
    entityFactoryMethod: vi.fn(() => ({ Id: 0 })),
    entityInsertMethod: vi.fn((e: any) => Promise.resolve(e)),
    entityUpdateMethod: vi.fn((e: any) => Promise.resolve(e)),
    entityDeleteMethod: vi.fn(() => Promise.resolve(true)),
  }
}

function setup(options: { root?: string; layouts?: any[]; enterRecord?: any } = {}) {
  const persons = memory(personSchema, [
    { Id: 1, Name: 'Ada', CountryId: 1 },
    { Id: 2, Name: 'Bob', CountryId: 2 },
    { Id: 3, Name: 'Cleo', CountryId: 1 },
  ])
  const countries = memory(countrySchema, [
    { Id: 1, Name: 'Germany' },
    { Id: 2, Name: 'France' },
  ])
  const accounts = memory(accountSchema, [
    { Id: 11, Number: 'A-11', PersonId: 1 },
    { Id: 12, Number: 'A-12', PersonId: 1 },
    { Id: 21, Number: 'B-21', PersonId: 2 },
  ])
  const profiles = memory(profileSchema, [{ Id: 31, Motto: 'Carpe diem', PersonId: 1 }])
  const byName: any = { Person: persons, Account: accounts, Profile: profiles, Country: countries }
  const manager: any = {
    getSchemaRoot: () => schemaRoot,
    tryGetDataSource: (name: string) => byName[name] ?? null,
  }
  render(
    <Guifad1
      rootNode={{ dataSource: byName[options.root ?? 'Person'], record: null, parent: null }}
      dataSourceManager={manager}
      layoutDescription={{ entityLayouts: options.layouts ?? [] } as any}
      enterRecord={options.enterRecord}
      uow={{}}
      persistUow={undefined}
    />,
  )
  return { persons, accounts, profiles, countries }
}

const sidePanel = () => screen.getByRole('complementary', { name: 'Side panel' })
const mainPanel = () => screen.getByRole('region', { name: 'Main panel' })
const breadcrumbs = () => screen.getByRole('navigation', { name: 'Breadcrumbs' })

async function selectRow(text: string) {
  const cell = await screen.findByText(text)
  fireEvent.click(cell.closest('[role="row"]') ?? cell)
}

describe('Guifad (GuiFAD 2025 anatomy)', () => {
  it('without a current entity the structure tree shows only the type', async () => {
    setup()
    await screen.findByText('Ada')
    expect(within(sidePanel()).getByText('No current Person.')).toBeInTheDocument()
    expect(within(breadcrumbs()).getByText('Person')).toBeInTheDocument()
  })

  it('selecting a row makes it current: anchor, 1:N folder and 1:1 node; the tree changes only the side panel', async () => {
    setup()
    await selectRow('Ada')
    const tree = await within(sidePanel()).findByRole('tree')
    expect(within(tree).getByText('Ada')).toBeInTheDocument()
    expect(within(tree).getByText('Accounts')).toBeInTheDocument()
    expect(within(tree).getByText('Profile')).toBeInTheDocument()

    // click on the 1:N folder: sub-items list in the side panel, the main panel keeps the list
    fireEvent.click(within(tree).getByText('Accounts'))
    expect(await within(sidePanel()).findByText('A-11')).toBeInTheDocument()
    expect(within(sidePanel()).queryByText('B-21')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Search list' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // click on the 1:1 node: mini details of the child
    fireEvent.click(within(tree).getByText('Profile'))
    expect(await within(sidePanel()).findByDisplayValue('Carpe diem')).toBeInTheDocument()
  })

  it('double click on a folder dives (details of the first child), a breadcrumb click ascends and restores the state', async () => {
    setup()
    await selectRow('Ada')
    const tree = await within(sidePanel()).findByRole('tree')
    fireEvent.doubleClick(within(tree).getByText('Accounts'))

    // dived: two levels, the sub entity is the new root, details of the first child
    await waitFor(() => expect(within(breadcrumbs()).getByText('Account')).toBeInTheDocument())
    expect(within(breadcrumbs()).getByText('Ada')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Details' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
    expect(await within(mainPanel()).findByDisplayValue('A-11')).toBeInTheDocument()

    // ascend: Person level with Ada current again
    fireEvent.click(within(breadcrumbs()).getByRole('button', { name: /Person/ }))
    await waitFor(() =>
      expect(within(breadcrumbs()).queryByText('Account')).not.toBeInTheDocument(),
    )
    expect(
      within(await within(sidePanel()).findByRole('tree')).getByText('Ada'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Search list' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('double click in the sub-items list dives to that child', async () => {
    setup()
    await selectRow('Ada')
    fireEvent.click(within(await within(sidePanel()).findByRole('tree')).getByText('Accounts'))
    const cell = await within(sidePanel()).findByText('A-12')
    fireEvent.doubleClick(cell.closest('[role="row"]') ?? cell)
    expect(await within(mainPanel()).findByDisplayValue('A-12')).toBeInTheDocument()
    expect(within(breadcrumbs()).getByText('Account')).toBeInTheDocument()
  })

  it('after diving straight into details the stack shows the sisters of the child', async () => {
    setup()
    await selectRow('Ada')
    fireEvent.doubleClick(
      within(await within(sidePanel()).findByRole('tree')).getByText('Accounts'),
    )
    await within(mainPanel()).findByDisplayValue('A-11')
    fireEvent.click(screen.getByRole('tab', { name: /Stack/ }))
    const stack = await within(sidePanel()).findByRole('list', { name: /Stack/ })
    expect(await within(stack).findByRole('button', { name: 'A-12' })).toBeInTheDocument()
    expect(within(stack).getByRole('button', { name: 'A-11' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(within(stack).queryByRole('button', { name: 'B-21' })).not.toBeInTheDocument()
  })

  it('details are pseudo-modal: Escape goes back to the search list', async () => {
    setup()
    const cell = await screen.findByText('Ada')
    fireEvent.doubleClick(cell.closest('[role="row"]')!)
    const input = await within(mainPanel()).findByDisplayValue('Ada')
    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Search list' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
  })

  it('a multi-selection has no current entity; rows have no checkboxes', async () => {
    setup()
    await selectRow('Ada')
    expect(within(mainPanel()).queryAllByRole('checkbox')).toHaveLength(0)
    const bob = await screen.findByText('Bob')
    fireEvent.click(bob.closest('[role="row"]')!, { ctrlKey: true })
    expect(await within(sidePanel()).findByText('No current Person.')).toBeInTheDocument()
  })

  it('empty sub list: dummy row "No items exist."; 1:1: "Only 1 item allowed here." and insert blocked', async () => {
    setup()
    await selectRow('Cleo')
    fireEvent.doubleClick(
      within(await within(sidePanel()).findByRole('tree')).getByText('Accounts'),
    )
    expect(await within(mainPanel()).findByText('No items exist.')).toBeInTheDocument()
    fireEvent.click(within(breadcrumbs()).getByRole('button', { name: /Person/ }))

    await selectRow('Ada')
    fireEvent.doubleClick(within(await within(sidePanel()).findByRole('tree')).getByText('Profile'))
    await within(mainPanel()).findByDisplayValue('Carpe diem')
    fireEvent.click(screen.getByRole('button', { name: 'Search list' }))
    expect(
      await within(mainPanel()).findByRole('button', { name: 'Only 1 item allowed here.' }),
    ).toBeDisabled()
  })

  it('the stack shows the result set of the search list and changes the current entity', async () => {
    setup()
    await selectRow('Ada')
    fireEvent.click(screen.getByRole('tab', { name: /Stack/ }))
    const stack = await within(sidePanel()).findByRole('list', { name: /Stack/ })
    expect(within(stack).getByRole('button', { name: 'Ada' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    fireEvent.click(within(stack).getByRole('button', { name: 'Bob' }))
    await waitFor(() =>
      expect(within(stack).getByRole('button', { name: 'Bob' })).toHaveAttribute(
        'aria-current',
        'true',
      ),
    )
  })

  it('a lookup entity shows its referrers as a different folder; a row opens the record via enterRecord', async () => {
    const enterRecord = vi.fn()
    setup({ root: 'Country', enterRecord })
    await selectRow('Germany')
    const tree = await within(sidePanel()).findByRole('tree')
    const referrers = within(tree).getByText('Persons')
    expect(referrers.className).toContain('italic')
    fireEvent.click(referrers)
    expect(await within(sidePanel()).findByText('Cleo')).toBeInTheDocument()
    expect(within(sidePanel()).queryByText('Bob')).not.toBeInTheDocument()
    const ada = within(sidePanel()).getByText('Ada')
    fireEvent.doubleClick(ada.closest('[role="row"]')!)
    expect(enterRecord).toHaveBeenCalledWith(expect.objectContaining({ Name: 'Ada' }), personSchema)
  })

  it('without host a double click on a referrer folder dives', async () => {
    setup({ root: 'Country' })
    await selectRow('Germany')
    fireEvent.doubleClick(within(await within(sidePanel()).findByRole('tree')).getByText('Persons'))
    await waitFor(() => expect(within(breadcrumbs()).getByText('Person')).toBeInTheDocument())
    expect(await within(mainPanel()).findByDisplayValue('Ada')).toBeInTheDocument()
  })

  it('embeddedRelations: the 1:1 sub entity is embedded in the details with a checkbox, not a tree node', async () => {
    const { profiles } = setup({
      layouts: [{ entityName: 'Person', embeddedRelations: ['Profile'] }],
    })
    await selectRow('Ada')
    const tree = await within(sidePanel()).findByRole('tree')
    expect(within(tree).queryByText('Profile')).not.toBeInTheDocument()
    expect(within(tree).getByText('Accounts')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    const section = await within(mainPanel()).findByRole('region', { name: 'Profile' })
    expect(await within(section).findByDisplayValue('Carpe diem')).toBeInTheDocument()
    // directly below the fields, in the scroll area of the form (not behind the full-height form)
    expect(section.closest('.UShell_EntityForm_Body')).not.toBeNull()
    expect(within(section).getByRole('checkbox')).toBeChecked()

    // Bob has no profile: unchecked; checking adds a new one, saving inserts it
    fireEvent.click(screen.getByRole('button', { name: 'Search list' }))
    await selectRow('Bob')
    fireEvent.click(screen.getByRole('button', { name: 'Details' }))
    const bobSection = await within(mainPanel()).findByRole('region', { name: 'Profile' })
    await waitFor(() => expect(within(bobSection).getByRole('checkbox')).not.toBeDisabled())
    expect(within(bobSection).getByRole('checkbox')).not.toBeChecked()
    fireEvent.click(within(bobSection).getByRole('checkbox'))
    expect(await within(bobSection).findByText('new - not saved yet')).toBeInTheDocument()
    // unsaved embedded record blocks diving
    expect(within(breadcrumbs()).queryAllByRole('button')).toHaveLength(0)
    fireEvent.change(within(bobSection).getByRole('textbox', { name: /Motto/ }), {
      target: { value: 'Hi' },
    })
    fireEvent.click(within(bobSection).getByRole('button', { name: /Create|Save/ }))
    await waitFor(() => expect(profiles.entityInsertMethod).toHaveBeenCalled())
    expect(profiles.entityInsertMethod.mock.calls[0][0]).toMatchObject({ Motto: 'Hi', PersonId: 2 })
  })
})
