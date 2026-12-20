import React from 'react'
import { Button, FormField, IconButton, Popover, Select, TextInput, Tooltip } from '../../../index'
import { FilterIcon, SettingsIcon } from './icons'

// #region TooltipExample
export const TooltipExample = () => (
  <>
    <Tooltip content='Recalculates all salaries of the month'>
      <Button>Recalculate</Button>
    </Tooltip>
    <Tooltip content={'Multi-line\ncontent keeps its line breaks'} placement='bottom'>
      <Button variant='subtle'>Bottom</Button>
    </Tooltip>
    <Tooltip content='Right' placement='right'>
      <Button variant='subtle'>Right</Button>
    </Tooltip>
    <IconButton icon={<SettingsIcon />} label='IconButton brings its own tooltip' />
  </>
)
// #endregion

// #region PopoverExample
export const PopoverExample = () => (
  <Popover
    content={(close) => (
      <div className='flex w-72 flex-col gap-3 p-1'>
        <FormField label='Name contains'>
          <TextInput placeholder='e.g. Müller' />
        </FormField>
        <FormField label='Department'>
          <Select
            options={[
              { value: 'hr', label: 'HR' },
              { value: 'fin', label: 'Finance' },
            ]}
          />
        </FormField>
        <div className='flex justify-end gap-2'>
          <Button size='small' variant='subtle' onClick={close}>
            Reset
          </Button>
          <Button size='small' variant='primary' onClick={close}>
            Apply
          </Button>
        </div>
      </div>
    )}
  >
    <Button icon={<FilterIcon />}>Filter</Button>
  </Popover>
)
// #endregion
