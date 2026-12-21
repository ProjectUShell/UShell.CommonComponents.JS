import React, { useState } from 'react'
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
import {
  PageTemplatePreview,
  RadioGroup,
  pageTemplates,
  PageTemplate,
  ushellLooks,
  UShellLook,
} from '../../..'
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

export const PageTemplateGalleryPage = () => {
  const [look, setLook] = useState<UShellLook>('modern')
  const [template, setTemplate] = useState<PageTemplate>('areas')
  return (
    <DocPage
      title='Gallery'
      status='new'
      lead='Every page template in every look. Template and look combine freely.'
      imports={['PageTemplatePreview', 'pageTemplates', 'ushellLooks']}
    >
      <Section title='One look, all templates'>
        <RadioGroup
          label='Look'
          orientation='horizontal'
          value={look}
          onChange={setLook}
          options={ushellLooks.map((l) => ({ value: l.id, label: l.label }))}
        />
        <p className='m-0 text-fg-muted'>{ushellLooks.find((l) => l.id == look)?.description}</p>
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
          {pageTemplates.map((t) => (
            <figure key={t.id} className='m-0 flex flex-col gap-1'>
              <PageTemplatePreview template={t.id} look={look} large />
              <figcaption className='text-sm font-semibold'>{t.label}</figcaption>
            </figure>
          ))}
        </div>
      </Section>
      <Section title='One template, all looks'>
        <RadioGroup
          label='Page template'
          orientation='horizontal'
          value={template}
          onChange={setTemplate}
          options={pageTemplates.map((t) => ({ value: t.id, label: t.label }))}
        />
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
          {ushellLooks.map((l) => (
            <figure key={l.id} className='m-0 flex flex-col gap-1'>
              <PageTemplatePreview template={template} look={l.id} large />
              <figcaption className='text-sm'>
                <span className='font-semibold'>{l.label}</span>
                <span className='text-fg-muted'> - {l.description}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>
      <Section title='In the shell'>
        <CodeBlock
          code={`{
  "template": "areas",
  "look": "modern",
  "allowTemplateChange": true
}`}
        />
        <p className='m-0'>
          With <InlineCode>allowTemplateChange</InlineCode> users choose the page template in the
          settings, the look as before unless <InlineCode>allowUserCustomizing</InlineCode> is
          false. The colored navigation of modern and vivid needs a page template; the former
          layouts get only their colors and radii.
        </p>
      </Section>
    </DocPage>
  )
}

export const PageTemplatesPage = () => (
  <DocPage
    title='Page templates'
    status='new'
    lead='The structure of the whole application: where menu, areas, breadcrumb and footer stand.'
    imports={['AppFrame', 'pageTemplates', 'MenuSearch']}
  >
    <Section title='Overview'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {pageTemplates.map((t) => (
          <button
            key={t.id}
            type='button'
            className='flex cursor-pointer flex-col gap-2 rounded-panel border border-border bg-surface p-3 text-left font-[inherit] text-fg outline-none hover:bg-hover focus-visible:ushell-focus'
            onClick={() =>
              Array.from(document.querySelectorAll('h3'))
                .find((h) => h.textContent == t.id)
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
          >
            <PageTemplatePreview template={t.id} />
            <span className='font-semibold'>{t.label}</span>
            <span className='text-sm text-fg-muted'>{t.description}</span>
          </button>
        ))}
      </div>
    </Section>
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
      <E
        name='IconBar'
        title='icon-bar'
        description='The areas as icons with tooltips; their menu opens over the page and closes with Escape or a click outside. Areas without icon show their initials.'
      />
      <E
        name='TwoColumns'
        title='two-columns'
        description='The areas with their name on the left, the menu of the current area next to them.'
      />
      <E
        name='Focus'
        title='focus'
        description='Only the top bar: the menu opens as drawer, the search finds every page.'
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
  "templateOptions": {
    "breadcrumb": true,
    "footer": "© Example, [Imprint](https://example.com)",
    "areaIcons": { "Sales": "users", "Staff": "calendar" }
  },
  "look": "minimal"
}`}
      />
      <p className='m-0'>
        Folders of a portfolio are only text: <InlineCode>areaIcons</InlineCode> gives the areas
        their icons, by label. Without an icon, icon-bar and two-columns show the initials.
      </p>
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
        name='Pictures'
        title='Pictures of the templates'
        description='PageTemplatePreview: template, look, options and large - for choosing a template. Hidden from screen readers, put a label next to it.'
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
        'icon-bar and two-columns need icons for the folders at the top.',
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
            type: '{ breadcrumb?, menuSearch?, pageNavigation?, footer?, areaIcons? }',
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
          ['Escape', 'Closes the menu of the icon bar, the focus returns to the area.'],
          ['Arrow keys, Enter, Escape', 'In the search: choose, open, clear.'],
        ]}
      />
    </Section>
  </DocPage>
)
