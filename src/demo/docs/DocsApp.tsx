import React, { useEffect, useMemo, useState } from 'react'
import '../demo.css'
import {
  applyUShellTheme,
  defaultUShellPrimaryColor,
  Select,
  Switch,
  UShellLook,
  ushellLooks,
  ushellPrimaryColors,
} from '../../index'
import { cx } from '../../controls/controlStyles'
import { DocStatus, StatusBadge } from './docsKit'
import * as foundation from './pages/FoundationPages'
import * as buttons from './pages/ButtonPages'
import * as inputs from './pages/InputPages'
import * as choices from './pages/ChoicePages'
import * as feedback from './pages/FeedbackPages'
import * as nav from './pages/NavigationPages'
import * as layout from './pages/LayoutPages'
import * as data from './pages/DataPages'
import * as charts from './pages/ChartPages'
import * as reports from './pages/ReportPages'
import * as binding from './pages/BindingPages'
import * as massEdit from './pages/MassEditPages'
import * as guifadPages from './pages/GuifadPages'
import * as forms from './pages/FormPages'
import AccordionDoc from '../AccordionDoc'
import AccordionMenuDoc from '../AccordionMenuDoc'
import DialogDoc from '../DialogDoc'
import DropdownMultiSelectDoc from '../DropdownSelectDoc'
import EntityFormDoc from '../EntityFormDoc'
import EntitySelectionDoc from '../EntitySelectionDoc'
import EntityTableDoc from '../EntityTableDoc'
import GuifadDoc from '../GuifadDoc'
import GuifadLocalDoc from '../GuifadLocalDoc'
import InputFieldDoc from '../InputFieldDoc'
import KanbanBoardDoc from '../KanbanBoardDoc'
import MenuDoc from '../MenuDoc'
import ModalDoc from '../ModalDoc'
import MultiButtonDoc from '../MultiButtonDoc'
import MutliPanelLayoutDoc from '../MutliPanelLayoutDoc'
import NotificationDoc from '../NotificationDoc'
import ServiceFactoryDoc from '../ServiceFactoryDoc'
import TabControlDoc from '../TabControlDoc'
import TableDoc from '../TableDoc'
import TreeViewDoc from '../TreeViewDoc'
import IconsDemo from '../IconsDemo'
import LegacyPlayground from '../DemoOverview'

interface DocEntry {
  id: string
  title: string
  section: string
  status?: DocStatus
  render: (go: (id: string) => void) => React.ReactNode
}

const legacy = (el: React.ReactNode) => () => (
  <div className='mx-auto w-full max-w-5xl px-8 py-10'>{el}</div>
)

const entries: DocEntry[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    section: 'Getting started',
    render: (go) => <foundation.IntroductionPage go={go} />,
  },
  {
    id: 'installation',
    title: 'Installation',
    section: 'Getting started',
    render: () => <foundation.InstallationPage />,
  },
  {
    id: 'theming',
    title: 'Theming',
    section: 'Getting started',
    render: () => <foundation.ThemingPage />,
  },
  {
    id: 'tokens',
    title: 'Design tokens',
    section: 'Getting started',
    render: () => <foundation.TokensPage />,
  },
  {
    id: 'migration',
    title: 'Migration',
    section: 'Getting started',
    render: () => <foundation.MigrationPage />,
  },

  {
    id: 'button',
    title: 'Button',
    section: 'Actions',
    status: 'new',
    render: () => <buttons.ButtonPage />,
  },
  {
    id: 'icon-button',
    title: 'IconButton',
    section: 'Actions',
    status: 'new',
    render: () => <buttons.IconButtonPage />,
  },
  {
    id: 'menu-button',
    title: 'MenuButton',
    section: 'Actions',
    status: 'new',
    render: () => <buttons.MenuButtonPage />,
  },
  {
    id: 'split-button',
    title: 'SplitButton',
    section: 'Actions',
    status: 'new',
    render: () => <buttons.SplitButtonPage />,
  },

  {
    id: 'form-field',
    title: 'FormField',
    section: 'Forms',
    status: 'new',
    render: () => <inputs.FormFieldPage />,
  },
  {
    id: 'text-input',
    title: 'TextInput',
    section: 'Forms',
    status: 'new',
    render: () => <inputs.TextInputPage />,
  },
  {
    id: 'text-area',
    title: 'TextArea',
    section: 'Forms',
    status: 'new',
    render: () => <inputs.TextAreaPage />,
  },
  {
    id: 'number-input',
    title: 'NumberInput',
    section: 'Forms',
    status: 'new',
    render: () => <inputs.NumberInputPage />,
  },
  {
    id: 'date-input',
    title: 'DateInput',
    section: 'Forms',
    status: 'new',
    render: () => <inputs.DateInputPage />,
  },
  {
    id: 'select',
    title: 'Select',
    section: 'Forms',
    status: 'new',
    render: () => <choices.SelectPage />,
  },
  {
    id: 'checkbox',
    title: 'Checkbox',
    section: 'Forms',
    status: 'new',
    render: () => <choices.CheckboxPage />,
  },
  {
    id: 'switch',
    title: 'Switch',
    section: 'Forms',
    status: 'new',
    render: () => <choices.SwitchPage />,
  },
  {
    id: 'radio-group',
    title: 'RadioGroup',
    section: 'Forms',
    status: 'new',
    render: () => <choices.RadioGroupPage />,
  },
  {
    id: 'checkbox-group',
    title: 'CheckboxGroup',
    section: 'Forms',
    status: 'new',
    render: () => <choices.CheckboxGroupPage />,
  },

  {
    id: 'tooltip',
    title: 'Tooltip',
    section: 'Overlays',
    status: 'new',
    render: () => <choices.TooltipPage />,
  },
  {
    id: 'popover',
    title: 'Popover',
    section: 'Overlays',
    status: 'new',
    render: () => <choices.PopoverPage />,
  },
  {
    id: 'dialog-new',
    title: 'Dialog',
    section: 'Overlays',
    status: 'new',
    render: () => <feedback.DialogPage />,
  },
  {
    id: 'drawer',
    title: 'Drawer',
    section: 'Overlays',
    status: 'new',
    render: () => <feedback.DrawerPage />,
  },

  {
    id: 'tabs',
    title: 'Tabs',
    section: 'Navigation',
    status: 'new',
    render: () => <nav.TabsPage />,
  },
  {
    id: 'nav-menu',
    title: 'NavMenu',
    section: 'Navigation',
    status: 'new',
    render: () => <nav.NavMenuPage />,
  },
  {
    id: 'accordion-new',
    title: 'Accordion',
    section: 'Navigation',
    status: 'new',
    render: () => <nav.AccordionPage />,
  },
  {
    id: 'breadcrumb',
    title: 'Breadcrumb',
    section: 'Navigation',
    status: 'new',
    render: () => <nav.BreadcrumbPage />,
  },
  {
    id: 'search-input',
    title: 'SearchInput',
    section: 'Navigation',
    status: 'new',
    render: () => <nav.SearchInputPage />,
  },
  {
    id: 'pagination',
    title: 'Pagination',
    section: 'Navigation',
    status: 'new',
    render: () => <nav.PaginationPage />,
  },

  {
    id: 'card',
    title: 'Card',
    section: 'Layout',
    status: 'new',
    render: () => <layout.CardPage />,
  },
  {
    id: 'toolbar',
    title: 'Toolbar',
    section: 'Layout',
    status: 'new',
    render: () => <layout.ToolbarPage />,
  },
  {
    id: 'page-header',
    title: 'PageHeader',
    section: 'Layout',
    status: 'new',
    render: () => <layout.PageHeaderPage />,
  },
  {
    id: 'split-pane',
    title: 'SplitPane',
    section: 'Layout',
    status: 'new',
    render: () => <layout.SplitPanePage />,
  },
  {
    id: 'multi-panel-layout',
    title: 'MultiPanelLayout',
    section: 'Layout',
    status: 'stable',
    render: () => <layout.MultiPanelLayoutPage />,
  },
  {
    id: 'data-table',
    title: 'DataTable',
    section: 'Data',
    status: 'new',
    render: () => <data.DataTablePage />,
  },
  {
    id: 'charts',
    title: 'Overview',
    section: 'Charts and reports',
    status: 'new',
    render: () => <charts.ChartsGuidePage />,
  },
  {
    id: 'stat-tile',
    title: 'StatTile',
    section: 'Charts and reports',
    status: 'new',
    render: () => <charts.StatTilePage />,
  },
  {
    id: 'bar-chart',
    title: 'BarChart',
    section: 'Charts and reports',
    status: 'new',
    render: () => <charts.BarChartPage />,
  },
  {
    id: 'line-chart',
    title: 'LineChart',
    section: 'Charts and reports',
    status: 'new',
    render: () => <charts.LineChartPage />,
  },
  {
    id: 'area-chart',
    title: 'AreaChart',
    section: 'Charts and reports',
    status: 'new',
    render: () => <charts.AreaChartPage />,
  },
  {
    id: 'pie-chart',
    title: 'PieChart',
    section: 'Charts and reports',
    status: 'new',
    render: () => <charts.PieChartPage />,
  },
  {
    id: 'data-source-chart',
    title: 'DataSourceChart',
    section: 'Charts and reports',
    status: 'new',
    render: () => <reports.DataSourceChartPage />,
  },
  {
    id: 'reports',
    title: 'ReportManager',
    section: 'Charts and reports',
    status: 'new',
    render: () => <reports.ReportsPage />,
  },
  {
    id: 'binding-guide',
    title: 'Bind a FUSE-fx repository',
    section: 'Binding data',
    status: 'new',
    render: () => <binding.BindingGuidePage />,
  },
  {
    id: 'data-source-table',
    title: 'DataSourceTable',
    section: 'Binding data',
    status: 'new',
    render: () => <binding.DataSourceTablePage />,
  },
  {
    id: 'lookup-select',
    title: 'LookupSelect',
    section: 'Binding data',
    status: 'new',
    render: () => <binding.LookupSelectPage />,
  },
  {
    id: 'data-source-form',
    title: 'DataSourceForm',
    section: 'Binding data',
    status: 'new',
    render: () => <forms.DataSourceFormPage />,
  },
  {
    id: 'use-data-source-form',
    title: 'useDataSourceForm',
    section: 'Binding data',
    status: 'new',
    render: () => <forms.UseDataSourceFormPage />,
  },
  {
    id: 'mass-edit',
    title: 'Mass edit',
    section: 'Binding data',
    status: 'new',
    render: () => <massEdit.MassEditPage />,
  },
  {
    id: 'use-data-source-table',
    title: 'useDataSourceTable',
    section: 'Binding data',
    status: 'new',
    render: () => <binding.UseDataSourceTablePage />,
  },
  {
    id: 'filter-builder',
    title: 'FilterBuilder',
    section: 'Binding data',
    status: 'new',
    render: () => <binding.FilterBuilderPage />,
  },
  {
    id: 'saved-filters',
    title: 'SavedFilters',
    section: 'Binding data',
    status: 'new',
    render: () => <binding.SavedFiltersPage />,
  },
  {
    id: 'filter-operators',
    title: 'Filters and FUSE operators',
    section: 'Binding data',
    status: 'new',
    render: () => <binding.FilterOperatorsPage />,
  },
  {
    id: 'divider',
    title: 'Divider',
    section: 'Layout',
    status: 'new',
    render: () => <layout.DividerPage />,
  },
  {
    id: 'empty-state',
    title: 'EmptyState',
    section: 'Layout',
    status: 'new',
    render: () => <layout.EmptyStatePage />,
  },
  {
    id: 'skeleton',
    title: 'Skeleton',
    section: 'Layout',
    status: 'new',
    render: () => <layout.SkeletonPage />,
  },
  {
    id: 'toast',
    title: 'Toast',
    section: 'Feedback',
    status: 'new',
    render: () => <feedback.ToastPage />,
  },
  {
    id: 'alert',
    title: 'Alert',
    section: 'Feedback',
    status: 'new',
    render: () => <feedback.AlertPage />,
  },
  {
    id: 'progress-bar',
    title: 'ProgressBar',
    section: 'Feedback',
    status: 'new',
    render: () => <feedback.ProgressBarPage />,
  },

  {
    id: 'guifad-engine',
    title: 'Guifad',
    section: 'Data (guifad)',
    status: 'new',
    render: () => <guifadPages.GuifadPage />,
  },
  {
    id: 'guifad',
    title: 'Guifad (former examples)',
    section: 'Data (guifad)',
    status: 'legacy',
    render: legacy(<GuifadDoc />),
  },
  {
    id: 'guifad-local',
    title: 'Guifad (local data)',
    section: 'Data (guifad)',
    status: 'legacy',
    render: legacy(<GuifadLocalDoc />),
  },
  {
    id: 'entity-table',
    title: 'EntityTable',
    section: 'Data (guifad)',
    status: 'legacy',
    render: legacy(<EntityTableDoc />),
  },
  {
    id: 'entity-form',
    title: 'EntityForm',
    section: 'Data (guifad)',
    status: 'legacy',
    render: legacy(<EntityFormDoc />),
  },
  {
    id: 'entity-selection',
    title: 'EntitySelection',
    section: 'Data (guifad)',
    status: 'legacy',
    render: legacy(<EntitySelectionDoc />),
  },
  {
    id: 'table',
    title: 'Table',
    section: 'Data (guifad)',
    status: 'legacy',
    render: legacy(<TableDoc />),
  },
  {
    id: 'input-field',
    title: 'InputField',
    section: 'Data (guifad)',
    status: 'legacy',
    render: legacy(<InputFieldDoc />),
  },
  {
    id: 'dropdown-multi-select',
    title: 'DropdownMultiSelect',
    section: 'Data (guifad)',
    status: 'legacy',
    render: legacy(<DropdownMultiSelectDoc />),
  },

  {
    id: 'dialog',
    title: 'Dialog (old API)',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<DialogDoc />),
  },
  {
    id: 'modal',
    title: 'Modal (deprecated)',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<ModalDoc />),
  },
  {
    id: 'notification',
    title: 'showNotification (deprecated)',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<NotificationDoc />),
  },
  {
    id: 'menu',
    title: 'Menu (deprecated)',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<MenuDoc />),
  },
  {
    id: 'tab-control',
    title: 'TabControl (deprecated)',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<TabControlDoc />),
  },
  {
    id: 'accordion',
    title: 'Accordion (old API)',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<AccordionDoc />),
  },
  {
    id: 'accordion-menu',
    title: 'AccordionMenu',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<AccordionMenuDoc />),
  },
  {
    id: 'tree-view',
    title: 'TreeView',
    section: 'Navigation',
    status: 'new',
    render: () => <nav.TreeViewPage />,
  },
  {
    id: 'table-of-contents',
    title: 'TableOfContents',
    section: 'Navigation',
    status: 'new',
    render: () => <nav.TableOfContentsPage />,
  },
  {
    id: 'tree-view-legacy',
    title: 'TreeView (old API)',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<TreeViewDoc />),
  },
  {
    id: 'multi-panel-layout-legacy',
    title: 'MultiPanelLayout (old examples)',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<MutliPanelLayoutDoc />),
  },
  {
    id: 'kanban',
    title: 'KanbanBoard',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<KanbanBoardDoc />),
  },
  {
    id: 'multi-button',
    title: 'MultiButton',
    section: 'Legacy components',
    status: 'deprecated',
    render: legacy(<MultiButtonDoc />),
  },
  {
    id: 'icons',
    title: 'Icons',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<IconsDemo />),
  },
  {
    id: 'service-factory',
    title: 'ServiceFactory',
    section: 'Legacy components',
    status: 'legacy',
    render: legacy(<ServiceFactoryDoc />),
  },
]

const sections: string[] = Array.from(new Set(entries.map((e) => e.section)))

function currentId(): string {
  const id: string = window.location.hash.replace(/^#\/?/, '')
  return id || 'introduction'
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
  const [id, setId] = useState<string>(currentId())
  const [filter, setFilter] = useState('')
  const [theme, setThemeState] = useState<DocsTheme>(loadTheme)
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    const onHash = () => {
      setId(currentId())
      setNavOpen(false)
      document.getElementById('docs-main')?.scrollTo(0, 0)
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
  useEffect(() => {
    document.title = (entry ? entry.title + ' - ' : '') + 'U-Shell Components'
  }, [entry])

  const visible: DocEntry[] = useMemo(
    () => entries.filter((e) => e.title.toLowerCase().includes(filter.trim().toLowerCase())),
    [filter],
  )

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
      <header className='flex shrink-0 items-center gap-4 border-b border-border bg-surface px-4 py-2'>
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
        <div className='ml-auto'>
          <ThemeBar theme={theme} setTheme={setThemeState} />
        </div>
      </header>
      <div className='flex min-h-0 flex-1'>
        <nav
          aria-label='Documentation'
          className={cx(
            'w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-nav p-3',
            navOpen ? 'fixed inset-y-0 left-0 top-12 z-50 flex shadow-overlay' : 'hidden lg:flex',
          )}
        >
          <input
            type='search'
            placeholder='Search…'
            aria-label='Search pages'
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className='ushell-input h-control w-full px-control-x text-control outline-none focus:ushell-focus'
          />
          {sections.map((s) => {
            const items: DocEntry[] = visible.filter((e) => e.section == s)
            if (items.length == 0) return null
            return (
              <div key={s} className='flex flex-col gap-0.5'>
                <span className='px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle'>
                  {s}
                </span>
                {items.map((e) => (
                  <a
                    key={e.id}
                    href={'#/' + e.id}
                    aria-current={e.id == id ? 'page' : undefined}
                    className={cx(
                      'flex items-center justify-between rounded-control px-2 py-1 text-sm no-underline focus-visible:ushell-focus',
                      e.id == id
                        ? 'bg-primary-subtle font-medium text-primary-text'
                        : 'text-fg hover:bg-hover',
                    )}
                  >
                    {e.title}
                    {e.status == 'new' && (
                      <span className='h-1.5 w-1.5 rounded-full bg-success' title='new' />
                    )}
                    {e.status == 'deprecated' && <StatusBadge status='deprecated' />}
                  </a>
                ))}
              </div>
            )
          })}
          <div className='flex flex-col gap-0.5 border-t border-border pt-3'>
            <span className='px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle'>
              Tools
            </span>
            <a
              href='#/playground'
              className='rounded-control px-2 py-1 text-sm text-fg no-underline hover:bg-hover'
            >
              Legacy playground
            </a>
          </div>
        </nav>
        <main id='docs-main' className='min-w-0 flex-1 overflow-y-auto'>
          {entry ? (
            entry.render(go)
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
