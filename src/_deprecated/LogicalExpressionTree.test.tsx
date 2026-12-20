import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import LogicalExpressionTree from './LogicalExpressionTree'

describe('LogicalExpressionTree shell (C-39)', () => {
  it('delete creates a new expression and leaves the given one untouched', () => {
    const expression: LogicalExpression = {
      matchAll: true,
      negate: false,
      subTree: [],
      predicates: [
        { fieldName: 'Name', operator: '==', valueSerialized: '"a"' },
        { fieldName: 'Name', operator: '==', valueSerialized: '"b"' },
      ],
    }
    const frozenPredicates = [...expression.predicates]
    const onUpdateExpression = vi.fn()
    render(
      <LogicalExpressionTree
        expression={expression}
        fields={[{ name: 'Name', type: 'String' } as any]}
        fkRelations={[]}
        onUpdateExpression={onUpdateExpression}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Remove condition 1' }))
    const updated: LogicalExpression = onUpdateExpression.mock.lastCall![0]
    expect(updated).not.toBe(expression)
    expect(updated.predicates).toHaveLength(1)
    expect(updated.predicates[0].valueSerialized).toBe('"b"')
    expect(expression.predicates).toEqual(frozenPredicates)
  })
})
