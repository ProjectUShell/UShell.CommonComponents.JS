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
import * as ex from '../examples/ButtonExamples'

const raw: string = require('!!raw-loader!../examples/ButtonExamples.tsx').default

export const ButtonPage = () => (
  <DocPage
    title='Button'
    status='new'
    lead='Triggers an action. One primary button per view marks the main action; everything else is secondary or subtle.'
    imports={['Button']}
  >
    <Section title='Examples'>
      <Example
        title='Variants'
        description='primary for the main action, secondary (default) for further actions, subtle for toolbars and dense areas, danger for destructive actions.'
        code={region(raw, 'Variants')}
      >
        <ex.ButtonVariants />
      </Example>
      <Example
        title='With icon'
        description='An icon makes the action easier to find; it never replaces the text.'
        code={region(raw, 'Icons')}
      >
        <ex.ButtonIcons />
      </Example>
      <Example
        title='Icon position'
        description='iconPosition="end" puts the icon after the text, e.g. for "next" or dropdown-like actions.'
        code={region(raw, 'IconPositions')}
      >
        <ex.ButtonIconPositions />
      </Example>
      <Example
        title='Icon only'
        description='A Button without text needs an aria-label; for toolbars prefer IconButton, which brings a tooltip.'
        code={region(raw, 'IconOnly')}
      >
        <ex.ButtonIconOnly />
      </Example>
      <Example
        title='Sizes'
        description='medium follows the density of the theme; small and large are relative to it.'
        code={region(raw, 'Sizes')}
      >
        <ex.ButtonSizes />
      </Example>
      <Example
        title='Sizes with icon'
        description='The icon keeps its size; height and padding change.'
        code={region(raw, 'SizesWithIcon')}
      >
        <ex.ButtonSizesWithIcon />
      </Example>
      <Example
        title='Disabled'
        description='Every variant can be disabled; it is dimmed and does not react to the pointer.'
        code={region(raw, 'Disabled')}
      >
        <ex.ButtonDisabled />
      </Example>
      <Example
        title='Loading'
        description='While loading the button is disabled, shows a spinner and announces aria-busy. Click to try.'
        code={region(raw, 'Loading')}
      >
        <ex.ButtonLoading />
      </Example>
      <Example
        title='Loading in every variant'
        description='The spinner replaces the icon and uses the text color of the variant.'
        code={region(raw, 'LoadingVariants')}
      >
        <ex.ButtonLoadingVariants />
      </Example>
      <Example
        title='Full width'
        description='fullWidth stretches the button to its container, e.g. in narrow panels or on login pages.'
        code={region(raw, 'FullWidth')}
      >
        <ex.ButtonFullWidth />
      </Example>
      <Example
        title='In a form (type)'
        description='The default type is button; set type="submit" or "reset" explicitly.'
        code={region(raw, 'FormTypes')}
      >
        <ex.ButtonFormTypes />
      </Example>
      <Example
        title='Action row'
        description='Typical footer: a subtle destructive action on the left, Cancel and the one primary action on the right.'
        code={region(raw, 'ActionRow')}
      >
        <ex.ButtonActionRow />
      </Example>
      <Example
        title='As link (href)'
        description='With href the button renders an <a>: for navigation and downloads, not for actions. target="_blank" gets rel="noopener noreferrer"; a disabled link has no href and is out of the tab order.'
        code={region(raw, 'ButtonLinks')}
      >
        <ex.ButtonLinks />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'variant',
            type: "'primary' | 'secondary' | 'subtle' | 'danger'",
            default: "'secondary'",
            description: 'Visual emphasis.',
          },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: 'Height and padding; medium follows the theme density.',
          },
          { name: 'icon', type: 'ReactNode', description: 'Icon before (or after) the text.' },
          {
            name: 'iconPosition',
            type: "'start' | 'end'",
            default: "'start'",
            description: 'Side of the icon.',
          },
          {
            name: 'loading',
            type: 'boolean',
            default: 'false',
            description: 'Spinner instead of the icon, disabled, aria-busy.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Dimmed and not clickable.',
          },
          {
            name: 'href / target / rel / download',
            type: 'string / string / string / boolean | string',
            description: 'Renders a link that looks like a button (navigation, downloads).',
          },
          {
            name: 'fullWidth',
            type: 'boolean',
            default: 'false',
            description: 'Stretches to the container width.',
          },
          {
            name: 'type',
            type: "'button' | 'submit' | 'reset'",
            default: "'button'",
            description: (
              <>
                Unlike plain HTML the default is <InlineCode>button</InlineCode>, so a button inside
                a form does not submit it by accident.
              </>
            ),
          },
          {
            name: 'className',
            type: 'string',
            description: 'Extra classes (layout only, e.g. a margin).',
          },
          {
            name: '...',
            type: 'ButtonHTMLAttributes',
            description:
              'All other button attributes (onClick, aria-label, aria-*, ...); the ref points to the button element.',
          },
        ]}
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use exactly one primary button per view or dialog.',
          'Label with a verb: "Save", "Create invoice", "Export".',
          'Use danger for actions that delete or cannot be undone - and confirm them.',
        ]}
        donts={[
          'Several primary buttons next to each other.',
          'Generic labels like "OK" or "Yes" for important actions.',
          'Own colors via className - they ignore the look and the dark mode.',
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'Moves the focus to the button (visible focus ring in the primary color).'],
          ['Enter / Space', 'Triggers the button.'],
        ]}
      />
    </Section>
  </DocPage>
)

export const IconButtonPage = () => (
  <DocPage
    title='IconButton'
    status='new'
    lead='Square button with only an icon - for toolbars, table rows and compact places. The label is required: it is the accessible name and the tooltip.'
    imports={['IconButton']}
  >
    <Section title='Examples'>
      <Example
        title='Toolbar'
        description='subtle is the default. With pressed the button becomes a toggle (aria-pressed).'
        code={region(raw, 'IconButtons')}
      >
        <ex.IconButtons />
      </Example>
      <Example
        title='Variants'
        description='primary, secondary, subtle (default) and danger.'
        code={region(raw, 'IconButtonVariants')}
      >
        <ex.IconButtonVariants />
      </Example>
      <Example
        title='Sizes'
        description='small, medium and large - the square follows the control height of the theme.'
        code={region(raw, 'IconButtonSizes')}
      >
        <ex.IconButtonSizes />
      </Example>
      <Example
        title='Toggle'
        description='pressed marks an on/off state; change the label with the state if it describes the action.'
        code={region(raw, 'IconButtonToggle')}
      >
        <ex.IconButtonToggle />
      </Example>
      <Example
        title='Disabled'
        description='Disabled icon buttons show no tooltip.'
        code={region(raw, 'IconButtonDisabled')}
      >
        <ex.IconButtonDisabled />
      </Example>
      <Example
        title='Without tooltip'
        description='showTooltip={false} keeps the label as accessible name only, e.g. when a surrounding Tooltip explains more.'
        code={region(raw, 'IconButtonNoTooltip')}
      >
        <ex.IconButtonNoTooltip />
      </Example>
      <Example
        title='Row actions'
        description='Small icon buttons in a list; the label names the affected record.'
        code={region(raw, 'IconButtonRow')}
      >
        <ex.IconButtonRow />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'icon', type: 'ReactNode', description: 'The icon (an svg element).' },
          {
            name: 'label',
            type: 'string',
            description: 'Accessible name and tooltip text. Required.',
          },
          {
            name: 'variant',
            type: "'primary' | 'secondary' | 'subtle' | 'danger'",
            default: "'subtle'",
            description: 'Visual emphasis.',
          },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: 'Square size; medium = control height of the theme.',
          },
          {
            name: 'pressed',
            type: 'boolean',
            description: 'Toggle state (aria-pressed, highlighted).',
          },
          {
            name: 'showTooltip',
            type: 'boolean',
            default: 'true',
            description: 'Shows the label as tooltip (never while disabled).',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Dimmed, not clickable, no tooltip.',
          },
          {
            name: 'type',
            type: "'button' | 'submit' | 'reset'",
            default: "'button'",
            description: 'HTML type.',
          },
          {
            name: '...',
            type: 'ButtonHTMLAttributes',
            description: 'onClick, className, aria-*, ...; the ref points to the button element.',
          },
        ]}
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use well-known icons (edit, delete, filter, settings).',
          'Group related icon buttons in a toolbar.',
        ]}
        donts={[
          'Icon buttons for the main action of a view - use a Button with text.',
          'Icons whose meaning is not obvious without the tooltip.',
        ]}
      />
    </Section>
  </DocPage>
)

export const MenuButtonPage = () => (
  <DocPage
    title='MenuButton'
    status='new'
    lead='A button that opens a menu of actions - or any panel content, e.g. a small form.'
    imports={['MenuButton']}
  >
    <Section title='Examples'>
      <Example
        title='Menu and panel'
        description='items renders a menu (icons, hints, disabled and destructive entries, separators); children renders any content and get a close function.'
        code={region(raw, 'Menu')}
      >
        <ex.MenuButtons />
      </Example>
      <Example
        title='Basic menu'
        description='Each item calls its onClick; the menu closes and the focus returns to the button.'
        code={region(raw, 'MenuBasic')}
      >
        <ex.MenuBasic />
      </Example>
      <Example
        title='Item kinds'
        description='Icons, right-aligned hints (shortcuts), disabled items, a separator and a destructive item.'
        code={region(raw, 'MenuItemKinds')}
      >
        <ex.MenuItemKinds />
      </Example>
      <Example
        title='Variants'
        description='The button takes every Button variant and an optional icon.'
        code={region(raw, 'MenuVariants')}
      >
        <ex.MenuVariants />
      </Example>
      <Example title='Sizes' code={region(raw, 'MenuSizes')}>
        <ex.MenuSizes />
      </Example>
      <Example
        title='Disabled and without chevron'
        description='disabled blocks the menu; hideChevron removes the arrow, e.g. for an "Actions" button.'
        code={region(raw, 'MenuStates')}
      >
        <ex.MenuStates />
      </Example>
      <Example
        title='Placement'
        description='Preferred side of the menu; it flips when there is no room.'
        code={region(raw, 'MenuPlacements')}
      >
        <ex.MenuPlacements />
      </Example>
      <Example
        title='Panel content'
        description='children as a function gets close - here a column chooser that stays open while checking.'
        code={region(raw, 'MenuPanel')}
      >
        <ex.MenuPanel />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'label', type: 'ReactNode', description: 'Text of the button.' },
          {
            name: 'items',
            type: 'MenuItem[]',
            description: '{ label, onClick?, icon?, hint?, disabled?, danger?, separatorBefore? }',
          },
          {
            name: 'children',
            type: 'ReactNode | (close) => ReactNode',
            description: 'Panel content instead of items.',
          },
          { name: 'icon', type: 'ReactNode', description: 'Icon of the button.' },
          {
            name: 'variant',
            type: "'primary' | 'secondary' | 'subtle' | 'danger'",
            default: "'secondary'",
            description: 'As Button.',
          },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: 'As Button.',
          },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'As Button.' },
          {
            name: 'placement',
            type: 'Placement',
            default: "'bottom-start'",
            description: 'Preferred side of the menu; flips at the viewport edge.',
          },
          {
            name: 'hideChevron',
            type: 'boolean',
            default: 'false',
            description: 'Hides the arrow.',
          },
          { name: 'className', type: 'string', description: 'Classes of the button.' },
        ]}
      />
      <PropsTable
        title='MenuItem'
        rows={[
          { name: 'label', type: 'ReactNode', description: 'Text of the entry.' },
          { name: 'onClick', type: '() => void', description: 'Called after the menu closed.' },
          { name: 'icon', type: 'ReactNode', description: 'Icon before the text.' },
          { name: 'hint', type: 'ReactNode', description: 'Right-aligned, e.g. a shortcut.' },
          { name: 'disabled', type: 'boolean', description: 'Not selectable, skipped by arrows.' },
          { name: 'danger', type: 'boolean', description: 'Destructive (danger color).' },
          { name: 'separatorBefore', type: 'boolean', description: 'Line above the entry.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Enter / Space', 'Opens the menu, the focus moves to the first entry.'],
          ['↓ / ↑', 'Next / previous entry.'],
          ['Home / End', 'First / last entry.'],
          ['Esc', 'Closes the menu, the focus returns to the button.'],
        ]}
      />
    </Section>
    <Callout title='Replaces DropdownButton'>
      <p>
        <InlineCode>DropdownButton</InlineCode> is deprecated and now a thin shell over{' '}
        <InlineCode>Popover</InlineCode> with the same props.
      </p>
    </Callout>
  </DocPage>
)

export const SplitButtonPage = () => (
  <DocPage
    title='SplitButton'
    status='new'
    lead='A main action plus related variants in a menu, e.g. "Save" and "Save and close".'
    imports={['SplitButton']}
  >
    <Section title='Examples'>
      <Example title='Main action with variants' code={region(raw, 'Split')}>
        <ex.SplitButtons />
      </Example>
      <Example
        title='Main action and menu actions'
        description='The left part runs onClick, the arrow opens the items (icons, hints, disabled entries as in MenuButton).'
        code={region(raw, 'SplitActions')}
      >
        <ex.SplitActions />
      </Example>
      <Example
        title='Variants'
        description='All Button variants; for filled variants a thin line separates the two parts.'
        code={region(raw, 'SplitVariants')}
      >
        <ex.SplitVariants />
      </Example>
      <Example title='Sizes' code={region(raw, 'SplitSizes')}>
        <ex.SplitSizes />
      </Example>
      <Example
        title='Disabled, no items, menu label'
        description='disabled blocks both parts; with an empty items list only the main button is shown; menuLabel names the arrow for screen readers.'
        code={region(raw, 'SplitStates')}
      >
        <ex.SplitStates />
      </Example>
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'label', type: 'ReactNode', description: 'Text of the main action.' },
          { name: 'onClick', type: '() => void', description: 'The main action.' },
          { name: 'items', type: 'MenuItem[]', description: 'The other actions (see MenuButton).' },
          {
            name: 'menuLabel',
            type: 'string',
            default: "'More options'",
            description: 'Accessible name of the arrow part.',
          },
          { name: 'icon', type: 'ReactNode', description: 'Icon of the main action.' },
          {
            name: 'variant',
            type: "'primary' | 'secondary' | 'subtle' | 'danger'",
            default: "'secondary'",
            description: 'As Button.',
          },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: 'As Button.',
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false',
            description: 'Disables both parts.',
          },
          { name: 'className', type: 'string', description: 'Classes of the group.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'Main action, then the arrow part.'],
          ['Enter / Space', 'Runs the main action / opens the menu.'],
          ['↓ / ↑ / Esc', 'In the menu: as MenuButton.'],
        ]}
      />
    </Section>
    <Callout title='Replaces MultiButton'>
      <p>
        <InlineCode>MultiButton</InlineCode> is deprecated: its first button becomes the main
        action, the others go into the menu.
      </p>
    </Callout>
  </DocPage>
)
