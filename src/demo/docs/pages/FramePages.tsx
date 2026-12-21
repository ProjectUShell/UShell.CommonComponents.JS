import React from 'react'
import {
  Callout,
  CodeBlock,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  region,
  Section,
} from '../docsKit'
import { pageTemplates } from '../../..'
import * as ex from '../examples/FrameExamples'

const raw: string = require('!!raw-loader!../examples/FrameExamples.tsx').default

const E: React.FC<{ name: keyof typeof ex; title: string; description?: React.ReactNode }> = ({
  name,
  title,
  description,
}) => {
  const Component = ex[name]
  return (
    <Example title={title} description={description} layout='column' code={region(raw, name)}>
      <Component />
    </Example>
  )
}

export const PageTemplatesPage = () => (
  <DocPage
    title='Page templates'
    status='new'
    lead='The structure of the whole application: where menu, areas, breadcrumb and footer stand.'
    imports={['AppFrame', 'pageTemplates', 'MenuSearch']}
  >
    <Section title='Templates'>
      <E
        name='Classic'
        title='classic'
        description='The whole menu on the left. The button in the top bar closes it.'
      />
      <E
        name='MenuBar'
        title='menu-bar'
        description='Menus at the top, the page has the full width.'
      />
      <E
        name='Areas'
        title='areas'
        description='The entries at the top of the menu are areas. An area opens with the page that was shown there last.'
      />
    </Section>
    <Section title='Options'>
      <E name='WithBreadcrumb' title='Breadcrumb' />
      <E
        name='WithPageNavigation'
        title='Pages of the folder'
        description='pageNavigation - for templates without a visible menu.'
      />
      <E name='WithFooter' title='Footer' description='Markdown.' />
      <E name='WithoutSearch' title='Without search' description='menuSearch: false' />
      <E name='AllOptions' title='Everything together' />
    </Section>
    <Section title='Space'>
      <E
        name='Narrow'
        title='Narrow'
        description='Below 768 px width of the frame the menu is a drawer, in every template.'
      />
      <E
        name='ManyEntries'
        title='Many areas'
        description='What does not fit moves into the menu "More".'
      />
    </Section>
    <Section title='In the shell'>
      <p className='m-0'>
        The portfolio names a CI description in <InlineCode>ciDescriptionUrl</InlineCode>. Template
        and look are independent of each other.
      </p>
      <CodeBlock
        code={`{
  "template": "areas",
  "templateOptions": { "breadcrumb": true, "footer": "© Example, [Imprint](https://example.com)" },
  "look": "minimal"
}`}
      />
      <Callout title='Without template'>
        The shell looks like before, and users choose between vertical and horizontal.
      </Callout>
      <PropsTable
        rows={pageTemplates.map((t) => ({
          name: t.id,
          type: t.label,
          description: t.description,
        }))}
      />
    </Section>
    <Section title='Without shell'>
      <E name='Actions' title='Actions' description='actions - right side of the top bar.' />
      <E name='OwnBreadcrumb' title='Own breadcrumb' description='For levels below the menu.' />
      <E name='OwnFooter' title='Own footer' />
      <E
        name='ClosedFolders'
        title='Closed folders'
        description='collapsed and onCollapsedChange, for example to store them.'
      />
      <E
        name='Search'
        title='Only the search'
        description='MenuSearch finds pages by name and folder.'
      />
    </Section>
    <Guidelines
      dos={[
        'areas from about four folders at the top with several entries each.',
        'menu-bar when tables need the width and the menu has few entries.',
      ]}
      donts={['No pageNavigation next to a menu that shows the same pages.']}
    />
    <Section title='Properties of AppFrame'>
      <PropsTable
        rows={[
          {
            name: 'template',
            type: pageTemplates.map((t) => `'${t.id}'`).join(' | '),
            default: "'classic'",
            description: '',
          },
          {
            name: 'options',
            type: '{ breadcrumb?, menuSearch?, pageNavigation?, footer? }',
            description: 'menuSearch is on by default, the others are off.',
          },
          { name: 'title', type: 'ReactNode', default: 'required', description: 'Logo and name.' },
          {
            name: 'menu',
            type: 'NavMenuItem[]',
            default: 'required',
            description: 'Entries at the top are the areas.',
          },
          { name: 'value', type: 'string | null', description: 'Id of the current page.' },
          { name: 'onSelect', type: '(id, item) => void', description: 'A page was chosen.' },
          { name: 'actions', type: 'ReactNode', description: 'Right side of the top bar.' },
          {
            name: 'breadcrumb',
            type: 'BreadcrumbItem[]',
            description: 'Instead of the path in the menu.',
          },
          { name: 'footer', type: 'ReactNode', description: 'Instead of options.footer.' },
          {
            name: 'collapsed / onCollapsedChange',
            type: 'string[] / (collapsed) => void',
            description: 'Closed folders. Default: all are open.',
          },
          {
            name: 'scroll',
            type: 'boolean',
            default: 'true',
            description: 'false: the page scrolls itself.',
          },
          { name: 'className', type: 'string', description: 'Extra classes.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Tab', 'The first stop is "Skip to the page".'],
          ['Arrow keys', 'Move in the menu and between the areas.'],
          ['Arrow keys, Enter, Escape', 'In the search: choose, open, clear.'],
        ]}
      />
    </Section>
  </DocPage>
)
