import React, { useId, useMemo } from 'react'
import { cx } from './controlStyles'
import { MarkdownBlock, MarkdownInline, parseMarkdown, safeUrl } from './markdownModel'

export interface MarkdownProps {
  /** Markdown; HTML in it is shown as text */
  text: string
  /** relative links and images start here (default: the address of the page) */
  baseUrl?: string
  /**
   * links like `[New customer](command:crm.new-customer?country=3)`: gets the key and the values behind
   * the question mark. Without it they are shown as text.
   */
  onCommand?: (key: string, args: { [name: string]: string }) => void
  /** called before a link is opened, `preventDefault` stops it */
  onLinkClick?: (url: string, e: React.MouseEvent) => void
  /** heading level of `#` (default 2; the page has the level 1) */
  headingLevel?: 1 | 2 | 3 | 4
  'aria-label'?: string
  className?: string
}

const headingSizes = [
  'text-2xl font-semibold',
  'text-xl font-semibold',
  'text-base font-semibold',
  'text-sm font-semibold',
]
const linkClassName =
  'cursor-pointer rounded-control border-0 bg-transparent p-0 text-left font-[inherit] text-primary-text underline outline-none hover:no-underline focus-visible:ushell-focus'

/** a=1&b=2 */
function valuesOf(query: string | undefined): { [name: string]: string } {
  const result: { [name: string]: string } = {}
  new URLSearchParams(query ?? '').forEach((value, name) => (result[name] = value))
  return result
}

/**
 * Formatted text: help pages, notes, descriptions. Headings, lists, tables, code, links and images.
 * It creates elements, never HTML, so texts of users cannot bring scripts along.
 *
 * @example
 * <Markdown text={'## Welcome\n\nStart with a [new customer](command:crm.new-customer).'} onCommand={run} />
 */
const Markdown: React.FC<MarkdownProps> = ({
  text,
  baseUrl,
  onCommand,
  onLinkClick,
  headingLevel = 2,
  className,
  ...rest
}) => {
  const prefix: string = useId()
  const blocks: MarkdownBlock[] = useMemo(() => parseMarkdown(text), [text])

  const jump = (id: string) => {
    const element = document.getElementById(prefix + id)
    if (!element) return
    element.scrollIntoView?.({ block: 'start' })
    element.focus({ preventScroll: true })
  }

  const inline = (nodes: MarkdownInline[]): React.ReactNode =>
    nodes.map((n, i) => {
      switch (n.type) {
        case 'text':
          return n.text
        case 'code':
          return (
            <code
              key={i}
              className='break-words rounded-control bg-surface-sunken px-1 py-0.5 font-mono text-[0.9em]'
            >
              {n.text}
            </code>
          )
        case 'break':
          return <br key={i} />
        case 'strong':
          return <strong key={i}>{inline(n.children)}</strong>
        case 'em':
          return <em key={i}>{inline(n.children)}</em>
        case 'del':
          return <del key={i}>{inline(n.children)}</del>
        case 'image': {
          const src: string | null = safeUrl(n.url, baseUrl, ['http:', 'https:'])
          return src ? (
            <img key={i} src={src} alt={n.alt} title={n.title} className='h-auto max-w-full' />
          ) : (
            n.alt
          )
        }
        case 'link': {
          const command = /^command:([^?]+)(?:\?(.*))?$/.exec(n.url)
          if (command) {
            if (!onCommand) return <React.Fragment key={i}>{inline(n.children)}</React.Fragment>
            return (
              <button
                key={i}
                type='button'
                title={n.title}
                className={linkClassName}
                onClick={() => onCommand(command[1], valuesOf(command[2]))}
              >
                {inline(n.children)}
              </button>
            )
          }
          if (n.url.startsWith('#')) {
            let id: string = n.url.slice(1)
            try {
              id = decodeURIComponent(id)
            } catch {
              // a single % in the name
            }
            return (
              <a
                key={i}
                href={'#' + prefix + id}
                title={n.title}
                className={linkClassName}
                onClick={(e) => {
                  // the address of the page belongs to the application
                  e.preventDefault()
                  jump(id)
                }}
              >
                {inline(n.children)}
              </a>
            )
          }
          const href: string | null = safeUrl(n.url, baseUrl)
          if (!href) return <React.Fragment key={i}>{inline(n.children)}</React.Fragment>
          return (
            <a
              key={i}
              href={href}
              title={n.title}
              className={linkClassName}
              // the application stays open
              target={/^https?:/.test(href) ? '_blank' : undefined}
              rel='noopener noreferrer'
              onClick={(e) => onLinkClick?.(href, e)}
            >
              {inline(n.children)}
            </a>
          )
        }
      }
    })

  const block = (b: MarkdownBlock, key: number, tight = false): React.ReactNode => {
    switch (b.type) {
      case 'heading': {
        const Heading = ('h' + Math.min(6, headingLevel + b.level - 1)) as 'h2'
        return (
          <Heading
            key={key}
            id={prefix + b.id}
            tabIndex={-1}
            className={cx(
              'm-0 scroll-mt-2 outline-none [&:not(:first-child)]:mt-3',
              headingSizes[Math.min(b.level, headingSizes.length) - 1],
            )}
          >
            {inline(b.children)}
          </Heading>
        )
      }
      case 'paragraph':
        return tight ? (
          <React.Fragment key={key}>{inline(b.children)}</React.Fragment>
        ) : (
          <p key={key} className='m-0'>
            {inline(b.children)}
          </p>
        )
      case 'rule':
        return <hr key={key} className='m-0 w-full border-0 border-t border-border' />
      case 'code':
        return (
          <pre
            key={key}
            tabIndex={0}
            className='m-0 max-w-full overflow-auto rounded-control border border-border bg-surface-sunken p-3 font-mono text-xs leading-relaxed outline-none focus-visible:ushell-focus'
          >
            <code>{b.text}</code>
          </pre>
        )
      case 'quote':
        return (
          <blockquote
            key={key}
            className='m-0 flex flex-col gap-3 border-0 border-l-4 border-solid border-border pl-3 text-fg-muted'
          >
            {b.children.map((c, i) => block(c, i))}
          </blockquote>
        )
      case 'list': {
        const List = b.ordered ? 'ol' : 'ul'
        return (
          <List
            key={key}
            start={b.ordered && b.start != 1 ? b.start : undefined}
            className={cx(
              'm-0 flex flex-col pl-6',
              b.tight ? 'gap-1' : 'gap-3',
              b.ordered ? 'list-decimal' : 'list-disc',
            )}
          >
            {b.items.map((item, i) => (
              <li key={i} className={item.checked === undefined ? undefined : 'list-none'}>
                {item.checked !== undefined && (
                  <input
                    type='checkbox'
                    checked={item.checked}
                    disabled
                    aria-label={item.checked ? 'Done' : 'Open'}
                    className='-ml-5 mr-2 align-middle'
                  />
                )}
                {b.tight ? (
                  item.children.map((c, k) => block(c, k, true))
                ) : (
                  <div className='flex flex-col gap-3'>
                    {item.children.map((c, k) => block(c, k))}
                  </div>
                )}
              </li>
            ))}
          </List>
        )
      }
      case 'table':
        return (
          <div key={key} className='max-w-full overflow-auto'>
            <table className='border-collapse text-sm'>
              <thead>
                <tr>
                  {b.header.map((c, i) => (
                    <th
                      key={i}
                      scope='col'
                      className='border border-solid border-border bg-surface-sunken px-3 py-1.5 font-semibold'
                      style={{ textAlign: b.align[i] ?? 'left' }}
                    >
                      {inline(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((c, i) => (
                      <td
                        key={i}
                        className='border border-solid border-border px-3 py-1.5 align-top'
                        style={{ textAlign: b.align[i] ?? 'left' }}
                      >
                        {inline(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
    }
  }

  return (
    <div
      aria-label={rest['aria-label']}
      role={rest['aria-label'] ? 'region' : undefined}
      className={cx(
        'flex min-w-0 flex-col gap-3 break-words text-sm leading-relaxed text-fg',
        className,
      )}
    >
      {blocks.map((b, i) => block(b, i))}
    </div>
  )
}

export default Markdown
