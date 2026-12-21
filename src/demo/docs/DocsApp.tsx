import React, { useEffect, useMemo, useRef, useState } from 'react'
import '../demo.css'
import {
  applyUShellTheme,
  defaultUShellPrimaryColor,
  NavMenu,
  NavMenuItem,
  Select,
  Switch,
  UShellLook,
  ushellLooks,
  ushellPrimaryColors,
} from '../../index'
import { cx } from '../../controls/controlStyles'
import { DocPage, Section } from './docsKit'
import { areaHref, DocArea, docAreas } from './docsAreas'
import { DocEntry, entries, readPageOf } from './docsEntries'
import { firstSentence, PageInfo, SearchPage } from './docsIndex'
import DocsSearch from './DocsSearch'
import LegacyPlayground from '../DemoOverview'

const areaOf = (section: string): DocArea | undefined =>
  docAreas.find((a) => a.sections.includes(section))

function infoOf(e: DocEntry): PageInfo {
  const page = e.render(() => undefined)
  const info = React.isValidElement(page) ? readPageOf(page.type) : undefined
  return { lead: e.summary ?? info?.lead ?? '', hits: info?.hits ?? [] }
}

const searchPages: SearchPage[] = entries.map((e) => ({
  id: e.id,
  title: e.title,
  area: areaOf(e.section)?.title ?? '',
  legacy: areaOf(e.section)?.id == 'legacy',
  info: infoOf(e),
}))

/** all pages of an area with one sentence each */
const AreaOverview: React.FC<{ area: DocArea }> = ({ area }) => (
  <DocPage title={area.title} lead={area.lead}>
    {area.sections.map((s) => {
      const items: DocEntry[] = entries.filter((e) => e.section == s)
      if (items.length == 0) return null
      return (
        <Section key={s} title={s}>
          <div className='grid gap-3 sm:grid-cols-2'>
            {items.map((e) => (
              <a
                key={e.id}
                href={'#/' + e.id}
                className='flex flex-col gap-1 rounded-panel border border-border bg-surface p-3 no-underline transition-colors hover:border-primary focus-visible:ushell-focus'
              >
                <span className='text-sm font-semibold text-fg'>{e.title}</span>
                <span className='text-sm text-fg-muted'>
                  {firstSentence(searchPages.find((p) => p.id == e.id)?.info?.lead ?? '')}
                </span>
              </a>
            ))}
          </div>
        </Section>
      )
    })}
  </DocPage>
)

/** '#/reports/props' -> page 'reports', element 'props' */
function currentRoute(): { id: string; anchor: string } {
  const [id, anchor] = window.location.hash.replace(/^#\/?/, '').split('/')
  return { id: id || 'introduction', anchor: anchor ?? '' }
}

const collapsedKey: string = 'UShellDocsCollapsed'
function loadCollapsed(): string[] {
  try {
    const c = JSON.parse(localStorage.getItem(collapsedKey) ?? '')
    if (Array.isArray(c)) return c
  } catch {
    /* all open */
  }
  return []
}

interface DocsTheme {
  look: UShellLook
  primaryColor: string
  density: 'normal' | 'compact'
  dark: boolean
}
const themeKey: string = 'UShellDocsTheme'
function loadTheme(): DocsTheme {
  try {
    const t = JSON.parse(localStorage.getItem(themeKey) ?? '')
    if (t && t.look) return t
  } catch {
    /* defaults */
  }
  return {
    look: 'business',
    primaryColor: defaultUShellPrimaryColor,
    density: 'normal',
    dark: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  }
}

const ThemeBar: React.FC<{ theme: DocsTheme; setTheme: (t: DocsTheme) => void }> = ({
  theme,
  setTheme,
}) => (
  <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
    <div className='w-32'>
      <Select
        aria-label='Look'
        size='small'
        options={ushellLooks.map((l) => ({
          value: l.id,
          label: l.label,
          description: l.description,
        }))}
        minListWidth={260}
        value={theme.look}
        onChange={(v) => v && setTheme({ ...theme, look: v })}
      />
    </div>
    <div className='flex items-center gap-1' role='radiogroup' aria-label='Primary color'>
      {ushellPrimaryColors.map((c) => (
        <button
          key={c.value}
          type='button'
          role='radio'
          aria-checked={theme.primaryColor == c.value}
          aria-label={c.label}
          title={c.label}
          onClick={() => setTheme({ ...theme, primaryColor: c.value })}
          className={cx(
            'h-4 w-4 rounded-full ring-offset-1 ring-offset-surface focus-visible:ushell-focus',
            theme.primaryColor == c.value && 'ring-2 ring-fg',
          )}
          style={{ backgroundColor: c.value }}
        />
      ))}
    </div>
    <Switch
      size='small'
      label='Compact'
      checked={theme.density == 'compact'}
      onChange={(c) => setTheme({ ...theme, density: c ? 'compact' : 'normal' })}
    />
    <Switch
      size='small'
      label='Dark'
      checked={theme.dark}
      onChange={(c) => setTheme({ ...theme, dark: c })}
    />
  </div>
)

/**
 * Developer documentation of ushell-common-components (npm run demo / demo:build).
 * Hash routes (#/button), so the static build can be published on any web server.
 */
const DocsApp: React.FC = () => {
  const [{ id, anchor }, setRoute] = useState(currentRoute)
  const [collapsed, setCollapsed] = useState<string[]>(loadCollapsed)
  const main = useRef<HTMLElement>(null)
  const [theme, setThemeState] = useState<DocsTheme>(loadTheme)
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    const onHash = () => {
      setRoute(currentRoute())
      setNavOpen(false)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    applyUShellTheme({
      look: theme.look,
      primaryColor: theme.primaryColor,
      density: theme.density,
      colorMode: theme.dark ? 'dark' : 'light',
    })
    localStorage.setItem(themeKey, JSON.stringify(theme))
  }, [theme])

  const go = (target: string) => {
    window.location.hash = '#/' + target
  }
  const entry: DocEntry | undefined = entries.find((e) => e.id == id)
  const overview: DocArea | undefined = docAreas.find((a) => id == 'overview-' + a.id)
  const area: DocArea = overview ?? areaOf(entry?.section ?? '') ?? docAreas[0]
  const title: string | undefined = entry?.title ?? overview?.title
  useEffect(() => {
    document.title = (title ? title + ' - ' : '') + 'U-Shell Components'
  }, [title])

  // a page starts at the top, a link to an example or prop scrolls to it and marks it
  useEffect(() => {
    main.current?.scrollTo?.(0, 0)
    if (!anchor) return
    const timer = setTimeout(() => {
      const target = document.getElementById(anchor)
      target?.scrollIntoView({ block: 'start' })
      target?.animate?.(
        [{ backgroundColor: 'var(--us-primary-subtle)' }, { backgroundColor: 'transparent' }],
        { duration: 2000 },
      )
    }, 100)
    return () => clearTimeout(timer)
  }, [id, anchor])

  // the group of the opened page is open, the others stay as the user left them
  useEffect(() => {
    if (entry) setCollapsed((c) => c.filter((s) => s != entry.section))
  }, [entry])
  useEffect(() => localStorage.setItem(collapsedKey, JSON.stringify(collapsed)), [collapsed])

  const menu: NavMenuItem[] = useMemo(() => {
    const groups: NavMenuItem[] = area.sections.map((s) => ({
      id: s,
      label: <span className='font-semibold'>{s}</span>,
      children: entries
        .filter((e) => e.section == s)
        .map((e) => ({
          id: e.id,
          label: e.title,
          href: '#/' + e.id,
        })),
    }))
    if (area.id == 'legacy')
      groups[groups.length - 1].children = [
        { id: 'playground', label: 'Legacy playground', href: '#/playground' },
      ]
    if (area.startPage) return groups
    const start: string = 'overview-' + area.id
    return [{ id: start, label: 'Overview', href: '#/' + start }, ...groups]
  }, [area])

  if (id == 'playground') {
    return (
      <>
        <LegacyPlayground />
        <a
          href='#/introduction'
          className='fixed bottom-4 right-4 z-[20000] rounded-control bg-primary px-3 py-1.5 text-sm text-primary-fg shadow-overlay'
        >
          ← Documentation
        </a>
      </>
    )
  }

  return (
    <div className='flex h-screen flex-col bg-canvas text-fg'>
      <header className='flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-2'>
        <button
          type='button'
          className='rounded-control p-1 text-fg-muted hover:bg-hover lg:hidden'
          aria-label='Navigation'
          onClick={() => setNavOpen((o) => !o)}
        >
          ☰
        </button>
        <a href='#/introduction' className='flex items-center gap-2 text-fg no-underline'>
          <span className='flex h-7 w-7 items-center justify-center rounded-control bg-primary text-sm font-bold text-primary-fg'>
            U
          </span>
          <span className='font-semibold'>U-Shell Components</span>
          <span className='rounded-control bg-surface-sunken px-1.5 py-px text-xs text-fg-muted'>
            2.0
          </span>
        </a>
        <nav
          aria-label='Areas'
          className='order-last flex w-full gap-1 overflow-x-auto xl:order-none xl:ml-4 xl:w-auto'
        >
          {docAreas.map((a) => (
            <a
              key={a.id}
              href={areaHref(a)}
              aria-current={a == area ? 'true' : undefined}
              className={cx(
                'rounded-control px-3 py-1.5 text-sm font-medium no-underline focus-visible:ushell-focus',
                a == area
                  ? 'bg-primary-subtle text-primary-text'
                  : 'text-fg-muted hover:bg-hover hover:text-fg',
              )}
            >
              {a.title}
            </a>
          ))}
        </nav>
        <div className='ml-auto flex flex-wrap items-center gap-4'>
          <DocsSearch pages={searchPages} />
          <ThemeBar theme={theme} setTheme={setThemeState} />
        </div>
      </header>
      <div className='relative flex min-h-0 flex-1'>
        <div
          className={cx(
            'w-64 shrink-0 flex-col overflow-y-auto border-r border-border bg-nav p-3',
            navOpen ? 'absolute inset-y-0 left-0 z-50 flex shadow-overlay' : 'hidden lg:flex',
          )}
        >
          <NavMenu
            aria-label={area.title}
            items={menu}
            value={id}
            expanded={area.sections.filter((s) => !collapsed.includes(s))}
            onExpandedChange={(open) =>
              setCollapsed((c) => [
                ...c.filter((s) => !area.sections.includes(s)),
                ...area.sections.filter((s) => !open.includes(s)),
              ])
            }
          />
        </div>
        <main ref={main} id='docs-main' className='min-w-0 flex-1 overflow-y-auto'>
          {entry ? (
            <React.Fragment key={id}>{entry.render(go)}</React.Fragment>
          ) : overview ? (
            <AreaOverview key={id} area={overview} />
          ) : (
            <div className='p-10 text-fg-muted'>
              Page not found. <a href='#/introduction'>Back to the introduction</a>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default DocsApp
