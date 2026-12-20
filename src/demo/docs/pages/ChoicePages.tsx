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
      <Example
        title='States'
        description='Unchecked, checked, indeterminate - each also disabled.'
        code={region(raw, 'CheckboxStates')}
      >
        <ex.CheckboxStates />
      </Example>
      <Example
        title='Label and description'
        description='Without visible label (aria-label, e.g. in a table row), with label, with label and description.'
        code={region(raw, 'CheckboxLabels')}
        layout='column'
      >
        <ex.CheckboxLabels />
      </Example>
      <Example
        title='Invalid and required'
        description='invalid marks the box red; inside a FormField the error text is linked and the state is set automatically.'
        code={region(raw, 'CheckboxValidation')}
        layout='column'
      >
        <ex.CheckboxValidation />
      </Example>
      <Example
        title='Controlled and uncontrolled'
        description='checked + onChange, or defaultChecked when the form reads the value later.'
        code={region(raw, 'CheckboxControlled')}
        layout='column'
      >
        <ex.CheckboxControlled />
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
          {
            name: 'invalid / disabled / required',
            type: 'boolean',
            description: 'States; taken from a surrounding FormField when not set.',
          },
          {
            name: 'id',
            type: 'string',
            description: 'Id of the input (else FormField / generated).',
          },
          { name: 'className', type: 'string', description: 'Classes of the outer element.' },
          {
            name: '...',
            type: 'InputHTMLAttributes',
            description: 'name, value, aria-label, ...; the ref points to the input.',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable rows={[['Space', 'Toggles the checkbox (native input).']]} />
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
      <Example title='On, off, disabled' code={region(raw, 'SwitchStates')}>
        <ex.SwitchStates />
      </Example>
      <Example
        title='Sizes'
        description='medium (default) and small for dense lists.'
        code={region(raw, 'SwitchSizes')}
      >
        <ex.SwitchSizes />
      </Example>
      <Example
        title='Label position'
        description='labelPosition="start" puts the text before the switch, e.g. in settings lists.'
        code={region(raw, 'SwitchLabelPosition')}
        layout='column'
      >
        <ex.SwitchLabelPosition />
      </Example>
      <Example
        title='Label and description'
        description='Without visible label (aria-label), with label, with label and description.'
        code={region(raw, 'SwitchLabels')}
        layout='column'
      >
        <ex.SwitchLabels />
      </Example>
      <Example
        title='Controlled and uncontrolled'
        description='The change takes effect at once - react to onChange, not to a save button.'
        code={region(raw, 'SwitchControlled')}
        layout='column'
      >
        <ex.SwitchControlled />
      </Example>
      <Example
        title='Invalid and required'
        description='In a FormField with error / required, or directly with invalid / required.'
        code={region(raw, 'SwitchValidation')}
        layout='column'
      >
        <ex.SwitchValidation />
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
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Not switchable; taken from a FormField when not set.',
          },
          {
            name: 'invalid / required',
            type: 'boolean',
            default: 'false',
            description:
              'Red border and aria-invalid / a "*" and aria-required; taken from a FormField when not set.',
          },
          { name: 'id', type: 'string', description: 'Id of the switch button.' },
          { name: 'className', type: 'string', description: 'Classes of the outer element.' },
          {
            name: '...',
            type: 'ButtonHTMLAttributes',
            description: 'aria-label, name, ...; the ref points to the button (role switch).',
          },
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
      <Example
        title='Orientation'
        description='vertical (default) for longer labels, horizontal for two to four short ones.'
        code={region(raw, 'RadioOrientation')}
      >
        <ex.RadioOrientation />
      </Example>
      <Example
        title='Disabled'
        description='A single option, the whole group, or via a disabled FormField.'
        code={region(raw, 'RadioStates')}
      >
        <ex.RadioStates />
      </Example>
      <Example
        title='Required and invalid'
        description='Error from the FormField or the invalid prop; nothing is selected at the start.'
        code={region(raw, 'RadioValidation')}
      >
        <ex.RadioValidation />
      </Example>
      <Example
        title='Without FormField'
        description='label gives the group its accessible name, name sets the html name of the radios.'
        code={region(raw, 'RadioStandalone')}
      >
        <ex.RadioStandalone />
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
          {
            name: 'disabled / invalid / required',
            type: 'boolean',
            description: 'States of the whole group; taken from a FormField when not set.',
          },
          {
            name: 'name',
            type: 'string',
            default: 'generated',
            description: 'html name of the radios.',
          },
          { name: 'id', type: 'string', description: 'Id of the group element.' },
          { name: 'className', type: 'string', description: 'Classes of the group element.' },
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
        title='Basic'
        description='A few options and a placeholder; value is null until something is chosen.'
        code={region(raw, 'SelectBasic')}
      >
        <ex.SelectBasic />
      </Example>
      <Example
        title='Search on and off'
        description='searchable overrides the automatic rule (search from 8 options on).'
        code={region(raw, 'SelectSearchable')}
      >
        <ex.SelectSearchable />
      </Example>
      <Example
        title='Groups, descriptions, disabled options'
        description='Options with the same group are listed under a header; disabled options are skipped by the keyboard.'
        code={region(raw, 'SelectGroups')}
      >
        <ex.SelectGroups />
      </Example>
      <Example
        title='Clearable'
        description='A clear button appears while a value is selected; onChange gets null.'
        code={region(raw, 'SelectClearable')}
      >
        <ex.SelectClearable />
      </Example>
      <Example title='Sizes' code={region(raw, 'SelectSizes')}>
        <ex.SelectSizes />
      </Example>
      <Example title='Disabled, read-only, invalid, required' code={region(raw, 'SelectStates')}>
        <ex.SelectStates />
      </Example>
      <Example
        title='Empty state'
        description='noOptionsText is shown when there are no options or the search finds nothing.'
        code={region(raw, 'SelectEmpty')}
      >
        <ex.SelectEmpty />
      </Example>
      <Example
        title='Lists of values: copy and paste (copyPaste)'
        description='Pasting several values (separated by valueSeparator, new lines or tabs) selects the matching options by value or label; "Copy" copies the selected values.'
        code={region(raw, 'SelectCopyPaste')}
      >
        <ex.SelectCopyPaste />
      </Example>
      <Example
        title='Selected only (showSelectedOnlyToggle)'
        description='Shows only the selected options in the list - helpful with long lists.'
        code={region(raw, 'SelectSelectedOnly')}
      >
        <ex.SelectSelectedOnly />
      </Example>
      <Example
        title='Multiple selection'
        description='Selected values become chips; Backspace removes the last one; "Select all" works on the filtered list.'
        code={region(raw, 'MultiSelectExample')}
      >
        <ex.MultiSelectExample />
      </Example>
      <Example
        title='Multiple: chips, clear, states'
        description='maxChips limits the visible chips; clearable, disabled and read-only work as for single selection.'
        code={region(raw, 'MultiSelectVariants')}
      >
        <ex.MultiSelectVariants />
      </Example>
      <Example
        title='Server search and loading'
        description='filterLocally={false} + onSearchChange: the options come from the server; loading shows a spinner.'
        code={region(raw, 'SelectServerSearch')}
      >
        <ex.SelectServerSearch />
      </Example>
      <Example
        title='Own option rendering'
        description='renderOption draws each option; selected and active come as state.'
        code={region(raw, 'SelectRenderOption')}
      >
        <ex.SelectRenderOption />
      </Example>
      <Example
        title='List size'
        description='minListWidth for narrow controls, maxListHeight for long lists.'
        code={region(raw, 'SelectListSize')}
      >
        <ex.SelectListSize />
      </Example>
      <Example
        title='Open on focus and events'
        description='openOnFocus opens the list when tabbing in; onOpenChange and onBlur report the state.'
        code={region(raw, 'SelectBehaviour')}
      >
        <ex.SelectBehaviour />
      </Example>
      <Example
        title='Object values'
        description='Values may be objects; they are compared by content, so new objects from the server still match.'
        code={region(raw, 'SelectObjectValues')}
      >
        <ex.SelectObjectValues />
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
            name: 'copyPaste / valueSeparator',
            type: 'boolean / string',
            default: "false / ','",
            description: 'multiple only: paste a list of values, copy the selected ones.',
          },
          {
            name: 'showSelectedOnlyToggle',
            type: 'boolean',
            default: 'false',
            description: 'multiple only: "Selected only" in the list.',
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
            name: 'onOpenChange',
            type: '(open: boolean) => void',
            description: 'Called when the list opens or closes.',
          },
          { name: 'onBlur', type: '() => void', description: 'Called when the input loses focus.' },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: 'As TextInput.',
          },
          {
            name: 'invalid / disabled / readOnly / required / autoFocus',
            type: 'boolean',
            description: 'As TextInput; readOnly shows the value without list and chevron.',
          },
          {
            name: 'aria-label',
            type: 'string',
            description: 'Accessible name if there is no FormField label.',
          },
          {
            name: 'id / className',
            type: 'string',
            description: 'Id of the input / classes of the frame (e.g. a width).',
          },
          {
            name: 'legacyStyleType / legacyBgClassName',
            type: 'number / string',
            deprecated: true,
            description: 'Only for the shells of old components (underlined/outlined, background).',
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
        <InlineCode>DropdownMultiSelect</InlineCode> is a shell over Select with{' '}
        <InlineCode>multiple</InlineCode>, <InlineCode>copyPaste</InlineCode> and{' '}
        <InlineCode>showSelectedOnlyToggle</InlineCode> (same props and handle);{' '}
        <InlineCode>MultiSelect</InlineCode> is a shell over CheckboxGroup.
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
      <Example
        title='All placements'
        description='Preferred side; the tooltip flips and shifts at the viewport edge.'
        code={region(rawOverlay, 'TooltipPlacements')}
      >
        <ov.TooltipPlacements />
      </Example>
      <Example
        title='Delay'
        description='Default 400 ms; keyboard focus shows it at once.'
        code={region(rawOverlay, 'TooltipDelay')}
      >
        <ov.TooltipDelay />
      </Example>
      <Example
        title='Rich content and max width'
        description='content can be any element; maxWidth limits the width (default min(70vw, 600px)).'
        code={region(rawOverlay, 'TooltipRichContent')}
      >
        <ov.TooltipRichContent />
      </Example>
      <Example
        title='Interactive'
        description='interactive keeps the tooltip open while the pointer moves onto it, so a link inside can be clicked.'
        code={region(rawOverlay, 'TooltipInteractive')}
      >
        <ov.TooltipInteractive />
      </Example>
      <Example
        title='Explaining a disabled button'
        description='Disabled buttons get no pointer events - wrap them in a focusable span.'
        code={region(rawOverlay, 'TooltipDisabledTrigger')}
      >
        <ov.TooltipDisabledTrigger />
      </Example>
      <Example
        title='Disabled tooltip'
        description='disabled turns the tooltip off without changing the tree.'
        code={region(rawOverlay, 'TooltipToggle')}
      >
        <ov.TooltipToggle />
      </Example>
      <Example
        title='Trigger by ref'
        description='reference attaches the tooltip to an element held by a ref instead of wrapping it.'
        code={region(rawOverlay, 'TooltipReference')}
      >
        <ov.TooltipReference />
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
          {
            name: 'maxWidth',
            type: 'string | number',
            default: "'min(70vw, 600px)'",
            description: 'Maximal width of the tooltip.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Never shows the tooltip.',
          },
          { name: 'className', type: 'string', description: 'Classes of the tooltip panel.' },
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
      <Example
        title='Placements'
        description='Preferred side; flips and shifts at the viewport edge.'
        code={region(rawOverlay, 'PopoverPlacements')}
      >
        <ov.PopoverPlacements />
      </Example>
      <Example
        title='Controlled'
        description='open + onOpenChange: open it from elsewhere and close it after saving.'
        code={region(rawOverlay, 'PopoverControlled')}
      >
        <ov.PopoverControlled />
      </Example>
      <Example
        title='Match trigger width'
        description='matchTriggerWidth makes the panel at least as wide as the trigger.'
        code={region(rawOverlay, 'PopoverMatchWidth')}
      >
        <ov.PopoverMatchWidth />
      </Example>
      <Example
        title='Unstyled'
        description='unstyled removes padding, border and background for an own panel layout (via className).'
        code={region(rawOverlay, 'PopoverUnstyled')}
      >
        <ov.PopoverUnstyled />
      </Example>
      <Example
        title='Roles and focus'
        description='focusPanel={false} keeps the focus on the trigger; role="menu" sets menu semantics; dialogs move the focus into the panel.'
        code={region(rawOverlay, 'PopoverFocus')}
      >
        <ov.PopoverFocus />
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
          {
            name: 'focusPanel',
            type: 'boolean',
            default: "true for role 'dialog'",
            description: 'Moves the focus into the panel when it opens.',
          },
          {
            name: 'returnFocus',
            type: 'boolean',
            default: 'true',
            description: 'Returns the focus to the trigger when it closes.',
          },
          { name: 'className', type: 'string', description: 'Classes of the panel.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Enter / Space', 'On the trigger: opens / closes the panel.'],
          ['Tab', 'Moves through the panel content.'],
          ['Esc', 'Closes the panel; the focus returns to the trigger.'],
        ]}
      />
    </Section>
  </DocPage>
)

export const CheckboxGroupPage = () => (
  <DocPage
    title='CheckboxGroup'
    status='new'
    lead='Several choices out of a few visible options - the multi selection counterpart of RadioGroup.'
    imports={['CheckboxGroup']}
  >
    <Section title='Examples'>
      <Example
        title='Basic'
        description='Controlled; the values come in the order of the options. Options may have a description or be disabled.'
        code={region(raw, 'CheckboxGroupBasic')}
        layout='column'
      >
        <ex.CheckboxGroupBasic />
      </Example>
      <Example
        title='Horizontal'
        description='orientation="horizontal" for short labels; uncontrolled with defaultValue.'
        code={region(raw, 'CheckboxGroupHorizontal')}
      >
        <ex.CheckboxGroupHorizontal />
      </Example>
      <Example
        title='Select all and scrolling'
        description='showSelectAll adds "Select all" / "None" and the count; maxHeight lets longer lists scroll.'
        code={region(raw, 'CheckboxGroupSelectAll')}
      >
        <ex.CheckboxGroupSelectAll />
      </Example>
      <Example
        title='Disabled, required / invalid, own label'
        code={region(raw, 'CheckboxGroupStates')}
      >
        <ex.CheckboxGroupStates />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'options',
            type: '{ value, label, description?, disabled? }[]',
            description: 'The choices.',
          },
          {
            name: 'value / defaultValue',
            type: 'T[]',
            description: 'Checked values (controlled / uncontrolled).',
          },
          {
            name: 'onChange',
            type: '(values: T[]) => void',
            description: 'Called with the checked values in the order of the options.',
          },
          {
            name: 'orientation',
            type: "'vertical' | 'horizontal'",
            default: "'vertical'",
            description: 'Direction of the options.',
          },
          {
            name: 'showSelectAll',
            type: 'boolean',
            default: 'false',
            description: '"Select all" / "None" and the count above the options.',
          },
          { name: 'maxHeight', type: 'number', description: 'Height in px; the options scroll.' },
          {
            name: 'label',
            type: 'string',
            description: 'Accessible name of the group if there is no FormField label.',
          },
          {
            name: 'disabled / invalid / required',
            type: 'boolean',
            default: 'false',
            description: 'Taken from a FormField when not set.',
          },
          { name: 'id / className', type: 'string', description: 'Id of the group, classes.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'Moves from option to option (each is a checkbox in a role="group").'],
          ['Space', 'Toggles the focused option.'],
        ]}
      />
    </Section>
    <Guidelines
      dos={[
        'Use it for up to about seven options that should all be visible.',
        'Give the group a label (FormField or label prop).',
      ]}
      donts={[
        'Do not use it for long or growing lists - use Select with multiple.',
        'Do not use it for one yes/no choice - use a Checkbox or Switch.',
      ]}
    />
  </DocPage>
)
