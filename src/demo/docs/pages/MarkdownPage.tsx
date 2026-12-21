import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  InlineCode,
  KeyboardTable,
  PropsTable,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/MarkdownExamples'

const raw: string = require('!!raw-loader!../examples/MarkdownExamples.tsx').default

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

export const MarkdownPage = () => (
  <DocPage
    title='Markdown'
    status='new'
    lead='Formatted text for help pages, notes and descriptions.'
    imports={['Markdown']}
  >
    <Section title='What can be written'>
      <E name='TextMarks' title='Paragraphs and marks' />
      <E name='Headings' title='Headings' />
      <E name='Lists' title='Lists' />
      <E name='Tables' title='Tables' />
      <E name='CodeAndQuotes' title='Code and quotes' />
      <E name='Images' title='Images' description='baseUrl - where relative addresses start.' />
    </Section>
    <Section title='Links'>
      <E
        name='Links'
        title='Addresses'
        description='Web pages open in a new browser tab, # leads to a heading.'
      />
      <E
        name='Commands'
        title='Commands'
        description={
          <>
            <InlineCode>command:key?name=value</InlineCode> calls <InlineCode>onCommand</InlineCode>
            .
          </>
        }
      />
      <E
        name='LinkClick'
        title='Own reaction'
        description='onLinkClick with preventDefault, for example for a router.'
      />
    </Section>
    <Section title='In a page'>
      <E
        name='HeadingLevel'
        title='Heading level'
        description='headingLevel - the level of #, so that the outline of the page stays right.'
      />
      <E name='Contents' title='With a list of the headings' />
      <E name='Editor' title='Editor with preview' />
    </Section>
    <Callout title='Safe for texts of users'>
      The control creates elements and never HTML. Only http, https, mailto and tel are links;
      images only come from http and https. Not supported: HTML, footnotes and links defined at
      another place.
    </Callout>
    <Section title='Properties'>
      <PropsTable
        rows={[
          { name: 'text', type: 'string', default: 'required', description: 'Markdown.' },
          {
            name: 'baseUrl',
            type: 'string',
            description: 'Start of relative links and images. Default: the page.',
          },
          {
            name: 'onCommand',
            type: '(key, args) => void',
            description: 'For command: links. Without it they are shown as text.',
          },
          {
            name: 'onLinkClick',
            type: '(url, event) => void',
            description: 'Before a link is opened.',
          },
          {
            name: 'headingLevel',
            type: '1 | 2 | 3 | 4',
            default: '2',
            description: 'Level of the first heading.',
          },
          {
            name: 'aria-label',
            type: 'string',
            description: 'Makes the text a named region.',
          },
          { name: 'className', type: 'string', description: 'Extra classes.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[['Tab', 'Reaches links, commands and code (to scroll with the arrow keys).']]}
      />
    </Section>
  </DocPage>
)
