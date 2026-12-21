import React from 'react'
import {
  Callout,
  CodeBlock,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/IconExamples'

const raw: string = require('!!raw-loader!../examples/IconExamples.tsx').default

const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
}> = ({ name, title, description }) => {
  const Component = ex[name] as React.FC
  return (
    <Example title={title} description={description} layout='free' code={region(raw, name)}>
      <Component />
    </Example>
  )
}

const moduleCode = `// module.json: command (menu) and workspace or usecase (tab)
{ "uniqueCommandKey": "crm.nav-customers", "label": "Customers", "iconKey": "users" }
{ "workspaceKey": "crm.Customers", "workspaceTitle": "Customers", "iconName": "users" }`

const registerCode = `import { Tractor } from 'lucide-react'
import { registerIcons } from 'ushell-common-components'

registerIcons({ tractor: Tractor, 'acme-logo': <svg viewBox='0 0 24 24'>...</svg> })`

export const IconPage = () => (
  <DocPage
    title='Icon'
    status='new'
    lead='Icons by name, in one style and in the color of the text. The same names work for the menu and the tabs of the shell.'
    imports={['Icon', 'registerIcons']}
  >
    <Section title='All icons'>
      <ex.IconGallery />
    </Section>
    <Section title='Examples'>
      <E
        name='IconSizes'
        title='Sizes'
        description='small (14 px), medium (16 px, default), large (20 px) or a number.'
      />
      <E
        name='IconColors'
        title='Colors and label'
        description='The color comes from the text. An icon that stands alone and means something needs a label.'
      />
      <E name='IconVariants' title='filled and strokeWidth' />
      <E name='IconInControls' title='In buttons, menus, inputs and tabs' />
      <E
        name='IconOtherNames'
        title='Names of other libraries'
        description='Common names of Font Awesome and PrimeIcons, component names and the former names of getIcon.'
      />
      <E
        name='IconFallback'
        title='Unknown name'
        description='Shows the fallback, by default nothing, and a warning in the console.'
      />
      <E
        name='IconRegister'
        title='Own icons'
        description='registerIcons adds them once, then they work by name everywhere.'
      />
    </Section>
    <Section title='Icons of modules'>
      <CodeBlock code={moduleCode} />
      <Prose>
        <p>
          {' '}
          The shell shows <InlineCode>iconKey</InlineCode> in the menu and{' '}
          <InlineCode>iconName</InlineCode> in the tabs of a workspace with several usecases (the
          icon of the usecase, otherwise the one of the workspace). Icons a module registers appear
          in the menu as soon as the module is loaded.
        </p>
      </Prose>
      <CodeBlock code={registerCode} />
      <Callout>
        The set is small on purpose, because it is part of every bundle. The drawings come from{' '}
        lucide-react (ISC license): look for more at lucide.dev and register what you need.
      </Callout>
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use the same icon for the same action everywhere: pencil edits, trash-2 deletes.',
          'Put a text next to the icon, or use an IconButton with its label.',
        ]}
        donts={[
          'Icons in front of every menu entry when they do not help to find it.',
          'Own svg drawings in a component: register them.',
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <Prose>
        <p>
          {' '}
          Without label the icon is decoration and hidden from screen readers. With label it is an
          image with this name.
        </p>
      </Prose>
    </Section>
    <Section title='Props'>
      <PropsTable
        title='Icon'
        rows={[
          { name: 'name', type: 'IconName | string', description: 'Required. See All icons.' },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large' | number",
            default: "'medium'",
            description: '14, 16 or 20 px, or a number in px.',
          },
          {
            name: 'strokeWidth',
            type: 'number',
            default: '1.5 to 2',
            description: 'By default about the same thickness in all sizes.',
          },
          { name: 'filled', type: 'boolean', default: 'false', description: 'Filled shape.' },
          { name: 'label', type: 'string', description: 'Text for screen readers.' },
          { name: 'fallback', type: 'ReactNode', description: 'For unknown names.' },
          { name: 'className / style', type: '', description: 'Color, spacing, rotation.' },
        ]}
      />
      <PropsTable
        title='Functions'
        rows={[
          {
            name: 'registerIcons',
            type: '(icons: { [name]: component | svg element }) => void',
            description: 'Adds own icons. Names of the built-in set stay as they are.',
          },
          {
            name: 'resolveIconName',
            type: '(name) => IconName | undefined',
            description: 'Name in the set for a name of another library.',
          },
          { name: 'hasIcon', type: '(name) => boolean', description: 'Whether there is an icon.' },
          { name: 'getIconNames', type: '() => string[]', description: 'Built-in and own names.' },
          {
            name: 'getIcon',
            type: '(iconKey, size?) => JSX.Element',
            description: 'Former function, 1.5rem by default; same names. Prefer Icon.',
          },
        ]}
      />
    </Section>
  </DocPage>
)
