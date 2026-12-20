import React, { useState } from 'react'
import { FieldSchema, RelationSchema } from 'fusefx-modeldescription'
import { LogicalExpression } from 'fusefx-repositorycontract'
import FilterBuilder from '../binding/FilterBuilder'
import Button from '../controls/Button'
import { IDataSourceManagerWidget } from '../components/guifad/_Templates/IDataSourceManagerWidget'
import { legacyFilterFields, legacyLookupLoader } from './legacyFilterFields'

/**
 * @deprecated use `FilterBuilder`, or `DataSourceTable` with `advancedFilter` (filters as chips).
 * Shell with the props of the former guifad LogicalExpressionEditor: a FilterBuilder with
 * Cancel / Apply; Apply hands out the expression. The `classNameBg*` props are ignored.
 */
const LogicalExpressionEditor: React.FC<{
  intialExpression: LogicalExpression | null
  onUpdateExpression: (e: LogicalExpression) => void
  fields: FieldSchema[]
  fkRelations: RelationSchema[]
  dataSourceManagerForNavigations?: IDataSourceManagerWidget
  classNameBg?: string
  classNameBgInput?: string
  classNameBgInputHover?: string
  classNameBgInputHoverDark?: string
}> = ({ intialExpression, onUpdateExpression, fields, fkRelations, dataSourceManagerForNavigations }) => {
  const [draft, setDraft] = useState<LogicalExpression | null>(intialExpression)
  // a new filter starts empty again after Apply, an edited one keeps showing it
  const [version, setVersion] = useState(0)
  const apply = () => {
    if (!draft) return
    onUpdateExpression(JSON.parse(JSON.stringify(draft)))
    if (!intialExpression) {
      setDraft(null)
      setVersion((v) => v + 1)
    }
  }
  return (
    <div
      className='UShell_LogicalExpressionEditor flex flex-col gap-2 rounded-panel border border-border bg-surface p-2 shadow-overlay'
      onKeyDown={(e) => {
        if (e.key == 'Enter' && draft && (e.target as HTMLElement).tagName != 'BUTTON') apply()
      }}
    >
      <FilterBuilder
        key={version}
        fields={legacyFilterFields(fields, fkRelations, dataSourceManagerForNavigations)}
        defaultValue={intialExpression}
        loadLookupOptions={legacyLookupLoader(dataSourceManagerForNavigations)}
        onChange={(e) => setDraft(e)}
      />
      <div className='flex justify-end gap-2 border-t border-border pt-2'>
        <Button
          size='small'
          variant='secondary'
          onClick={() => {
            setDraft(intialExpression)
            setVersion((v) => v + 1)
          }}
        >
          Cancel
        </Button>
        <Button size='small' variant='primary' disabled={!draft} onClick={apply}>
          Apply
        </Button>
      </div>
    </div>
  )
}

export default LogicalExpressionEditor
