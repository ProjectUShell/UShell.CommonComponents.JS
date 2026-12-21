import React from 'react'
import Calendar, { CalendarProps } from '../calendar/Calendar'
import { CalendarBindingProps, useCalendarRecords } from './useCalendarRecords'

export interface DataSourceCalendarProps<T = any>
  extends
    CalendarBindingProps<T>,
    Pick<
      CalendarProps<T>,
      | 'view'
      | 'defaultView'
      | 'onViewChange'
      | 'views'
      | 'weekends'
      | 'weekNumbers'
      | 'hours'
      | 'workingHours'
      | 'snapMinutes'
    > {}

/**
 * Calendar of an `IDataSource` (FUSE-fx repository): only the visible days are loaded, moving saves at once
 * with "Undo", a click opens the form of the record.
 *
 * @example
 * <DataSourceCalendar dataSource={tasks} dataSourceManager={manager} startField='DueDate' categoryField='Priority' />
 */
function DataSourceCalendar<T = any>(props: DataSourceCalendarProps<T>) {
  const { viewProps, messages, form } = useCalendarRecords<T>(props, {
    openEnd: false,
    noun: 'entry',
  })
  return (
    <div className='flex h-full min-h-0 flex-col gap-2'>
      {messages}
      <div className='min-h-0 flex-1'>
        <Calendar<T> {...(props as Omit<typeof props, keyof typeof viewProps>)} {...viewProps} />
      </div>
      {form}
    </div>
  )
}

export default DataSourceCalendar
