import React from 'react'
import { Button, FormField, NumberInput, Select, TextInput, ushellLooks } from '../../../index'
import { Callout, CodeBlock, DocPage, InlineCode, PropsTable, Prose, Section } from '../docsKit'

export const IntroductionPage: React.FC<{ go: (id: string) => void }> = ({ go }) => (
  <DocPage
    title='U-Shell Components'
    lead='React components for administrative software - forms, tables, generic CRUD (guifad), navigation and shell layout - with four selectable looks, a configurable primary color, density and dark mode.'
  >
    <Prose>
      <p>
        <InlineCode>ushell-common-components</InlineCode> is the component library of the U-Shell.
        The shell uses it for its layout, and modules use it for their widgets. All components are
        built from the same design tokens, so a product can choose its look and color once - and
        every module follows.
      </p>
    </Prose>
    <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
      {[
        ['Get started', 'Install the package and import the styles.', 'installation'],
        ['Theming', 'Looks, primary color, density, dark mode, corporate identity.', 'theming'],
        ['Components', 'Buttons, inputs, selects, overlays and more.', 'overview-components'],
        ['Data', 'Tables and forms over FUSE-fx repositories, filters, Guifad.', 'overview-data'],
        ['Charts', 'Charts of a data source, reports built by users.', 'overview-charts'],
        ['Migration', 'From version 1 to 2, what replaces the old components.', 'migration'],
      ].map(([title, text, id]) => (
        <button
          key={id}
          type='button'
          onClick={() => go(id)}
          className='flex flex-col gap-1 rounded-panel border border-border bg-surface p-4 text-left shadow-panel transition-colors hover:border-primary focus-visible:ushell-focus'
        >
          <span className='font-semibold text-fg'>{title} →</span>
          <span className='text-sm text-fg-muted'>{text}</span>
        </button>
      ))}
    </div>
    <Section title='Principles'>
      <Prose>
        <ul>
          <li>
            <b>Tokens, not colors.</b> Components use semantic classes like{' '}
            <InlineCode>bg-surface</InlineCode> or <InlineCode>text-fg-muted</InlineCode>. The look,
            the primary color and dark mode apply everywhere.
          </li>
          <li>
            <b>Keyboard and screen reader first.</b> Every control works with the keyboard, has a
            visible focus ring and the right ARIA roles.
          </li>
          <li>
            <b>Compatible.</b> Older components keep working: they are thin shells over the new ones
            and are marked <InlineCode>@deprecated</InlineCode> (see Migration).
          </li>
        </ul>
      </Prose>
    </Section>
    <Section title='Status of the components'>
      <Prose>
        <p>
          Pages marked <b>new</b> describe the design system (version 2). The area <b>Legacy</b>{' '}
          holds the older components: they keep working, but new code should not use them.
        </p>
      </Prose>
    </Section>
  </DocPage>
)

export const InstallationPage = () => (
  <DocPage title='Installation' lead='Package, styles and the first component.'>
    <Section title='Package'>
      <CodeBlock code='npm install ushell-common-components' />
      <Prose>
        <p>
          Peer dependencies: <InlineCode>react</InlineCode> and <InlineCode>react-dom</InlineCode>{' '}
          18. Inside the U-Shell the library is shared by module federation - a module bundle uses
          the instance of the shell.
        </p>
      </Prose>
    </Section>
    <Section title='Styles in a module (Tailwind 4)'>
      <Prose>
        <p>
          A module only generates its own utilities and imports the token names. Values, base rules
          and the preflight come from the shell, so the module always follows the look of the shell.
        </p>
      </Prose>
      <CodeBlock
        code={`/* module.css */
@import 'tailwindcss/theme' layer(theme);
@import 'tailwindcss/utilities' layer(utilities);
@import 'ushell-common-components/dist/theme.css';
@source './';`}
      />
    </Section>
    <Section title='Styles of a page (shell or stand-alone app)'>
      <CodeBlock
        code={`@import 'tailwindcss';
@import 'ushell-common-components/dist/theme.css';  /* token names   */
@import 'ushell-common-components/dist/looks.css';  /* token values  */
@import 'ushell-common-components/dist/base.css';   /* base rules    */
@source '<path>/node_modules/ushell-common-components/dist';`}
      />
      <Prose>
        <p>
          Without Tailwind: import the precompiled{' '}
          <InlineCode>ushell-common-components/dist/ushell-common-components.css</InlineCode>.
        </p>
      </Prose>
    </Section>
    <Section title='First component'>
      <CodeBlock
        code={`import { Button, FormField, TextInput } from 'ushell-common-components'

export const NameForm = () => {
  const [name, setName] = useState('')
  return (
    <form className='flex flex-col gap-gap'>
      <FormField label='Name' required>
        <TextInput value={name} onChange={setName} />
      </FormField>
      <Button variant='primary' type='submit'>Save</Button>
    </form>
  )
}`}
      />
      <Callout tone='warning' title='Only import from the package root'>
        <p>
          Imports like <InlineCode>ushell-common-components/dist/esm/...</InlineCode> are internal
          paths. They still work for existing modules but may move.
        </p>
      </Callout>
    </Section>
  </DocPage>
)

const LookPreview: React.FC<{ look: string; label: string; description: string }> = ({
  look,
  label,
  description,
}) => (
  <div
    data-ushell-look={look}
    className='flex flex-col gap-3 rounded-panel border border-border bg-canvas p-panel text-fg'
  >
    <div className='flex items-baseline justify-between'>
      <span className='font-semibold'>{label}</span>
      <code className='text-xs text-fg-subtle'>{look}</code>
    </div>
    <span className='text-xs text-fg-muted'>{description}</span>
    <div className='flex flex-col gap-gap rounded-panel bg-surface p-panel shadow-panel'>
      <FormField label='Employee'>
        <TextInput defaultValue='Anna Müller' />
      </FormField>
      <div className='grid grid-cols-2 gap-gap'>
        <FormField label='Salary'>
          <NumberInput defaultValue={4250.5} decimals={2} unit='EUR' />
        </FormField>
        <FormField label='Department'>
          <Select
            defaultValue='pay'
            options={[
              { value: 'pay', label: 'Payroll' },
              { value: 'hr', label: 'HR' },
            ]}
          />
        </FormField>
      </div>
      <div className='flex gap-2'>
        <Button variant='primary'>Save</Button>
        <Button>Cancel</Button>
      </div>
    </div>
  </div>
)

export const ThemingPage = () => (
  <DocPage
    title='Theming'
    lead='Four looks, a free primary color, two densities and dark mode - set by the product, changeable by the user.'
    imports={['applyUShellTheme', 'resolveUShellTheme', 'ushellLooks', 'ushellPrimaryColors']}
  >
    <Section title='Looks'>
      <Prose>
        <p>
          A look changes only token values: colors, radius, shadows, border style, control height
          and font. The bar at the top of this documentation switches the look of the whole page;
          below, all of them side by side. Page templates show them completely, see the gallery.
        </p>
      </Prose>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        {ushellLooks.map((l) => (
          <LookPreview key={l.id} look={l.id} label={l.label} description={l.description} />
        ))}
      </div>
    </Section>
    <Section title='Three ways to configure'>
      <Prose>
        <ul>
          <li>
            <b>Product (corporate identity):</b> the portfolio points to a CI description with{' '}
            <InlineCode>ciDescriptionUrl</InlineCode>.
          </li>
          <li>
            <b>User:</b> the settings menu of the shell (cog wheel) - look, primary color, density,
            light/dark.
          </li>
          <li>
            <b>Code / CSS:</b> <InlineCode>applyUShellTheme()</InlineCode> or attributes and
            variables.
          </li>
        </ul>
        <p>Order: defaults &lt; CI description &lt; user (unless the product forbids it).</p>
      </Prose>
      <CodeBlock
        code={`// ci.json, referenced by the portfolio (ciDescriptionUrl)
{
  "look": "dense",
  "primaryColor": "#107c41",
  "density": "compact",
  "colorMode": "light",
  "allowUserCustomizing": true,
  "logoUrlLight": "logo-light.svg",
  "logoUrlDark": "logo-dark.svg"
}`}
      />
      <CodeBlock
        code={`import { applyUShellTheme } from 'ushell-common-components'

applyUShellTheme({ look: 'soft', primaryColor: '#6b3fc7', density: 'compact', colorMode: 'dark' })

/* or plain CSS / HTML */
:root { --ushell-primary: #6b3fc7; }
<html data-ushell-look="dense" data-ushell-density="compact" class="dark">`}
      />
    </Section>
    <Section title='Nested scopes'>
      <Prose>
        <p>
          The attributes work on any element: a part of the page can use another look or density,
          e.g. a compact table inside a normal page:{' '}
          <InlineCode>{'<div data-ushell-density="compact">'}</InlineCode>.
        </p>
      </Prose>
    </Section>
    <Section title='API'>
      <PropsTable
        title='UShellThemeOptions'
        rows={[
          {
            name: 'look',
            type: "'business' | 'dense' | 'minimal' | 'soft' | 'modern' | 'elegant' | 'vivid'",
            default: "'business'",
            description: 'Look preset.',
          },
          {
            name: 'primaryColor',
            type: 'string',
            default: "'#0f6cbd'",
            description: 'Any CSS color; all shades are derived.',
          },
          {
            name: 'density',
            type: "'normal' | 'compact'",
            default: "'normal'",
            description: 'Control height, gaps, paddings.',
          },
          {
            name: 'colorMode',
            type: "'light' | 'dark'",
            default: "'light'",
            description: "Sets the class 'dark'.",
          },
        ]}
      />
    </Section>
  </DocPage>
)

const tokenGroups: { title: string; tokens: [string, string][] }[] = [
  {
    title: 'Surfaces',
    tokens: [
      ['canvas', 'page background'],
      ['surface', 'panels, cards, tables'],
      ['surface-raised', 'menus, dialogs, popovers'],
      ['surface-sunken', 'table heads, read-only, code'],
      ['nav', 'side navigation'],
      ['topbar', 'top bar of the shell'],
      ['hover', 'hover of rows and items'],
      ['selected', 'selected items, chips'],
    ],
  },
  {
    title: 'Text and lines',
    tokens: [
      ['fg', 'text'],
      ['fg-muted', 'secondary text, labels'],
      ['fg-subtle', 'placeholders, hints'],
      ['border', 'dividers, panel borders'],
      ['border-strong', 'secondary buttons, hover'],
      ['input', 'input background'],
      ['input-border', 'input frame'],
    ],
  },
  {
    title: 'Primary',
    tokens: [
      ['primary', 'main actions'],
      ['primary-hover', 'hover'],
      ['primary-active', 'pressed'],
      ['primary-subtle', 'tinted background, selected rows'],
      ['primary-text', 'links, primary-colored text'],
      ['focus', 'focus ring'],
    ],
  },
  {
    title: 'Status',
    tokens: [
      ['success', 'success'],
      ['success-subtle', 'success background'],
      ['warning', 'warning'],
      ['warning-subtle', 'warning background'],
      ['danger', 'errors, destructive'],
      ['danger-subtle', 'error background'],
    ],
  },
  {
    title: 'Chart series (in this order, see Charts)',
    tokens: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ['chart-' + n, 'series ' + n]),
  },
]

export const TokensPage = () => (
  <DocPage
    title='Design tokens'
    lead='Semantic Tailwind classes that follow look, primary color, density and dark mode - use them instead of palette colors.'
  >
    {tokenGroups.map((g) => (
      <Section key={g.title} title={g.title}>
        <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
          {g.tokens.map(([t, use]) => (
            <div
              key={t}
              className='flex items-center gap-3 rounded-control border border-border bg-surface p-2'
            >
              <span
                className='h-8 w-8 shrink-0 rounded-control border border-border'
                style={{ background: `var(--us-${t})` }}
              />
              <span className='flex flex-col'>
                <code className='text-xs text-fg'>
                  bg-{t} · text-{t} · border-{t}
                </code>
                <span className='text-xs text-fg-muted'>{use}</span>
              </span>
            </div>
          ))}
        </div>
      </Section>
    ))}
    <Section title='Sizes and shapes'>
      <PropsTable
        rows={[
          {
            name: 'h-control',
            type: 'height',
            description: 'Height of controls (look and density).',
          },
          { name: 'px-control-x', type: 'padding', description: 'Horizontal padding of controls.' },
          { name: 'text-control', type: 'font size', description: 'Text size of controls.' },
          {
            name: 'rounded-control / rounded-panel',
            type: 'radius',
            description: 'Radius of controls / panels.',
          },
          {
            name: 'shadow-panel / shadow-overlay',
            type: 'shadow',
            description: 'Panels / menus, dialogs.',
          },
          {
            name: 'p-panel / gap-gap',
            type: 'spacing',
            description: 'Panel padding / gap between controls.',
          },
          {
            name: 'ushell-input',
            type: 'utility',
            description: 'Frame of input-like controls (outlined or underlined by look).',
          },
          {
            name: 'ushell-focus',
            type: 'utility',
            description: 'Focus ring, e.g. focus-visible:ushell-focus.',
          },
        ]}
      />
    </Section>
    <Callout title='Legacy tokens'>
      <p>
        <InlineCode>bg-content dark:bg-contentDark</InlineCode>, <InlineCode>prim1…11</InlineCode>,{' '}
        <InlineCode>bg1…14</InlineCode> and others still work and follow the look, but are
        deprecated for new code.
      </p>
    </Callout>
  </DocPage>
)

export const MigrationPage = () => (
  <DocPage
    title='Migration'
    lead='Older components stay as compatible shells. New code uses the new names.'
  >
    <PropsTable
      rows={[
        {
          name: 'DropdownSelect',
          type: '→ Select',
          description:
            'Same props; shell over Select. onOptionSet(option) → onChange(value, option).',
        },
        {
          name: 'DropdownButton',
          type: '→ MenuButton / Popover',
          description: 'Same props; shell over Popover (offsets are ignored).',
        },
        {
          name: 'MultiButton',
          type: '→ SplitButton',
          description: 'First button = main action, others in the menu.',
        },
        {
          name: 'Tooltip (targetId)',
          type: '→ Tooltip (content + trigger)',
          description: 'targetId still works.',
        },
        {
          name: 'Tooltip2 (deep import)',
          type: '→ Tooltip',
          description: 'Same props, @floating-ui instead of tippy.js.',
        },
        {
          name: 'Modal (Modal3), ModalOld, Modal2Old',
          type: '→ Dialog',
          description:
            'Same props; terminate → onClose. Still not closed by a click on the backdrop.',
        },
        {
          name: 'Dialog (buttons / onResult), showDialog',
          type: '→ Dialog with footer',
          description:
            'Old props still accepted; Escape answers Cancel if there is a Cancel button.',
        },
        {
          name: 'showDialog2',
          type: '→ confirmDialog()',
          description: 'Returns a Promise<boolean> instead of a callback.',
        },
        {
          name: "showNotification(text, 'Success' | 'Warn' | 'Error' | 'Info')",
          type: '→ showToast({ message, level })',
          description: 'Same stack; levels success / warning / danger / info.',
        },
        {
          name: 'AnchoredToast',
          type: 'unchanged API',
          description:
            '@floating-ui instead of tippy.js (@tippyjs/react is no longer a dependency).',
        },
        {
          name: 'InputField & co.',
          type: 'styled by the look',
          description:
            'styleType, classNameBg and hover classes still override when set explicitly.',
        },
      ]}
    />
    <Callout tone='warning' title='Deep imports'>
      <p>
        Paths like <InlineCode>dist/cjs/_Atoms/DropdownSelect</InlineCode> keep working (they
        forward to the new implementation), but new code imports from the package root.
      </p>
    </Callout>
  </DocPage>
)
