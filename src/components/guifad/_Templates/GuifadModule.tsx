import React, { useState } from 'react'
import { IWidget } from 'ushell-modulebase'
import { guifadEventsOf } from '../guifadEvents'
import { useRecordsChanged } from '../../../modules/moduleRuntime'
import Guifad from './Guifad'

/**
 * Guifad as widget of the shell. Fields of the unit of work: `entityName` (or `rootEntityName`), `record`,
 * `layoutDescription`, `pageSizes`, `labelPosition`, `formStyleType`, `events` (see the standard module
 * 'guifad').
 */
const GuifadModule: React.FC<{ widget: IWidget; record?: any }> = ({ widget, record }) => {
  const uow: any = widget.state.unitOfWork
  const entityName: string = uow?.entityName ?? uow?.rootEntityName
  const [reloadTrigger, setReloadTrigger] = useState(0)
  useRecordsChanged(entityName, () => setReloadTrigger((n) => n + 1))
  return (
    <Guifad
      rootEntityName={entityName}
      dataSourceManager={widget.widgetHost}
      record={uow?.record || record || undefined}
      layoutDescription={uow?.layoutDescription}
      pageSizes={uow?.pageSizes}
      labelPosition={uow?.labelPosition}
      formStyleType={uow?.formStyleType}
      reloadTrigger={reloadTrigger}
      {...guifadEventsOf(widget, entityName)}
      uow={uow}
      persistUow={(uow) => {
        widget.state.unitOfWork = uow
        widget.widgetHost.populateChangedState(widget.state)
      }}
    ></Guifad>
  )
}

export default GuifadModule
