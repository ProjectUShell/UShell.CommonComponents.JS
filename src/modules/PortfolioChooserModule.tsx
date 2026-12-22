import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { IWidget } from 'ushell-modulebase'
import Alert from '../controls/Alert'
import Button from '../controls/Button'
import { cx } from '../controls/controlStyles'
import SearchInput from '../controls/SearchInput'
import Spinner from '../controls/Spinner'
import Icon from '../icons/Icon'
import { titleParameter } from './commonParameters'
import { ModuleProblem, StandardModule, resolveParameters } from './moduleDescription'
import { ModuleArea, ModuleProblems, moduleProblems } from './ModuleFrame'

/** one entry of a portfolio index (`PortfolioIndex.json` of the host) */
export interface PortfolioIndexEntry {
  label: string
  /** file of the portfolio, relative to the portfolio location, e.g. 'sales.portfolio.json' */
  portfolioUrl: string
  /** e.g. { "Region": "Europe", "Stage": "Test" } */
  tags?: { [tagName: string]: string }
  description?: string
  icon?: string
}

/** the name the shell loads a portfolio by: the file without '.json' ('sales.portfolio') */
export function portfolioName(portfolioUrl: string): string {
  return portfolioUrl
    .trim()
    .replace(/[?#].*$/, '')
    .replace(/\.json$/i, '')
}

/**
 * Where the portfolio index is: next to the portfolios of the shell
 * (`<meta name="portfolioLocation">`, otherwise the base address of the page).
 */
export function defaultPortfolioIndexUrl(doc: Document = document): string {
  const location: string | undefined = doc
    .querySelector<HTMLMetaElement>('meta[name="portfolioLocation"]')
    ?.content?.trim()
  const base: string = new URL(location || '.', doc.baseURI).href
  return new URL('PortfolioIndex.json', base.endsWith('/') ? base : base + '/').href
}

/** the address that opens the shell with a portfolio: its start page with '?portfolio=<name>' */
export function portfolioAddress(entry: PortfolioIndexEntry, doc: Document = document): string {
  return new URL('?portfolio=' + encodeURIComponent(portfolioName(entry.portfolioUrl)), doc.baseURI)
    .href
}

/** the portfolio the shell shows now ('default.portfolio' without '?portfolio=') */
export function currentPortfolioName(win: Window = window): string {
  return portfolioName(
    new URLSearchParams(win.location.search).get('portfolio') || 'default.portfolio',
  )
}

type Loaded =
  | { state: 'loading' }
  | { state: 'failed'; message: string }
  | { state: 'loaded'; entries: PortfolioIndexEntry[] }

/** loads and checks a portfolio index */
export async function loadPortfolioIndex(
  url: string,
  signal?: AbortSignal,
): Promise<PortfolioIndexEntry[]> {
  const response: Response = await fetch(url, { headers: { Accept: 'application/json' }, signal })
  if (!response.ok) throw new Error(`The server answered ${response.status}.`)
  // many servers answer unknown addresses with the start page of the application
  if (response.headers.get('content-type')?.includes('text/html'))
    throw new Error('The address is a web page and no portfolio index.')
  const raw: unknown = await response.json()
  if (!Array.isArray(raw)) throw new Error('The portfolio index is no list.')
  return raw
    .filter((e: any) => e && typeof e.portfolioUrl == 'string' && e.portfolioUrl.trim())
    .map((e: any) => ({
      label: typeof e.label == 'string' && e.label.trim() ? e.label : e.portfolioUrl,
      portfolioUrl: e.portfolioUrl,
      tags:
        e.tags && typeof e.tags == 'object'
          ? (Object.fromEntries(
              Object.entries(e.tags).filter(([, v]) => typeof v == 'string' && v),
            ) as { [tagName: string]: string })
          : {},
      description: typeof e.description == 'string' ? e.description : undefined,
      icon: typeof e.icon == 'string' ? e.icon : undefined,
    }))
}

export interface PortfolioChooserProps {
  /** address of the portfolio index; default: next to the portfolios of the shell */
  indexUrl?: string
  /** entries instead of loading them */
  entries?: PortfolioIndexEntry[]
  /** name of the portfolio shown now ('sales.portfolio'), marked in the list; default: from the page address */
  current?: string
  /** instead of following the address of the entry (the shell starts again with the portfolio) */
  onChoose?: (entry: PortfolioIndexEntry) => void
  /** from how many portfolios on a search field is shown; default 7 */
  searchFrom?: number
  /** tag names that are offered as filters, in this order; default: all tags of the entries */
  filterTags?: string[]
  className?: string
}

const unique = (values: string[]): string[] => Array.from(new Set(values))

/** a row of filter buttons for one tag */
const TagFilter: React.FC<{
  name: string
  values: string[]
  selected: string | undefined
  onSelect: (value: string | undefined) => void
}> = ({ name, values, selected, onSelect }) => {
  const choice = (label: string, value: string | undefined) => {
    const active: boolean = selected == value
    return (
      <button
        key={label}
        type='button'
        aria-pressed={active}
        onClick={() => onSelect(value)}
        className={cx(
          'cursor-pointer rounded-control border border-solid px-2.5 py-1 font-[inherit] text-xs outline-none transition-colors focus-visible:ushell-focus',
          active
            ? 'border-primary bg-primary-subtle font-semibold text-primary-text'
            : 'border-border bg-surface text-fg hover:bg-hover',
        )}
      >
        {label}
      </button>
    )
  }
  return (
    <div role='group' aria-label={name} className='flex flex-wrap items-center gap-1.5'>
      <span className='mr-1 min-w-16 text-xs font-semibold text-fg-muted'>{name}</span>
      {choice('All', undefined)}
      {values.map((v) => choice(v, v))}
    </div>
  )
}

/**
 * The portfolios of the host to choose from: search, filters by tags, the current one marked. Choosing
 * one opens the shell with it (a link, so it can also open in a new tab).
 */
export const PortfolioChooser: React.FC<PortfolioChooserProps> = ({
  indexUrl,
  entries: given,
  current,
  onChoose,
  searchFrom = 7,
  filterTags,
  className,
}) => {
  const url: string = useMemo(() => indexUrl || defaultPortfolioIndexUrl(), [indexUrl])
  const [loaded, setLoaded] = useState<Loaded>(() =>
    given ? { state: 'loaded', entries: given } : { state: 'loading' },
  )
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<{ [tag: string]: string | undefined }>({})

  useEffect(() => {
    if (given) {
      setLoaded({ state: 'loaded', entries: given })
      return
    }
    const abort = new AbortController()
    setLoaded({ state: 'loading' })
    loadPortfolioIndex(url, abort.signal).then(
      (entries) => !abort.signal.aborted && setLoaded({ state: 'loaded', entries }),
      (e) => {
        if (abort.signal.aborted) return
        console.warn(`The portfolio index '${url}' could not be loaded`, e)
        setLoaded({ state: 'failed', message: String(e?.message ?? e) })
      },
    )
    return () => abort.abort()
  }, [url, given, attempt])

  const all: PortfolioIndexEntry[] = loaded.state == 'loaded' ? loaded.entries : []
  const currentName: string = portfolioName(current ?? currentPortfolioName())
  const tagNames: string[] = useMemo(
    () => filterTags ?? unique(all.flatMap((e) => Object.keys(e.tags ?? {}))),
    [all, filterTags],
  )

  const matches = useCallback(
    (e: PortfolioIndexEntry, except?: string): boolean => {
      for (const tag of tagNames)
        if (tag != except && selected[tag] !== undefined && e.tags?.[tag] != selected[tag])
          return false
      const text: string = search.trim().toLowerCase()
      if (!text) return true
      return [e.label, e.portfolioUrl, e.description ?? '', ...Object.values(e.tags ?? {})].some(
        (v) => v.toLowerCase().includes(text),
      )
    },
    [tagNames, selected, search],
  )

  if (loaded.state == 'loading')
    return (
      <div className={cx('flex items-center gap-2 p-2 text-fg-muted', className)}>
        <Spinner size='small' label='Loading the portfolios' />
        <span>Loading the portfolios…</span>
      </div>
    )
  if (loaded.state == 'failed')
    return (
      <Alert
        level='danger'
        title='The portfolios could not be loaded'
        className={className}
        action={
          <Button size='small' onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </Button>
        }
      >
        {loaded.message} ({url})
      </Alert>
    )

  const shown: PortfolioIndexEntry[] = all
    .filter((e) => matches(e))
    .sort((a, b) => a.label.localeCompare(b.label))
  const filtered: boolean = !!search.trim() || Object.values(selected).some((v) => v !== undefined)

  return (
    <div className={cx('flex min-w-0 flex-col gap-3', className)}>
      {(all.length >= searchFrom || search) && (
        <SearchInput
          value={search}
          onChange={setSearch}
          debounceMs={0}
          placeholder='Find a portfolio'
          aria-label='Find a portfolio'
          className='max-w-sm'
        />
      )}
      {tagNames.length > 0 && all.length > 1 && (
        <div className='flex flex-col gap-1.5'>
          {tagNames.map((tag) => (
            <TagFilter
              key={tag}
              name={tag}
              // only values that still lead to a portfolio with the other filters
              values={unique(
                all
                  .filter((e) => matches(e, tag))
                  .map((e) => e.tags?.[tag])
                  .filter((v): v is string => !!v),
              ).sort((a, b) => a.localeCompare(b))}
              selected={selected[tag]}
              onSelect={(value) => setSelected((s) => ({ ...s, [tag]: value }))}
            />
          ))}
        </div>
      )}
      {all.length == 0 && <p className='m-0 text-fg-muted'>There are no portfolios.</p>}
      {all.length > 0 && shown.length == 0 && (
        <div className='flex flex-wrap items-center gap-2 text-fg-muted'>
          <span>No portfolio matches.</span>
          {filtered && (
            <Button
              size='small'
              variant='subtle'
              onClick={() => {
                setSearch('')
                setSelected({})
              }}
            >
              Show all
            </Button>
          )}
        </div>
      )}
      {shown.length > 0 && (
        <ul
          className='m-0 grid list-none gap-2 p-0'
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))' }}
          aria-label='Portfolios'
        >
          {shown.map((e) => {
            const isCurrent: boolean = portfolioName(e.portfolioUrl) == currentName
            const tags: [string, string][] = Object.entries(e.tags ?? {})
            return (
              <li key={e.portfolioUrl} className='min-w-0'>
                <a
                  href={portfolioAddress(e)}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={(event) => {
                    if (!onChoose) return
                    event.preventDefault()
                    onChoose(e)
                  }}
                  className={cx(
                    'flex h-full min-w-0 items-start gap-3 rounded-panel border border-solid bg-surface p-panel text-left text-fg no-underline outline-none transition-shadow hover:shadow-panel focus-visible:ushell-focus',
                    isCurrent ? 'border-primary' : 'border-border',
                  )}
                >
                  <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-primary-subtle text-primary-text'>
                    <Icon name={e.icon || 'briefcase'} size={20} />
                  </span>
                  <span className='flex min-w-0 flex-1 flex-col gap-1 self-center'>
                    <span className='flex min-w-0 items-center gap-2'>
                      <span className='break-words font-semibold'>{e.label}</span>
                      {isCurrent && (
                        <span className='inline-flex shrink-0 items-center gap-1 rounded-control bg-primary-subtle px-1.5 py-0.5 text-xs font-semibold text-primary-text'>
                          <Icon name='check' size={12} />
                          Current
                        </span>
                      )}
                    </span>
                    {e.description && (
                      <span className='break-words text-xs text-fg-muted'>{e.description}</span>
                    )}
                    {tags.length > 0 && (
                      <span className='flex flex-wrap gap-1'>
                        {tags.map(([name, value]) => (
                          <span
                            key={name}
                            title={name}
                            className='rounded-control border border-solid border-border px-1.5 py-0.5 text-xs text-fg-muted'
                          >
                            {value}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

interface PortfolioChooserModuleParameters {
  title?: string
  description?: string
  indexUrl?: string
  filterTags?: string[]
  searchFrom: number
}

const PortfolioChooserModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const p: PortfolioChooserModuleParameters = resolveParameters(
    portfolioChooserModule.parameters,
    widget.state.unitOfWork,
  )
  const problems: ModuleProblem[] = moduleProblems(
    widget,
    portfolioChooserModule.parameters,
    null,
    undefined,
  )
  if (problems.length > 0)
    return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />
  return (
    <ModuleArea title={p.title}>
      {p.description && <p className='m-0 max-w-[75ch] text-fg-muted'>{p.description}</p>}
      <PortfolioChooser
        indexUrl={p.indexUrl || undefined}
        filterTags={p.filterTags && p.filterTags.length > 0 ? p.filterTags : undefined}
        searchFrom={p.searchFrom}
      />
    </ModuleArea>
  )
}

export const portfolioChooserModule: StandardModule = {
  widgetClass: 'portfolio-chooser',
  aliases: ['portfolioChooser'],
  title: 'Portfolio chooser',
  description:
    'The portfolios of the host to choose from (its PortfolioIndex.json), with search and filters by their tags. Choosing one starts the shell with it.',
  category: 'Content',
  icon: 'briefcase',
  component: PortfolioChooserModule,
  parameters: [
    titleParameter,
    {
      name: 'description',
      title: 'Description',
      type: 'text',
      group: 'Display',
      description: 'Text above the portfolios.',
    },
    {
      name: 'indexUrl',
      title: 'Portfolio index',
      type: 'url',
      group: 'Data',
      description:
        "Address of the portfolio index (a list of { label, portfolioUrl, tags }). Default: 'PortfolioIndex.json' next to the portfolios of the shell.",
    },
    {
      name: 'filterTags',
      title: 'Filters',
      type: 'texts',
      group: 'Display',
      description:
        'Tag names offered as filters, in this order. Default: all tags of the portfolios.',
    },
    {
      name: 'searchFrom',
      title: 'Search from',
      type: 'number',
      group: 'Display',
      default: 7,
      description: 'From how many portfolios on a search field is shown.',
    },
  ],
  events: [],
  outputs: [],
}

export default PortfolioChooserModule
