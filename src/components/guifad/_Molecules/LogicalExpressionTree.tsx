import React, { useEffect, useState } from 'react'
import RelationEditor from './RelationEditor'
import { FieldSchema, RelationSchema } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import TrashIcon from '../../../_Icons/TrashIcon'
import { getEmptyRelationElement, isRelationValid } from '../ExpressionService'
import { FieldPredicate } from 'fusefx-repositorycontract/lib/FieldPredicate'
import ChevrodnDownIcon from '../../../_Icons/ChevrodnDownIcon'
import { IDataSourceManagerBase } from 'ushell-modulebase'
import { IDataSourceManagerWidget } from '../_Templates/IDataSourceManagerWidget'

const LogicalExpressionTree: React.FC<{
  expression: LogicalExpression
  onUpdateExpression: (e: LogicalExpression) => void
  fields: FieldSchema[]
  fkRelations: RelationSchema[]
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
  classNameBg?: string
  classNameBgInput?: string
  classNameBgInputHover?: string
  classNameBgInputHoverDark?: string
}> = ({
  expression,
  fields,
  fkRelations,
  onUpdateExpression,
  dataSourceManagerForNavigations,
  classNameBg,
  classNameBgInput,
  classNameBgInputHover,
  classNameBgInputHoverDark,
}) => {
  // the expression is never mutated: every change creates new objects / arrays, so React re-renders
  // and an expression that was already applied (e.g. as filter) is not changed behind its back
  function onRelationUpdated(r: FieldPredicate, index: number) {
    onUpdateExpression({
      ...expression,
      predicates: expression.predicates.map((p, i) => (i === index ? r : p)),
    })
  }

  function deleteRelation(index: number) {
    onUpdateExpression({
      ...expression,
      predicates: expression.predicates.filter((_, i) => i !== index),
    })
  }

  function onExpressionUpdated(e: LogicalExpression, index: number) {
    let subTree: LogicalExpression[] =
      e.predicates.length == 0 && e.subTree.length == 0
        ? expression.subTree.filter((_, i) => i !== index)
        : expression.subTree.map((s, i) => (i === index ? e : s))
    let predicates: FieldPredicate[] = expression.predicates
    if (predicates.length == 0 && subTree.length == 1) {
      predicates = [...subTree[0].predicates]
      subTree = []
    }
    onUpdateExpression({ ...expression, predicates, subTree })
  }

  function appendRelation(
    r: FieldPredicate,
    index: number,
    operator: 'or' | 'and' | 'not' | 'atom' | '',
  ) {
    if ((expression.matchAll ? 'and' : 'or') == operator) {
      onUpdateExpression({
        ...expression,
        predicates: [...expression.predicates, getEmptyRelationElement()],
      })
    } else {
      const newExpressionArgument: LogicalExpression = {
        subTree: [],
        predicates: [r, getEmptyRelationElement()],
        matchAll: operator == 'and',
        negate: operator == 'not',
      }
      onUpdateExpression({
        ...expression,
        predicates: expression.predicates.filter((_, i) => i !== index),
        subTree: [newExpressionArgument, ...expression.subTree],
      })
    }
  }

  return (
    <div className={`UShell_LogicalExpressionTree p-2 rounded-md text-sm ${classNameBg || ''}`}>
      <div className='-ml-3'>
        <ChevrodnDownIcon rotate={135} size={1.5}></ChevrodnDownIcon>
      </div>

      {expression.predicates.map((a, i) => (
        <div key={i}>
          {i > 0 && <div>{expression.matchAll ? 'and' : 'or'}</div>}
          <div className='flex gap-1'>
            <RelationEditor
              fields={fields}
              fkRelations={fkRelations}
              initialRelation={a}
              onUpdateRelation={(r: FieldPredicate) => onRelationUpdated(r, i)}
              dataSourceManagerForNavigations={dataSourceManagerForNavigations}
              classNameBgInput={classNameBgInput}
              classNameBgInputHover={classNameBgInputHover}
              classNameBgInputHoverDark={classNameBgInputHoverDark}
            ></RelationEditor>

            {isRelationValid(a) && (
              <>
                <button className='text-red-400' onClick={(e) => deleteRelation(i)}>
                  <TrashIcon></TrashIcon>
                </button>
                <button className='underline' onClick={(e) => appendRelation(a, i, 'and')}>
                  And
                </button>
                <button className='underline' onClick={(e) => appendRelation(a, i, 'or')}>
                  Or
                </button>
              </>
            )}
          </div>
        </div>
      ))}
      {expression.predicates.length > 0 && expression.subTree.length > 0 && (
        <div>{expression.matchAll ? 'and' : 'or'}</div>
      )}
      {expression.subTree.map((e, i) => (
        <div key={i}>
          {i > 0 && <div>{expression.matchAll ? 'and' : 'or'}</div>}
          <LogicalExpressionTree
            fields={fields}
            fkRelations={fkRelations}
            expression={e}
            onUpdateExpression={(e: LogicalExpression) => onExpressionUpdated(e, i)}
            dataSourceManagerForNavigations={dataSourceManagerForNavigations}
          ></LogicalExpressionTree>
        </div>
      ))}
      <div className='-ml-3'>
        <ChevrodnDownIcon rotate={45} size={1.5}></ChevrodnDownIcon>
      </div>
    </div>
  )
}

export default LogicalExpressionTree
