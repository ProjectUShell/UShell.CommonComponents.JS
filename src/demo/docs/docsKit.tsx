import React, { createContext, useContext, useRef, useState } from 'react'
import { cx } from '../../controls/controlStyles'
import MenuButton from '../../controls/MenuButton'
import TableOfContents, { useTableOfContents } from '../../controls/TableOfContents'

/** id of a heading: 'Column types' -> 'column-types' */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** the id of the enclosing Section (examples get '<section>--<example>' - titles repeat across sections) */
const SectionContext = createContext<string>('')

/*
 * Building blocks of the documentation pages (developer documentation of ushell-common-components).
 */

export type DocStatus = 'new' | 'stable' | 'deprecated' | 'legacy'

const statusStyles: { [s in DocStatus]: string } = {
  new: 'bg-success-subtle text-success',
  stable: 'bg-primary-subtle text-primary-text',
  deprecated: 'bg-warning-subtle text-warning',
  legacy: 'bg-surface-sunken text-fg-muted',
}

export const StatusBadge: React.FC<{ status: DocStatus }> = ({ status }) => (
  <span
    className={cx(
      'rounded-control px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
      statusStyles[status],
    )}
  >
    {status}
  </span>
)

/**
 * Cuts a region out of the raw source of an example file:
 *   // #region Name ... // #endregion
 * and removes the common indentation.
 */
export function region(raw: string, name: string): string {
  const start: number = raw.indexOf(`// #region ${name}\n`)
  if (start < 0) return raw
  const from: number = start + `// #region ${name}\n`.length
  const end: number = raw.indexOf('// #endregion', from)
  const lines: string[] = raw
    .slice(from, end < 0 ? undefined : end)
    .replace(/\r/g, '')
    .split('\n')
  while (lines.length && lines[lines.length - 1].trim() == '') lines.pop()
  const indent: number = Math.min(
    ...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length),
  )
  return lines.map((l) => l.slice(indent)).join('\n')
}

export const CodeBlock: React.FC<{ code: string; className?: string }> = ({ code, className }) => {
  const [copied, setCopied] = useState(false)
  return (
    <div className={cx('group relative', className)}>
      <pre className='m-0 overflow-auto rounded-control border border-border bg-surface-sunken p-3 font-mono text-xs leading-relaxed text-fg'>
        <code>{code}</code>
      </pre>
      <button
        type='button'
        className='absolute right-2 top-2 rounded-control border border-border bg-surface px-2 py-0.5 text-xs text-fg-muted opacity-0 transition-opacity hover:text-fg focus-visible:opacity-100 group-hover:opacity-100'
        onClick={() => {
          navigator.clipboard?.writeText(code)
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        }}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}

export const InlineCode: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <code className='rounded-[3px] bg-surface-sunken px-1 py-px font-mono text-[0.85em] text-fg'>
    {children}
  </code>
)

/** one documentation page */
export const DocPage: React.FC<{
  title: string
  /** one-sentence summary under the title */
  lead: React.ReactNode
  status?: DocStatus
  /** component names for the import line */
  imports?: string[]
  children: React.ReactNode
}> = ({ title, lead, status, imports, children }) => {
  // "On this page": sections (h2) and examples (h3) of the page
  const content = useRef<HTMLElement>(null)
  const toc = useTableOfContents({ container: content })
  const sections = toc.items.filter((i) => i.level == 1)
  return (
    <div className='mx-auto flex w-full max-w-6xl gap-10 px-8 py-10'>
      <article ref={content} className='flex min-w-0 max-w-4xl flex-1 flex-col gap-8'>
        <header className='flex flex-col gap-3 border-b border-border pb-6'>
          <div className='flex items-center gap-3'>
            <h1 className='m-0 text-3xl font-semibold tracking-tight text-fg'>{title}</h1>
            {status && <StatusBadge status={status}></StatusBadge>}
            {sections.length > 1 && (
              // narrow screens: the sections as a menu
              <div className='ml-auto xl:hidden'>
                <MenuButton
                  label='On this page'
                  size='small'
                  variant='secondary'
                  items={sections.map((i) => ({
                    id: i.id,
                    label: i.label,
                    onClick: () => toc.scrollTo(i.id),
                  }))}
                />
              </div>
            )}
          </div>
          <p className='m-0 max-w-2xl text-base text-fg-muted'>{lead}</p>
          {imports && imports.length > 0 && (
            <CodeBlock
              code={`import { ${imports.join(', ')} } from 'ushell-common-components'`}
            ></CodeBlock>
          )}
        </header>
        {children}
      </article>
      {toc.items.length > 1 && (
        <aside className='sticky top-6 hidden max-h-[calc(100vh-7rem)] w-56 shrink-0 self-start overflow-y-auto xl:block'>
          <TableOfContents state={toc} collapseInactive size='small' />
        </aside>
      )}
    </div>
  )
}

export const Section: React.FC<{ title: string; id?: string; children: React.ReactNode }> = ({
  title,
  id,
  children,
}) => {
  const sectionId: string = id ?? slug(title)
  return (
    <section className='flex scroll-mt-6 flex-col gap-4'>
      <h2 id={sectionId} className='m-0 scroll-mt-6 text-xl font-semibold text-fg outline-none'>
        {title}
      </h2>
      <SectionContext.Provider value={sectionId}>{children}</SectionContext.Provider>
    </section>
  )
}

export const Prose: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className='flex max-w-3xl flex-col gap-3 text-sm leading-relaxed text-fg [&_a]:text-primary-text [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ul]:m-0 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1 [&_p]:m-0'>
    {children}
  </div>
)

/** live example with its source code */
export const Example: React.FC<{
  title: string
  description?: React.ReactNode
  code?: string
  /** layout of the preview area */
  layout?: 'row' | 'column' | 'free'
  children: React.ReactNode
}> = ({ title, description, code, layout = 'row', children }) => {
  const [showCode, setShowCode] = useState(false)
  const sectionId: string = useContext(SectionContext)
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex flex-col gap-0.5'>
        <h3
          id={(sectionId ? sectionId + '--' : '') + slug(title)}
          className='m-0 scroll-mt-6 text-base font-semibold text-fg outline-none'
        >
          {title}
        </h3>
        {description && <p className='m-0 text-sm text-fg-muted'>{description}</p>}
      </div>
      <div className='overflow-hidden rounded-panel border border-border'>
        <div
          data-toc-ignore
          className={cx(
            'bg-surface p-6',
            layout == 'row' && 'flex flex-wrap items-center gap-3',
            layout == 'column' && 'flex flex-col gap-4',
          )}
        >
          {children}
        </div>
        {code && (
          <div className='border-t border-border bg-surface-sunken'>
            <button
              type='button'
              className='flex w-full items-center gap-1 px-3 py-1.5 text-left text-xs font-medium text-fg-muted hover:text-fg focus-visible:ushell-focus'
              aria-expanded={showCode}
              onClick={() => setShowCode((s) => !s)}
            >
              <span className={cx('inline-block transition-transform', showCode && 'rotate-90')}>
                ›
              </span>
              {showCode ? 'Hide code' : 'Show code'}
            </button>
            {showCode && (
              <CodeBlock
                code={code}
                className='[&_pre]:rounded-none [&_pre]:border-0 [&_pre]:border-t'
              ></CodeBlock>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export interface PropRow {
  name: string
  type: string
  default?: string
  description: React.ReactNode
  /** marks props kept for compatibility */
  deprecated?: boolean
}

export const PropsTable: React.FC<{ rows: PropRow[]; title?: string }> = ({ rows, title }) => (
  <div className='flex flex-col gap-2'>
    {title && <h3 className='m-0 text-base font-semibold text-fg'>{title}</h3>}
    <div className='overflow-auto rounded-panel border border-border'>
      <table className='w-full border-collapse text-left text-sm'>
        <thead>
          <tr className='bg-surface-sunken text-xs uppercase tracking-wide text-fg-muted'>
            <th className='border-b border-border px-3 py-2 font-semibold'>Prop</th>
            <th className='border-b border-border px-3 py-2 font-semibold'>Type</th>
            <th className='border-b border-border px-3 py-2 font-semibold'>Default</th>
            <th className='border-b border-border px-3 py-2 font-semibold'>Description</th>
          </tr>
        </thead>
        <tbody className='bg-surface'>
          {rows.map((r) => (
            <tr key={r.name} id={'prop-' + slug(r.name)} className='scroll-mt-6 align-top'>
              <td className='w-44 max-w-[14rem] break-words border-b border-border px-3 py-2 font-mono text-xs text-primary-text'>
                {r.name}
                {r.deprecated && (
                  <span className='ml-1 font-sans text-[10px] uppercase text-warning'>
                    deprecated
                  </span>
                )}
              </td>
              <td className='border-b border-border px-3 py-2 font-mono text-xs text-fg-muted'>
                {r.type}
              </td>
              <td className='whitespace-nowrap border-b border-border px-3 py-2 font-mono text-xs text-fg-muted'>
                {r.default ?? '–'}
              </td>
              <td className='border-b border-border px-3 py-2 text-fg'>{r.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
)

/** do / don't lists */
export const Guidelines: React.FC<{ dos: React.ReactNode[]; donts: React.ReactNode[] }> = ({
  dos,
  donts,
}) => (
  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
    <div className='flex flex-col gap-2 rounded-panel border border-border border-t-4 border-t-success bg-surface p-4'>
      <span className='text-sm font-semibold text-success'>Do</span>
      <ul className='m-0 flex flex-col gap-1.5 p-0 pl-4 text-sm text-fg'>
        {dos.map((d, i) => (
          <li key={i} className='list-disc'>
            {d}
          </li>
        ))}
      </ul>
    </div>
    <div className='flex flex-col gap-2 rounded-panel border border-border border-t-4 border-t-danger bg-surface p-4'>
      <span className='text-sm font-semibold text-danger'>Don't</span>
      <ul className='m-0 flex flex-col gap-1.5 p-0 pl-4 text-sm text-fg'>
        {donts.map((d, i) => (
          <li key={i} className='list-disc'>
            {d}
          </li>
        ))}
      </ul>
    </div>
  </div>
)

export const Callout: React.FC<{
  tone?: 'info' | 'warning'
  title?: string
  children: React.ReactNode
}> = ({ tone = 'info', title, children }) => (
  <div
    className={cx(
      'flex flex-col gap-1 rounded-panel border-l-4 p-4 text-sm text-fg',
      tone == 'warning'
        ? 'border-l-warning bg-warning-subtle'
        : 'border-l-primary bg-primary-subtle',
    )}
  >
    {title && <span className='font-semibold'>{title}</span>}
    <div className='[&_p]:m-0'>{children}</div>
  </div>
)

/** keyboard table for the accessibility section */
export const KeyboardTable: React.FC<{ rows: [string, React.ReactNode][] }> = ({ rows }) => (
  <table className='w-full max-w-2xl border-collapse text-sm'>
    <tbody>
      {rows.map(([k, d]) => (
        <tr key={k}>
          <td className='w-40 border-b border-border py-1.5 pr-3 align-top'>
            {k.split(' / ').map((key, i) => (
              <React.Fragment key={key}>
                {i > 0 && <span className='text-fg-subtle'> / </span>}
                <kbd className='rounded-[3px] border border-border-strong bg-surface-sunken px-1.5 py-px font-mono text-xs'>
                  {key}
                </kbd>
              </React.Fragment>
            ))}
          </td>
          <td className='border-b border-border py-1.5 text-fg'>{d}</td>
        </tr>
      ))}
    </tbody>
  </table>
)
