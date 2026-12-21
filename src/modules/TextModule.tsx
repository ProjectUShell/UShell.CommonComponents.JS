import React, { useEffect, useRef, useState } from 'react'
import { IWidget } from 'ushell-modulebase'
import Alert from '../controls/Alert'
import { cx } from '../controls/controlStyles'
import Markdown from '../controls/Markdown'
import Spinner from '../controls/Spinner'
import TableOfContents from '../controls/TableOfContents'
import { titleParameter } from './commonParameters'
import { moduleBaseUrl, moduleUrl } from './moduleAddress'
import { ModuleProblem, StandardModule } from './moduleDescription'
import { ModuleArea, ModuleProblems, moduleProblems } from './ModuleFrame'
import { useModuleContext } from './moduleRuntime'

interface TextModuleParameters {
  title?: string
  text?: string | string[]
  url?: string
  showContents: boolean
  width: 'text' | 'full'
}

const TextModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const { parameters: p, widget: latest } = useModuleContext<TextModuleParameters>(
    widget,
    textModule.parameters,
  )
  const [loaded, setLoaded] = useState<{ url: string; text?: string; error?: string } | null>(null)
  const content = useRef<HTMLDivElement>(null)
  const isUrl: boolean = typeof p.url == 'string'
  const url: string | null = isUrl ? moduleUrl(widget, p.url!) : null

  useEffect(() => {
    if (!url) return
    const abort = new AbortController()
    fetch(url, { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(`The server answered ${r.status}`)
        // many servers answer unknown addresses with the start page of the application
        if (r.headers.get('content-type')?.includes('text/html'))
          throw new Error('The address is a web page and no text file')
        const text: string = await r.text()
        if (!abort.signal.aborted) setLoaded({ url, text })
      })
      .catch((e) => {
        if (!abort.signal.aborted) setLoaded({ url, error: String(e?.message ?? e) })
      })
    return () => abort.abort()
  }, [url])

  const problems: ModuleProblem[] = moduleProblems(widget, textModule.parameters, null, undefined)
  if (p.text === undefined && !p.url)
    problems.push({ parameter: 'text', message: "'text' or 'url' is missing." })
  if (isUrl && !url)
    problems.push({ parameter: 'url', message: `'url': '${p.url}' is no web address.` })
  if (problems.length > 0)
    return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />

  const current = loaded?.url == url ? loaded : null
  const text: string | undefined = url
    ? current?.text
    : ([] as string[]).concat(p.text ?? []).join('\n')
  return (
    <ModuleArea title={p.title}>
      {url && !current && <Spinner label='Loading the text' />}
      {current?.error && (
        <Alert level='danger' title='The text could not be loaded'>
          {current.error} ({url})
        </Alert>
      )}
      {text !== undefined && (
        <div className='flex items-start gap-8'>
          <div ref={content} className={cx('min-w-0 flex-1', p.width == 'text' && 'max-w-[75ch]')}>
            <Markdown
              text={text}
              baseUrl={url ?? moduleBaseUrl(widget)}
              onCommand={(key, args) => latest.current.widgetHost.fireEvent(key, args)}
            />
          </div>
          {p.showContents && (
            <TableOfContents
              // the headings of another text
              key={text}
              container={content}
              selector='h2[id], h3[id]'
              className='sticky top-0 hidden w-56 shrink-0 md:block'
            />
          )}
        </div>
      )}
    </ModuleArea>
  )
}

export const textModule: StandardModule = {
  widgetClass: 'text',
  aliases: ['markdown'],
  title: 'Text',
  description:
    'Formatted text in Markdown: instructions, notes, news. Links can start commands: [New customer](command:crm.new-customer).',
  category: 'Content',
  icon: 'file-text',
  component: TextModule,
  parameters: [
    {
      name: 'text',
      title: 'Text',
      type: 'markdown',
      group: 'Data',
      description:
        'Markdown, as one text or as list of lines: headings, lists, tables, code, links, images. HTML is shown as text.',
    },
    {
      name: 'url',
      title: 'File with the text',
      type: 'url',
      group: 'Data',
      description:
        'Instead of the text: address of a Markdown file. Relative addresses start at the folder of the module.json; links and images in the file start at its folder.',
    },
    titleParameter,
    {
      name: 'showContents',
      title: 'On this page',
      type: 'boolean',
      default: false,
      group: 'Display',
      description: 'The headings as list next to the text, on narrow screens it is hidden.',
    },
    {
      name: 'width',
      title: 'Width',
      type: 'choice',
      default: 'text',
      choices: [
        { value: 'text', label: 'Good to read' },
        { value: 'full', label: 'Full width' },
      ],
      group: 'Display',
      description: 'Long lines are hard to read; the full width is for wide tables.',
    },
  ],
  events: [],
  outputs: [],
}

export default TextModule
