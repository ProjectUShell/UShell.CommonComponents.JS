import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import LogicalExpressionTree from './LogicalExpressionTree'

describe('LogicalExpressionTree (C-39)', () => {
  it('delete creates a new expression and leaves the given one untouched', () => {
    const expression: LogicalExpression = {
      matchAll: true,
      negate: false,
      subTree: [],
      predicates: [
        { fieldName: 'Name', operator: '=', valueSerialized: 'a' },
        { fieldName: 'Name', operator: '=', valueSerialized: 'b' },
      ],
    }
    const frozenPredicates = [...expression.predicates]
    const onUpdateExpression = vi.fn()
    const { container } = render(
      <LogicalExpressionTree
        expression={expression}
        fields={[{ name: 'Name', type: 'String' } as any]}
        fkRelations={[]}
        onUpdateExpression={onUpdateExpression}
      />,
    )
    const deleteButton = container.querySelector('button.text-red-400') as HTMLElement
    fireEvent.click(deleteButton)
    const updated: LogicalExpression = onUpdateExpression.mock.calls[0][0]
    expect(updated).not.toBe(expression)
    expect(updated.predicates).toHaveLength(1)
    expect(updated.predicates[0].valueSerialized).toBe('b')
    expect(expression.predicates).toEqual(frozenPredicates)
  })
})
