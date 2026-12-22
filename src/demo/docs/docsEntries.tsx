import React from 'react'
import { DocStatus } from './docsKit'
import { createPageReader } from './docsIndex'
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
import * as boards from './pages/BoardPages'
import * as calendars from './pages/CalendarPages'
import * as icons from './pages/IconPages'
import * as business from './pages/BusinessInputPages'
import * as wizard from './pages/WizardPages'
import * as files from './pages/FilePages'
import * as imports from './pages/ImportPages'
import * as binding from './pages/BindingPages'
import * as massEdit from './pages/MassEditPages'
import * as guifadPages from './pages/GuifadPages'
import * as frame from './pages/FramePages'
import * as markdown from './pages/MarkdownPage'
import * as modulePages from './pages/ModulePages'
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

export interface DocEntry {
  id: string
  title: string
  section: string
  /** only exceptions: legacy, deprecated */
  status?: DocStatus
  /** for the overview and the search; default: the lead of the page */
  summary?: string
  render: (go: (id: string) => void) => React.ReactNode
}

const legacy = (el: React.ReactNode) => () => (
  <div className='mx-auto w-full max-w-5xl px-8 py-10'>{el}</div>
)

export const entries: DocEntry[] = [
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
    id: 'icon',
    title: 'Icon',
    section: 'Basics',
    render: () => <icons.IconPage />,
  },

  {
    id: 'button',
    title: 'Button',
    section: 'Actions',
    render: () => <buttons.ButtonPage />,
  },
  {
    id: 'icon-button',
    title: 'IconButton',
    section: 'Actions',
    render: () => <buttons.IconButtonPage />,
  },
  {
    id: 'menu-button',
    title: 'MenuButton',
    section: 'Actions',
    render: () => <buttons.MenuButtonPage />,
  },
  {
    id: 'split-button',
    title: 'SplitButton',
    section: 'Actions',
    render: () => <buttons.SplitButtonPage />,
  },

  {
    id: 'form-field',
    title: 'FormField',
    section: 'Forms',
    render: () => <inputs.FormFieldPage />,
  },
  {
    id: 'text-input',
    title: 'TextInput',
    section: 'Forms',
    render: () => <inputs.TextInputPage />,
  },
  {
    id: 'text-area',
    title: 'TextArea',
    section: 'Forms',
    render: () => <inputs.TextAreaPage />,
  },
  {
    id: 'number-input',
    title: 'NumberInput',
    section: 'Forms',
    render: () => <inputs.NumberInputPage />,
  },
  {
    id: 'date-input',
    title: 'DateInput',
    section: 'Forms',
    render: () => <inputs.DateInputPage />,
  },
  {
    id: 'select',
    title: 'Select',
    section: 'Forms',
    render: () => <choices.SelectPage />,
  },
  {
    id: 'checkbox',
    title: 'Checkbox',
    section: 'Forms',
    render: () => <choices.CheckboxPage />,
  },
  {
    id: 'switch',
    title: 'Switch',
    section: 'Forms',
    render: () => <choices.SwitchPage />,
  },
  {
    id: 'radio-group',
    title: 'RadioGroup',
    section: 'Forms',
    render: () => <choices.RadioGroupPage />,
  },
  {
    id: 'checkbox-group',
    title: 'CheckboxGroup',
    section: 'Forms',
    render: () => <choices.CheckboxGroupPage />,
  },

  {
    id: 'currency-input',
    title: 'CurrencyInput',
    section: 'Business inputs',
    render: () => <business.CurrencyInputPage />,
  },
  {
    id: 'percent-input',
    title: 'PercentInput',
    section: 'Business inputs',
    render: () => <business.PercentInputPage />,
  },
  {
    id: 'iban-input',
    title: 'IbanInput',
    section: 'Business inputs',
    render: () => <business.IbanInputPage />,
  },
  {
    id: 'tax-id-input',
    title: 'TaxIdInput',
    section: 'Business inputs',
    render: () => <business.TaxIdInputPage />,
  },
  {
    id: 'period-input',
    title: 'PeriodInput',
    section: 'Business inputs',
    render: () => <business.PeriodInputPage />,
  },
  {
    id: 'month-input',
    title: 'MonthInput',
    section: 'Business inputs',
    render: () => <business.MonthInputPage />,
  },
  {
    id: 'time-input',
    title: 'TimeInput',
    section: 'Business inputs',
    render: () => <business.TimeInputPage />,
  },
  {
    id: 'duration-input',
    title: 'DurationInput',
    section: 'Business inputs',
    render: () => <business.DurationInputPage />,
  },

  {
    id: 'tooltip',
    title: 'Tooltip',
    section: 'Overlays',
    render: () => <choices.TooltipPage />,
  },
  {
    id: 'popover',
    title: 'Popover',
    section: 'Overlays',
    render: () => <choices.PopoverPage />,
  },
  {
    id: 'dialog-new',
    title: 'Dialog',
    section: 'Overlays',
    render: () => <feedback.DialogPage />,
  },
  {
    id: 'drawer',
    title: 'Drawer',
    section: 'Overlays',
    render: () => <feedback.DrawerPage />,
  },

  {
    id: 'file-input',
    title: 'FileInput',
    section: 'Files',
    render: () => <files.FileInputPage />,
  },
  {
    id: 'file-upload',
    title: 'FileUpload',
    section: 'Files',
    render: () => <files.FileUploadPage />,
  },
  {
    id: 'document-list',
    title: 'DocumentList',
    section: 'Files',
    render: () => <files.DocumentListPage />,
  },
  {
    id: 'file-preview',
    title: 'FilePreview',
    section: 'Files',
    render: () => <files.FilePreviewPage />,
  },

  {
    id: 'wizard',
    title: 'Wizard',
    section: 'Navigation',
    render: () => <wizard.WizardPage />,
  },
  {
    id: 'import-wizard',
    title: 'ImportWizard',
    section: 'Navigation',
    render: () => <imports.ImportWizardPage />,
  },
  {
    id: 'stepper',
    title: 'Stepper',
    section: 'Navigation',
    render: () => <wizard.StepperPage />,
  },
  {
    id: 'tabs',
    title: 'Tabs',
    section: 'Navigation',
    render: () => <nav.TabsPage />,
  },
  {
    id: 'nav-menu',
    title: 'NavMenu',
    section: 'Navigation',
    render: () => <nav.NavMenuPage />,
  },
  {
    id: 'accordion-new',
    title: 'Accordion',
    section: 'Navigation',
    render: () => <nav.AccordionPage />,
  },
  {
    id: 'breadcrumb',
    title: 'Breadcrumb',
    section: 'Navigation',
    render: () => <nav.BreadcrumbPage />,
  },
  {
    id: 'search-input',
    title: 'SearchInput',
    section: 'Navigation',
    render: () => <nav.SearchInputPage />,
  },
  {
    id: 'pagination',
    title: 'Pagination',
    section: 'Navigation',
    render: () => <nav.PaginationPage />,
  },

  {
    id: 'page-templates',
    title: 'Page templates',
    section: 'Page templates',
    render: () => <frame.PageTemplatesPage />,
  },
  {
    id: 'page-template-gallery',
    title: 'Gallery',
    section: 'Page templates',
    render: () => <frame.PageTemplateGalleryPage />,
  },
  {
    id: 'card',
    title: 'Card',
    section: 'Layout',
    render: () => <layout.CardPage />,
  },
  {
    id: 'markdown',
    title: 'Markdown',
    section: 'Layout',
    render: () => <markdown.MarkdownPage />,
  },
  {
    id: 'toolbar',
    title: 'Toolbar',
    section: 'Layout',
    render: () => <layout.ToolbarPage />,
  },
  {
    id: 'page-header',
    title: 'PageHeader',
    section: 'Layout',
    render: () => <layout.PageHeaderPage />,
  },
  {
    id: 'split-pane',
    title: 'SplitPane',
    section: 'Layout',
    render: () => <layout.SplitPanePage />,
  },
  {
    id: 'multi-panel-layout',
    title: 'MultiPanelLayout',
    section: 'Layout',
    render: () => <layout.MultiPanelLayoutPage />,
  },
  {
    id: 'data-table',
    title: 'DataTable',
    section: 'Tables',
    render: () => <data.DataTablePage />,
  },
  {
    id: 'charts',
    title: 'Using charts',
    section: 'Charts',
    render: () => <charts.ChartsGuidePage />,
  },
  {
    id: 'stat-tile',
    title: 'StatTile',
    section: 'Charts',
    render: () => <charts.StatTilePage />,
  },
  {
    id: 'bar-chart',
    title: 'BarChart',
    section: 'Charts',
    render: () => <charts.BarChartPage />,
  },
  {
    id: 'line-chart',
    title: 'LineChart',
    section: 'Charts',
    render: () => <charts.LineChartPage />,
  },
  {
    id: 'area-chart',
    title: 'AreaChart',
    section: 'Charts',
    render: () => <charts.AreaChartPage />,
  },
  {
    id: 'pie-chart',
    title: 'PieChart',
    section: 'Charts',
    render: () => <charts.PieChartPage />,
  },
  {
    id: 'data-source-chart',
    title: 'DataSourceChart',
    section: 'Charts',
    render: () => <reports.DataSourceChartPage />,
  },
  {
    id: 'reports',
    title: 'ReportManager',
    section: 'Reports',
    render: () => <reports.ReportsPage />,
  },
  {
    id: 'kanban-board',
    title: 'KanbanBoard',
    section: 'Boards',
    render: () => <boards.KanbanBoardPage />,
  },
  {
    id: 'data-source-kanban',
    title: 'DataSourceKanban',
    section: 'Boards',
    render: () => <boards.DataSourceKanbanPage />,
  },
  {
    id: 'dashboard',
    title: 'Dashboard',
    section: 'Boards',
    render: () => <boards.DashboardPage />,
  },
  {
    id: 'calendar',
    title: 'Calendar',
    section: 'Calendars',
    render: () => <calendars.CalendarPage />,
  },
  {
    id: 'data-source-calendar',
    title: 'DataSourceCalendar',
    section: 'Calendars',
    render: () => <calendars.DataSourceCalendarPage />,
  },
  {
    id: 'timeline',
    title: 'Timeline',
    section: 'Calendars',
    render: () => <calendars.TimelinePage />,
  },
  {
    id: 'data-source-timeline',
    title: 'DataSourceTimeline',
    section: 'Calendars',
    render: () => <calendars.DataSourceTimelinePage />,
  },
  {
    id: 'binding-guide',
    title: 'Bind a FUSE-fx repository',
    section: 'Binding data',
    render: () => <binding.BindingGuidePage />,
  },
  {
    id: 'data-source-table',
    title: 'DataSourceTable',
    section: 'Binding data',
    render: () => <binding.DataSourceTablePage />,
  },
  {
    id: 'lookup-select',
    title: 'LookupSelect',
    section: 'Binding data',
    render: () => <binding.LookupSelectPage />,
  },
  {
    id: 'data-source-form',
    title: 'DataSourceForm',
    section: 'Binding data',
    render: () => <forms.DataSourceFormPage />,
  },
  {
    id: 'use-data-source-form',
    title: 'useDataSourceForm',
    section: 'Binding data',
    render: () => <forms.UseDataSourceFormPage />,
  },
  {
    id: 'data-source-wizard',
    title: 'DataSourceWizard',
    section: 'Binding data',
    render: () => <wizard.DataSourceWizardPage />,
  },
  {
    id: 'data-source-import',
    title: 'DataSourceImport',
    section: 'Import',
    render: () => <imports.DataSourceImportPage />,
  },
  {
    id: 'read-table',
    title: 'readTable',
    section: 'Import',
    render: () => <imports.ReadTablePage />,
  },
  {
    id: 'data-source-documents',
    title: 'DataSourceDocuments',
    section: 'Documents',
    render: () => <files.DataSourceDocumentsPage />,
  },
  {
    id: 'afs-documents',
    title: 'AfsDocuments',
    section: 'Documents',
    render: () => <files.AfsDocumentsPage />,
  },
  {
    id: 'afs-explorer',
    title: 'AfsExplorer',
    section: 'Documents',
    render: () => <files.AfsExplorerPage />,
  },
  {
    id: 'file-stores',
    title: 'File stores',
    section: 'Documents',
    render: () => <files.FileStoresPage />,
  },
  {
    id: 'value-formats',
    title: 'Value formats',
    section: 'Binding data',
    render: () => <business.ValueFormatsPage />,
  },
  {
    id: 'mass-edit',
    title: 'Mass edit',
    section: 'Binding data',
    render: () => <massEdit.MassEditPage />,
  },
  {
    id: 'use-data-source-table',
    title: 'useDataSourceTable',
    section: 'Binding data',
    render: () => <binding.UseDataSourceTablePage />,
  },
  {
    id: 'filter-builder',
    title: 'FilterBuilder',
    section: 'Filters',
    render: () => <binding.FilterBuilderPage />,
  },
  {
    id: 'saved-filters',
    title: 'SavedFilters',
    section: 'Filters',
    render: () => <binding.SavedFiltersPage />,
  },
  {
    id: 'filter-operators',
    title: 'Filters and FUSE operators',
    section: 'Filters',
    render: () => <binding.FilterOperatorsPage />,
  },
  {
    id: 'divider',
    title: 'Divider',
    section: 'Layout',
    render: () => <layout.DividerPage />,
  },
  {
    id: 'empty-state',
    title: 'EmptyState',
    section: 'Layout',
    render: () => <layout.EmptyStatePage />,
  },
  {
    id: 'skeleton',
    title: 'Skeleton',
    section: 'Layout',
    render: () => <layout.SkeletonPage />,
  },
  {
    id: 'toast',
    title: 'Toast',
    section: 'Feedback',
    render: () => <feedback.ToastPage />,
  },
  {
    id: 'alert',
    title: 'Alert',
    section: 'Feedback',
    render: () => <feedback.AlertPage />,
  },
  {
    id: 'progress-bar',
    title: 'ProgressBar',
    section: 'Feedback',
    render: () => <feedback.ProgressBarPage />,
  },

  {
    id: 'standard-modules',
    title: 'Using standard modules',
    section: 'Standard modules',
    render: () => <modulePages.ModulesOverviewPage />,
  },
  {
    id: 'module-table',
    title: 'Table',
    section: 'Standard modules',
    render: () => <modulePages.TableModulePage />,
  },
  {
    id: 'module-form',
    title: 'Form',
    section: 'Standard modules',
    render: () => <modulePages.FormModulePage />,
  },
  {
    id: 'module-list-detail',
    title: 'List with detail',
    section: 'Standard modules',
    render: () => <modulePages.ListDetailModulePage />,
  },
  {
    id: 'module-guifad',
    title: 'Guifad',
    section: 'Standard modules',
    render: () => <modulePages.GuifadModulePage />,
  },
  {
    id: 'module-kanban',
    title: 'Board',
    section: 'Standard modules',
    render: () => <modulePages.KanbanModulePage />,
  },
  {
    id: 'module-calendar',
    title: 'Calendar',
    section: 'Standard modules',
    render: () => <modulePages.CalendarModulePage />,
  },
  {
    id: 'module-timeline',
    title: 'Timeline',
    section: 'Standard modules',
    render: () => <modulePages.TimelineModulePage />,
  },
  {
    id: 'module-chart',
    title: 'Chart',
    section: 'Standard modules',
    render: () => <modulePages.ChartModulePage />,
  },
  {
    id: 'module-figure',
    title: 'Key figure',
    section: 'Standard modules',
    render: () => <modulePages.FigureModulePage />,
  },
  {
    id: 'module-dashboard',
    title: 'Dashboard',
    section: 'Standard modules',
    render: () => <modulePages.DashboardModulePage />,
  },
  {
    id: 'module-reports',
    title: 'Reports',
    section: 'Standard modules',
    render: () => <modulePages.ReportsModulePage />,
  },
  {
    id: 'module-wizard',
    title: 'Assistant',
    section: 'Standard modules',
    render: () => <modulePages.WizardModulePage />,
  },
  {
    id: 'module-import',
    title: 'Import',
    section: 'Standard modules',
    render: () => <modulePages.ImportModulePage />,
  },
  {
    id: 'module-documents',
    title: 'Documents',
    section: 'Standard modules',
    render: () => <modulePages.DocumentsModulePage />,
  },
  {
    id: 'module-files',
    title: 'File explorer',
    section: 'Standard modules',
    render: () => <modulePages.FilesModulePage />,
  },
  {
    id: 'module-start-page',
    title: 'Start page',
    section: 'Standard modules',
    render: () => <modulePages.StartPageModulePage />,
  },
  {
    id: 'module-portfolio-chooser',
    title: 'Portfolio chooser',
    section: 'Standard modules',
    render: () => <modulePages.PortfolioChooserModulePage />,
  },
  {
    id: 'module-text',
    title: 'Text',
    section: 'Standard modules',
    render: () => <modulePages.TextModulePage />,
  },
  {
    id: 'module-web-page',
    title: 'Web page',
    section: 'Standard modules',
    render: () => <modulePages.WebPageModulePage />,
  },
  {
    id: 'guifad-engine',
    title: 'Guifad',
    section: 'Guifad',
    render: () => <guifadPages.GuifadPage />,
  },
  {
    id: 'guifad',
    title: 'Guifad (former examples)',
    section: 'Old examples',
    status: 'legacy',
    summary: 'Former examples of the generic user interface.',
    render: legacy(<GuifadDoc />),
  },
  {
    id: 'guifad-local',
    title: 'Guifad (local data)',
    section: 'Old examples',
    status: 'legacy',
    summary: 'Guifad with records in the browser.',
    render: legacy(<GuifadLocalDoc />),
  },
  {
    id: 'entity-table',
    title: 'EntityTable',
    section: 'Guifad',
    summary:
      'Record list of guifad: server paging, sorting, filters, row selection and row actions.',
    render: legacy(<EntityTableDoc />),
  },
  {
    id: 'entity-form',
    title: 'EntityForm',
    section: 'Guifad',
    summary: 'Record form of guifad: fields from the schema and the entity layout.',
    render: legacy(<EntityFormDoc />),
  },
  {
    id: 'entity-selection',
    title: 'EntitySelection',
    section: 'Guifad',
    summary: 'Selects a record of an entity from a table.',
    render: legacy(<EntitySelectionDoc />),
  },
  {
    id: 'table',
    title: 'Table',
    section: 'Old components',
    status: 'legacy',
    summary: 'Former table with paging, sorting and filters. Use DataTable.',
    render: legacy(<TableDoc />),
  },
  {
    id: 'input-field',
    title: 'InputField',
    section: 'Old components',
    status: 'legacy',
    summary: 'Input of guifad for one field of a schema. Use DataSourceForm or the form controls.',
    render: legacy(<InputFieldDoc />),
  },
  {
    id: 'dropdown-multi-select',
    title: 'DropdownMultiSelect',
    section: 'Old components',
    status: 'legacy',
    summary: 'Several values from a list. Use Select with multiple.',
    render: legacy(<DropdownMultiSelectDoc />),
  },

  {
    id: 'dialog',
    title: 'Dialog (old API)',
    section: 'Old components',
    status: 'legacy',
    summary: 'Dialog with an array of buttons. Use Dialog with footer.',
    render: legacy(<DialogDoc />),
  },
  {
    id: 'modal',
    title: 'Modal (deprecated)',
    section: 'Old components',
    status: 'legacy',
    summary: 'Use Dialog.',
    render: legacy(<ModalDoc />),
  },
  {
    id: 'notification',
    title: 'showNotification (deprecated)',
    section: 'Old components',
    status: 'legacy',
    summary: 'Use showToast.',
    render: legacy(<NotificationDoc />),
  },
  {
    id: 'menu',
    title: 'Menu (deprecated)',
    section: 'Old components',
    status: 'legacy',
    summary: 'Use NavMenu.',
    render: legacy(<MenuDoc />),
  },
  {
    id: 'tab-control',
    title: 'TabControl (deprecated)',
    section: 'Old components',
    status: 'legacy',
    summary: 'Use Tabs.',
    render: legacy(<TabControlDoc />),
  },
  {
    id: 'accordion',
    title: 'Accordion (old API)',
    section: 'Old components',
    status: 'legacy',
    summary: 'The former props of Accordion.',
    render: legacy(<AccordionDoc />),
  },
  {
    id: 'accordion-menu',
    title: 'AccordionMenu',
    section: 'Old components',
    status: 'legacy',
    summary: 'Vertical menu with folders. Use NavMenu.',
    render: legacy(<AccordionMenuDoc />),
  },
  {
    id: 'tree-view',
    title: 'TreeView',
    section: 'Navigation',
    render: () => <nav.TreeViewPage />,
  },
  {
    id: 'table-of-contents',
    title: 'TableOfContents',
    section: 'Navigation',
    render: () => <nav.TableOfContentsPage />,
  },
  {
    id: 'tree-view-legacy',
    title: 'TreeView (old API)',
    section: 'Old components',
    status: 'legacy',
    summary: 'The former props of TreeView.',
    render: legacy(<TreeViewDoc />),
  },
  {
    id: 'multi-panel-layout-legacy',
    title: 'MultiPanelLayout (old examples)',
    section: 'Old examples',
    status: 'legacy',
    summary: 'Former examples of the layout with side panels.',
    render: legacy(<MutliPanelLayoutDoc />),
  },
  {
    id: 'kanban',
    title: 'KanbanBoard (former props)',
    section: 'Old examples',
    status: 'legacy',
    summary: 'The board with its former props. Use the page KanbanBoard.',
    render: legacy(<KanbanBoardDoc />),
  },
  {
    id: 'multi-button',
    title: 'MultiButton',
    section: 'Old components',
    status: 'deprecated',
    summary: 'Button with a list of actions. Use SplitButton.',
    render: legacy(<MultiButtonDoc />),
  },
  {
    id: 'icons',
    title: 'Icons',
    section: 'Old examples',
    status: 'legacy',
    summary: 'The icons of the library.',
    render: legacy(<IconsDemo />),
  },
  {
    id: 'service-factory',
    title: 'ServiceFactory',
    section: 'Old examples',
    status: 'legacy',
    summary: 'Creates typed clients for backend services.',
    render: legacy(<ServiceFactoryDoc />),
  },
]

// @ts-ignore webpack
const source = require.context('!!raw-loader!./pages', false, /\.tsx$/)
/** lead, examples and props of a page */
export const readPageOf = createPageReader([
  [foundation, source('./FoundationPages.tsx').default],
  [buttons, source('./ButtonPages.tsx').default],
  [inputs, source('./InputPages.tsx').default],
  [choices, source('./ChoicePages.tsx').default],
  [feedback, source('./FeedbackPages.tsx').default],
  [nav, source('./NavigationPages.tsx').default],
  [layout, source('./LayoutPages.tsx').default],
  [data, source('./DataPages.tsx').default],
  [charts, source('./ChartPages.tsx').default],
  [reports, source('./ReportPages.tsx').default],
  [boards, source('./BoardPages.tsx').default],
  [calendars, source('./CalendarPages.tsx').default],
  [icons, source('./IconPages.tsx').default],
  [business, source('./BusinessInputPages.tsx').default],
  [wizard, source('./WizardPages.tsx').default],
  [files, source('./FilePages.tsx').default],
  [imports, source('./ImportPages.tsx').default],
  [binding, source('./BindingPages.tsx').default],
  [massEdit, source('./MassEditPages.tsx').default],
  [guifadPages, source('./GuifadPages.tsx').default],
  [modulePages, source('./ModulePages.tsx').default],
  [forms, source('./FormPages.tsx').default],
])
