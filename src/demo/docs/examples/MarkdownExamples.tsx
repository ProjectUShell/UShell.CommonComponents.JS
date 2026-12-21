import React, { useState } from 'react'
import { Markdown, showToast, TableOfContents, TextArea } from '../../..'

// #region TextMarks
export const TextMarks = () => (
  <Markdown
    text={`This is **bold**, *italic*, ~~removed~~ and \`code\`.

A blank line starts a new paragraph. Two spaces at the end${'  '}
start a new line.

---

\\*Not italic\\*, and <b>HTML</b> stays text.`}
  />
)
// #endregion
// #region Headings
export const Headings = () => (
  <Markdown text={'# First level\n\n## Second level\n\n### Third level\n\n#### Fourth level'} />
)
// #endregion
// #region HeadingLevel
export const HeadingLevel = () => (
  <Markdown headingLevel={3} text='# An h3 in the outline of the page' />
)
// #endregion
// #region Lists
export const Lists = () => (
  <Markdown
    text={`- Customers
- Orders
  - open
  - done

1. Choose a customer
2. Enter the order
   with all positions

- [x] Contract signed
- [ ] Invoice sent`}
  />
)
// #endregion
// #region Tables
export const Tables = () => (
  <Markdown
    text={`| Discount | From | Up to |
|----------|-----:|:-----:|
| Bronze   | 1,000 | 2 % |
| Silver   | 5,000 | **3 %** |`}
  />
)
// #endregion
// #region CodeAndQuotes
export const CodeAndQuotes = () => (
  <Markdown
    text={`\`\`\`json
{ "widgetClass": "text" }
\`\`\`

> Orders before noon are sent on the same day.`}
  />
)
// #endregion
// #region Links
export const Links = () => (
  <Markdown
    text={`[A web page](https://example.com), https://example.com/a or <mailto:help@example.com>

[Down to the end](#the-end)

[Not opened](javascript:alert) - other protocols are shown as text

## The end`}
  />
)
// #endregion
// #region Commands
export const Commands = () => (
  <Markdown
    text='Start with a [new customer](command:crm.new-customer?country=3).'
    onCommand={(key, values) => showToast(`${key} ${JSON.stringify(values)}`)}
  />
)
// #endregion
// #region LinkClick
export const LinkClick = () => (
  <Markdown
    text='[Opens in the application](orders)'
    onLinkClick={(url, e) => {
      e.preventDefault()
      showToast(url)
    }}
  />
)
// #endregion
// #region Images
export const Images = () => (
  // relative links and images start at the base
  <Markdown baseUrl='/help/' text='![A plan of the site](site.svg "Site")' />
)
// #endregion
// #region Contents
export const Contents = () => {
  const [content, setContent] = useState<HTMLDivElement | null>(null)
  return (
    <div className='flex gap-6'>
      <div ref={setContent} className='h-40 flex-1 overflow-auto' tabIndex={0}>
        <Markdown
          text={['One', 'Two', 'Three']
            .map((t) => `# ${t}\n\n${'Some text. '.repeat(30)}`)
            .join('\n\n')}
        />
      </div>
      <TableOfContents container={content} className='w-40' />
    </div>
  )
}
// #endregion
// #region Editor
export const Editor = () => {
  const [text, setText] = useState('## Try it\n\n- Write **here**\n- and see the result')
  return (
    <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
      <TextArea aria-label='Markdown' rows={8} value={text} onChange={setText} />
      <Markdown text={text} aria-label='Preview' />
    </div>
  )
}
// #endregion
