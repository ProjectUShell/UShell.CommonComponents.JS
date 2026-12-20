import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/ChoiceExamples'
import * as ov from '../examples/OverlayExamples'

const raw: string = require('!!raw-loader!../examples/ChoiceExamples.tsx').default
const rawOverlay: string = require('!!raw-loader!../examples/OverlayExamples.tsx').default

export const CheckboxPage = () => (
  <DocPage
    title='Checkbox'
    status='new'
    lead='Yes/no options in forms and selections of several items.'
    imports={['Checkbox']}
  >
    <Section title='Examples'>
      <Example
        title='Group with "all" (indeterminate), error, disabled'
        code={region(raw, 'CheckboxExample')}
      >
        <ex.CheckboxExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'checked / defaultChecked',
            type: 'boolean',
            description: 'Controlled or uncontrolled state.',
          },
          {
            name: 'onChange',
            type: '(checked: boolean, event?) => void',
            description: 'Called on toggle.',
          },
          {
            name: 'indeterminate',
            type: 'boolean',
            default: 'false',
            description: 'Dash for "partly selected".',
          },
          {
            name: 'label / description',
            type: 'ReactNode',
            description: 'Text beside the box (clickable) and a smaller line below.',
          },
          { name: 'invalid / disabled / required', type: 'boolean', description: 'States.' },
        ]}
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use a checkbox for choices that are saved with the form.',
          'Phrase the label positively ("Send copy").',
        ]}
        donts={[
          'Checkboxes for settings that take effect immediately - use Switch.',
          'Negative labels ("Do not send").',
        ]}
      />
    </Section>
  </DocPage>
)

export const SwitchPage = () => (
  <DocPage
    title='Switch'
    status='new'
    lead='On/off toggle for settings that take effect immediately.'
    imports={['Switch']}
  >
    <Section title='Examples'>
      <Example title='States and sizes' code={region(raw, 'SwitchExample')}>
        <ex.SwitchExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'checked / defaultChecked',
            type: 'boolean',
            description: 'Controlled or uncontrolled state.',
          },
          {
            name: 'onChange',
            type: '(checked: boolean) => void',
            description: 'Called on toggle.',
          },
          {
            name: 'label / description',
            type: 'ReactNode',
            description: 'Text beside the switch.',
          },
          {
            name: 'labelPosition',
            type: "'start' | 'end'",
            default: "'end'",
            description: 'Side of the label.',
          },
          { name: 'size', type: "'small' | 'medium'", default: "'medium'", description: 'Size.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable rows={[['Space / Enter', 'Toggles (role="switch", aria-checked).']]} />
    </Section>
  </DocPage>
)

export const RadioGroupPage = () => (
  <DocPage
    title='RadioGroup'
    status='new'
    lead='One choice out of a few options that should all be visible. For more than about five options use Select.'
    imports={['RadioGroup']}
  >
    <Section title='Examples'>
      <Example
        title='Horizontal and with descriptions'
        code={region(raw, 'RadioExample')}
        layout='column'
      >
        <ex.RadioExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'options',
            type: 'RadioOption[]',
            description: '{ value, label, description?, disabled? }',
          },
          { name: 'value / defaultValue', type: 'T', description: 'Selected value.' },
          {
            name: 'onChange',
            type: '(value: T) => void',
            description: 'Called with the chosen value.',
          },
          {
            name: 'orientation',
            type: "'vertical' | 'horizontal'",
            default: "'vertical'",
            description: 'Layout.',
          },
          {
            name: 'label',
            type: 'string',
            description: 'Accessible name if there is no FormField label.',
          },
          { name: 'disabled / invalid / required', type: 'boolean', description: 'States.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'Into the group (to the selected option) and out of it.'],
          ['↓ / ↑ / → / ←', 'Moves the selection.'],
        ]}
      />
    </Section>
  </DocPage>
)

export const SelectPage = () => (
  <DocPage
    title='Select'
    status='new'
    lead='Choose one value - or several with multiple - from a list: search, groups, descriptions, icons, chips and keyboard support.'
    imports={['Select']}
  >
    <Section title='Examples'>
      <Example
        title='Single selection'
        description='Search appears automatically with more than 7 options (searchable to force it). Options can be grouped, described and disabled.'
        code={region(raw, 'SelectExample')}
      >
        <ex.SelectExample />
      </Example>
      <Example
        title='Multiple selection'
        description='Selected values become chips; Backspace removes the last one; "Select all" works on the filtered list.'
        code={region(raw, 'MultiSelectExample')}
      >
        <ex.MultiSelectExample />
      </Example>
      <Example
        title='Footer'
        description='Extra content below the options, e.g. creating a new entry.'
        code={region(raw, 'SelectFooterExample')}
      >
        <ex.SelectFooterExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'options',
            type: 'SelectOption<T>[]',
            description: '{ value, label, description?, disabled?, group?, icon? }',
          },
          {
            name: 'multiple',
            type: 'boolean',
            default: 'false',
            description: 'Several values: value is T[] and onChange gets T[].',
          },
          {
            name: 'value / defaultValue',
            type: 'T | null  /  T[]',
            description: 'Selection. Objects are compared by content.',
          },
          {
            name: 'onChange',
            type: '(value, option) => void',
            description: 'Called with the value(s) and the option(s).',
          },
          {
            name: 'searchable',
            type: 'boolean',
            default: 'options > 7',
            description: 'Text input that filters the options.',
          },
          { name: 'clearable', type: 'boolean', default: 'false', description: 'Clear button.' },
          {
            name: 'onSearchChange / filterLocally',
            type: '(text) => void / boolean',
            default: '– / true',
            description: 'Search on the server: set filterLocally=false and update options.',
          },
          {
            name: 'loading',
            type: 'boolean',
            default: 'false',
            description: 'Spinner in the list.',
          },
          { name: 'footer', type: 'ReactNode', description: 'Content below the options.' },
          {
            name: 'renderOption',
            type: '(option, { selected, active }) => ReactNode',
            description: 'Own rendering of an option.',
          },
          {
            name: 'maxChips / showSelectAll',
            type: 'number / boolean',
            default: '3 / false',
            description: 'multiple only.',
          },
          {
            name: 'maxListHeight / minListWidth',
            type: 'number',
            default: '320 / control width',
            description: 'Size of the list.',
          },
          { name: 'placeholder', type: 'string', description: 'Text while nothing is selected.' },
          {
            name: 'noOptionsText',
            type: 'string',
            default: "'No matches'",
            description: 'Text when the search finds nothing.',
          },
          {
            name: 'openOnFocus',
            type: 'boolean',
            default: 'false',
            description: 'Opens the list when the control gets the focus.',
          },
          {
            name: 'size / invalid / disabled / readOnly / required / autoFocus',
            type: '',
            description: 'As TextInput.',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['↓ / ↑', 'Opens the list / moves the active option (skips disabled ones).'],
          ['Home / End', 'First / last option.'],
          ['Enter', 'Selects the active option (multiple: toggles it).'],
          ['Esc', 'Closes the list.'],
          ['Backspace', 'multiple: removes the last chip when the search is empty.'],
          ['typing', 'Filters (when searchable).'],
        ]}
      />
    </Section>
    <Callout title='Replaces DropdownSelect'>
      <p>
        <InlineCode>DropdownSelect</InlineCode> is deprecated and now a shell over Select with the
        same props (<InlineCode>initialOption</InlineCode>, <InlineCode>onOptionSet</InlineCode>,{' '}
        <InlineCode>isControlled</InlineCode>, ...).
        <InlineCode>DropdownMultiSelect</InlineCode> follows the theme but still has its own
        implementation.
      </p>
    </Callout>
  </DocPage>
)

export const TooltipPage = () => (
  <DocPage
    title='Tooltip'
    status='new'
    lead='Short explanation of a control on hover and keyboard focus.'
    imports={['Tooltip']}
  >
    <Section title='Examples'>
      <Example
        title='Placements, multi-line, IconButton'
        code={region(rawOverlay, 'TooltipExample')}
      >
        <ov.TooltipExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'content',
            type: 'ReactNode | string',
            description: 'What the tooltip shows; strings keep line breaks.',
          },
          {
            name: 'children',
            type: 'ReactElement',
            description: 'The trigger (one element that can hold a ref).',
          },
          {
            name: 'reference',
            type: 'RefObject<HTMLElement>',
            description: 'Alternative trigger held by a ref.',
          },
          {
            name: 'placement',
            type: "'top' | 'bottom' | 'left' | 'right' | '...-start' | '...-end'",
            default: "'top'",
            description: 'Preferred side; flips at the viewport edge.',
          },
          {
            name: 'delay',
            type: 'number',
            default: '400',
            description: 'Delay before showing (ms).',
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'false',
            description: 'Stays open while the pointer is on it.',
          },
          { name: 'maxWidth / disabled / className', type: '', description: 'As usual.' },
          {
            name: 'targetId',
            type: 'string',
            deprecated: true,
            description:
              'Old id-based use: the trigger is the element with this id and children is the content.',
          },
        ]}
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Explain what a control does or why it is disabled.',
          'Keep it to one short sentence.',
        ]}
        donts={[
          'Information the user needs to complete a task - put it into the page.',
          'Interactive content without interactive.',
        ]}
      />
    </Section>
  </DocPage>
)

export const PopoverPage = () => (
  <DocPage
    title='Popover'
    status='new'
    lead='Floating panel opened by a click: filters, column choosers, small forms. Closes on outside click and Escape and keeps the focus inside.'
    imports={['Popover']}
  >
    <Section title='Examples'>
      <Example title='Filter panel' code={region(rawOverlay, 'PopoverExample')}>
        <ov.PopoverExample />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'children',
            type: 'ReactElement',
            description: 'The trigger; a click toggles the panel.',
          },
          {
            name: 'content',
            type: 'ReactNode | (close) => ReactNode',
            description: 'Panel content.',
          },
          {
            name: 'open / onOpenChange / defaultOpen',
            type: 'boolean',
            description: 'Controlled or uncontrolled.',
          },
          {
            name: 'placement',
            type: 'Placement',
            default: "'bottom-start'",
            description: 'Preferred side.',
          },
          {
            name: 'role',
            type: "'dialog' | 'menu' | 'listbox'",
            default: "'dialog'",
            description: 'Aria roles of trigger and panel.',
          },
          {
            name: 'matchTriggerWidth',
            type: 'boolean',
            default: 'false',
            description: 'Panel at least as wide as the trigger.',
          },
          {
            name: 'unstyled',
            type: 'boolean',
            default: 'false',
            description: 'No padding, border and background.',
          },
        ]}
      />
    </Section>
  </DocPage>
)
