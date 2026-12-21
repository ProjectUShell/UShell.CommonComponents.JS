import { EntitySchema } from 'fusefx-modeldescription'
import { IWidget } from 'ushell-modulebase'
import {
  announceRecordsChanged,
  eventTarget,
  fireModuleEvent,
  recordArgs,
} from '../../modules/moduleRuntime'

/** connects the callbacks of the guifad with the commands of the use case (`events`) */
export function guifadEventsOf(widget: IWidget, entityName: string) {
  const layout: any = widget.state.unitOfWork?.layoutDescription
  const args = (record: any, entitySchema: EntitySchema) =>
    recordArgs({ entitySchema } as any, record, layout)
  return {
    canEnterRecord: (name: string): boolean =>
      !!eventTarget(widget, 'recordOpened', name, entityName),
    enterRecord: widget.state.unitOfWork?.events?.recordOpened
      ? (record: any, schema: EntitySchema): void => {
          fireModuleEvent(widget, 'recordOpened', args(record, schema), entityName)
        }
      : undefined,
    onRecordSaved: (record: any, schema: EntitySchema): void => {
      announceRecordsChanged(schema.name)
      fireModuleEvent(widget, 'saved', args(record, schema), entityName)
    },
  }
}
