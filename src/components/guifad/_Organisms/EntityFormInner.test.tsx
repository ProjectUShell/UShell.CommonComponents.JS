import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { IDataSource } from 'ushell-modulebase'
import EntityFormInner from './EntityFormInner'

const dataSource = {
  dataSourceUid: 'TodoItem',
  entitySchema: {
    name: 'TodoItem',
    namePlural: 'TodoItems',
    primaryKeyIndexName: 'PK',
    indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
    fields: [
      { name: 'Id', type: 'Int32', required: true, dbGeneratedIdentity: true },
      { name: 'Title', type: 'String', required: true },
      { name: 'Notes', type: 'String', required: false },
    ],
  },
} as unknown as IDataSource

describe('EntityFormInner', () => {
  it('renders a layout from JSON without partitions / dislpayRemainingFields (todo module crash)', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    // exactly what a module.json delivers: no class instance, optional parts missing
    const entityLayout: any = {
      entityName: 'TodoItem',
      displayLabel: 'Task',
      fieldLayouts: [{ fieldName: 'Title', displayLabel: 'Task title' }],
    }

    render(
      <EntityFormInner
        dataSource={dataSource}
        entity={{ Id: 1, Title: 'Review the payroll run', Notes: '' }}
        dirty={false}
        onChange={() => {}}
        entityLayout={entityLayout}
        uow={{}}
        persistUow={() => {}}
      />,
    )

    // the remaining (not partitioned) fields are shown, db generated identities are not
    expect(screen.getByDisplayValue('Review the payroll run')).toBeInTheDocument()
    expect(screen.queryByDisplayValue('1')).not.toBeInTheDocument()
  })
})
