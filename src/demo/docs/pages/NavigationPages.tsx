import React from 'react'
import {
  Callout,
  DocPage,
  Example,
  Guidelines,
  InlineCode,
  KeyboardTable,
  PropsTable,
  Prose,
  region,
  Section,
} from '../docsKit'
import * as ex from '../examples/NavigationExamples'

const raw: string = require('!!raw-loader!../examples/NavigationExamples.tsx').default

/** one example: the component of the examples file with the same name, its source as code */
const E: React.FC<{
  name: keyof typeof ex
  title: string
  description?: React.ReactNode
  layout?: 'row' | 'column' | 'free'
}> = ({ name, title, description, layout }) => {
  const Component = ex[name] as React.FC
  return (
    <Example title={title} description={description} layout={layout} code={region(raw, name)}>
      <Component />
    </Example>
  )
}

// ================================================================== Tabs

export const TabsPage = () => (
  <DocPage
    title='Tabs'
    status='new'
    lead='Switch between views of the same object or the same list. Not for steps of a process (use a wizard) and not for navigation between pages (use NavMenu).'
    imports={['Tabs']}
  >
    <Section title='Examples'>
      <E
        name='TabsLine'
        title='Line (default)'
        description='Underlined active tab - for the views of a record.'
      />
      <E
        name='TabsPill'
        title='Pill'
        description="variant='pill' - for small view switches such as a period."
      />
      <E
        name='TabsSizes'
        title='Sizes'
        description="size='small' | 'medium', for both variants."
        layout='column'
      />
      <E
        name='TabsIconsBadges'
        title='Icons and badges'
        description='icon and badge per tab (counters, hints).'
      />
      <E
        name='TabsDisabled'
        title='Disabled tab'
        description='Visible but not selectable; skipped by the arrow keys.'
      />
      <E
        name='TabsClosable'
        title='Closable tabs'
        description='closable + onClose - for documents opened side by side. Delete closes the focused tab.'
      />
      <E name='TabsActions' title='Actions' description='actions - content right of the tabs.' />
      <E
        name='TabsControlled'
        title='Controlled'
        description='value + onChange - the active tab lives in your state.'
      />
      <E
        name='TabsFill'
        title='Fill the parent'
        description='fill - the panel takes the remaining height and scrolls.'
      />
      <E
        name='TabsKeepMounted'
        title='Keep inactive panels mounted'
        description='keepMounted - type into the field, switch tabs and back: only the right one keeps its text.'
      />
      <E
        name='TabsOverflow'
        title='Many tabs'
        description='The tab list scrolls horizontally when it is too narrow.'
      />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={['Short nouns as labels.', 'Keep the order stable; the first tab is the overview.']}
        donts={['More than ~7 tabs - group the content.', 'Tabs inside tabs.']}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'items',
            type: 'TabsItem[]',
            description:
              '{ id, label, icon?, badge?, disabled?, closable?, content? } - content as node or () => node (rendered only when active).',
          },
          {
            name: 'value / defaultValue',
            type: 'string',
            description: 'Active tab id (default: first enabled tab).',
          },
          { name: 'onChange', type: '(id, item) => void', description: '' },
          { name: 'onClose', type: '(id, item) => void', description: 'Needed for closable tabs.' },
          { name: 'variant', type: "'line' | 'pill'", default: "'line'", description: '' },
          { name: 'size', type: "'small' | 'medium'", default: "'medium'", description: '' },
          {
            name: 'fill',
            type: 'boolean',
            default: 'false',
            description: 'Fills the parent height.',
          },
          {
            name: 'keepMounted',
            type: 'boolean',
            default: 'false',
            description: 'Inactive panels stay mounted (hidden) and keep their state.',
          },
          { name: 'actions', type: 'ReactNode', description: 'Content right of the tabs.' },
          {
            name: 'aria-label',
            type: 'string',
            description: 'Name of the tab list for screen readers.',
          },
          {
            name: 'className / listClassName / panelClassName',
            type: 'string',
            description: 'Extra classes for the root, the tab list and the panel.',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['← / →', 'Previous / next tab (activates it).'],
          ['Home / End', 'First / last tab.'],
          ['Delete', 'Closes a closable tab.'],
        ]}
      />
      <Callout title='Replaces TabControl'>
        <InlineCode>TabControl</InlineCode> and <InlineCode>TabControl1</InlineCode> are shells over
        Tabs (styleType 0 = line, otherwise pill).
      </Callout>
    </Section>
  </DocPage>
)

// ================================================================== NavMenu

export const NavMenuPage = () => (
  <DocPage
    title='NavMenu'
    status='new'
    lead='Navigation between pages: vertical with group headings and expandable folders, or horizontal with dropdowns. The shell menu is built on it.'
    imports={['NavMenu']}
  >
    <Section title='Examples'>
      <E
        name='NavMenuVertical'
        title='Vertical with groups and folders'
        description="Groups (type 'group') are headings, items with children are folders; icons, badges and disabled items."
      />
      <E
        name='NavMenuFlat'
        title='Flat list'
        description='Without groups and folders - e.g. a settings navigation.'
      />
      <E
        name='NavMenuExpanded'
        title='Controlled folders'
        description='expanded + onExpandedChange - open folders in your state (e.g. stored per user).'
      />
      <E
        name='NavMenuLinks'
        title='Links and commands'
        description='href renders a link; onClick with selectable: false runs a command without becoming the current item.'
      />
      <E
        name='NavMenuHorizontal'
        title='Horizontal'
        description="orientation='horizontal' - items with children open a dropdown."
      />
      <E
        name='NavMenuOverflow'
        title='Horizontal with little space'
        description='overflow - what does not fit moves into the menu "More" (overflowLabel).'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'items',
            type: 'NavMenuItem[]',
            description:
              "{ id, label, icon?, badge?, disabled?, type?: 'item' | 'group', children?, onClick?, href?, selectable? }",
          },
          {
            name: 'value / defaultValue',
            type: 'string',
            description: 'Current item (aria-current).',
          },
          {
            name: 'onSelect',
            type: '(id, item) => void',
            description: 'Called for selectable items.',
          },
          {
            name: 'orientation',
            type: "'vertical' | 'horizontal'",
            default: "'vertical'",
            description: '',
          },
          {
            name: 'overflow / overflowLabel',
            type: 'boolean / string',
            default: "false / 'More'",
            description: 'Horizontal: entries without space move into a last menu.',
          },
          {
            name: 'expanded / defaultExpanded / onExpandedChange',
            type: 'string[]',
            description: 'Open folders.',
          },
          { name: 'aria-label', type: 'string', description: 'Name of the navigation landmark.' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['↑ / ↓', 'Previous / next entry (vertical).'],
          ['→ / ←', 'Open / close a folder; ← on a child goes to its folder.'],
          ['← / → (horizontal)', 'Previous / next entry; ↓ opens a dropdown.'],
          ['Home / End', 'First / last entry.'],
          ['Enter / Space', 'Activates the entry.'],
        ]}
      />
      <Callout title='Replaces Menu, Menu1, VerticalMenu, HorizontalMenu'>
        The legacy menus with <InlineCode>MenuItem</InlineCode> / <InlineCode>MenuState</InlineCode>{' '}
        are shells over NavMenu. SubMenus are shown as expandable folders instead of flyouts.
      </Callout>
    </Section>
  </DocPage>
)

// ================================================================== Accordion

export const AccordionPage = () => (
  <DocPage
    title='Accordion'
    status='new'
    lead='Sections that can be expanded: long forms, settings groups, details. Keeps the page short while everything stays reachable.'
    imports={['Accordion']}
  >
    <Section title='Examples'>
      <E
        name='AccordionSingle'
        title='Single (default)'
        description='Opening a section closes the other one.'
      />
      <E
        name='AccordionMultiple'
        title='Multiple'
        description='multiple + defaultValue - several sections open.'
      />
      <E
        name='AccordionPlain'
        title='Plain'
        description="variant='plain' - without the outer border, e.g. in a side panel."
      />
      <E
        name='AccordionDisabled'
        title='Disabled section'
        description='Visible but cannot be opened.'
      />
      <E
        name='AccordionControlled'
        title='Controlled'
        description='value + onChange - open sections in your state.'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'items',
            type: 'AccordionItem[]',
            description: '{ id, title, content, disabled? }',
          },
          { name: 'value / defaultValue', type: 'string[]', description: 'Open section ids.' },
          { name: 'onChange', type: '(openIds) => void', description: '' },
          { name: 'multiple', type: 'boolean', default: 'false', description: '' },
          { name: 'variant', type: "'bordered' | 'plain'", default: "'bordered'", description: '' },
          { name: 'className', type: 'string', description: '' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Enter / Space', 'Opens / closes the section.'],
          ['↑ / ↓', 'Previous / next heading.'],
          ['Home / End', 'First / last heading.'],
        ]}
      />
      <Callout title='Legacy props'>
        <InlineCode>label</InlineCode>, <InlineCode>initialOpenIndex</InlineCode>,{' '}
        <InlineCode>multipleOpenAllowed</InlineCode>, <InlineCode>onItemToggled</InlineCode> and the{' '}
        <InlineCode>classNameBg*</InlineCode> props still work. Closing the only open section no
        longer opens the next one.
      </Callout>
    </Section>
  </DocPage>
)

// ================================================================== Breadcrumb

export const BreadcrumbPage = () => (
  <DocPage
    title='Breadcrumb'
    status='new'
    lead='Where the user is: the path to the current page. All entries but the last navigate back; long paths collapse into a menu.'
    imports={['Breadcrumb']}
  >
    <Section title='Examples'>
      <E
        name='BreadcrumbBasic'
        title='Basic'
        description='onClick per entry; the last entry is the current page.'
      />
      <E name='BreadcrumbIcons' title='With icons' />
      <E
        name='BreadcrumbCollapsed'
        title='Long paths'
        description='maxItems - the middle collapses into a "…" menu (first and last entries stay visible).'
        layout='column'
      />
      <E name='BreadcrumbLinks' title='Links' description='href instead of onClick.' />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'items',
            type: 'BreadcrumbItem[]',
            description:
              '{ id?, label, icon?, onClick?, href? } - the last item is the current page.',
          },
          { name: 'maxItems', type: 'number', default: '4', description: 'Collapses the middle.' },
          { name: 'aria-label', type: 'string', default: "'Breadcrumb'", description: '' },
          { name: 'className', type: 'string', description: '' },
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== SearchInput

export const SearchInputPage = () => (
  <DocPage
    title='SearchInput'
    status='new'
    lead='Search field for lists and tables: searches after a short pause while typing, immediately on Enter; Escape clears.'
    imports={['SearchInput']}
  >
    <Section title='Examples'>
      <E
        name='SearchDebounced'
        title='Search while typing'
        description='onSearch after 300 ms without typing.'
      />
      <E
        name='SearchEnter'
        title='Search on Enter or blur'
        description='debounceMs={0} searches only on Enter; searchOnBlur also when leaving the field.'
      />
      <E name='SearchSizes' title='Sizes' description="size='small' | 'medium' | 'large'." />
      <E
        name='SearchStates'
        title='States and label'
        description='Disabled, with a value, inside a FormField.'
      />
      <E name='SearchControlled' title='Controlled' description='value + onChange.' />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'onSearch',
            type: '(text) => void',
            description: 'Debounced, on Enter, on clear.',
          },
          { name: 'debounceMs', type: 'number', default: '300', description: '0 = only on Enter.' },
          {
            name: 'searchOnBlur',
            type: 'boolean',
            default: 'false',
            description: 'Also searches when leaving the field.',
          },
          {
            name: 'value / defaultValue / onChange',
            type: 'string',
            description: 'Text of the field.',
          },
          {
            name: 'size',
            type: "'small' | 'medium' | 'large'",
            default: "'medium'",
            description: '',
          },
          {
            name: '...',
            type: 'TextInputProps',
            description: 'placeholder, disabled, aria-label, ...',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['Enter', 'Searches immediately.'],
          ['Escape', 'Clears the field (and searches for "").'],
        ]}
      />
      <Callout title='Replaces SearchBar'>
        <InlineCode>SearchBar</InlineCode> is a shell (searches on Enter and when leaving the field,
        as before).
      </Callout>
    </Section>
  </DocPage>
)

// ================================================================== Pagination

export const PaginationPage = () => (
  <DocPage
    title='Pagination'
    status='new'
    lead='Pages of a list or table: previous/next, page numbers with gaps, page size and the shown range.'
    imports={['Pagination']}
  >
    <Section title='Examples'>
      <E
        name='PaginationTotal'
        title='With total'
        description='total + pageSize - shows the range "101–150 of 1,250".'
      />
      <E
        name='PaginationPageSize'
        title='Page size'
        description='pageSizeOptions + onPageSizeChange.'
      />
      <E
        name='PaginationPageCount'
        title='Only a page count'
        description='pageCount without total; many pages get gaps, few pages are listed, one page disables the buttons.'
        layout='column'
      />
      <E
        name='PaginationCompact'
        title='Compact'
        description='compact - "Page x of y", for narrow places.'
      />
      <E
        name='PaginationOptions'
        title='Number format and range'
        description="locale='de-DE' formats the numbers; showRange={false} hides the range."
        layout='column'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          { name: 'page / onPageChange', type: 'number', description: '1-based.' },
          { name: 'total + pageSize', type: 'number', description: 'Or pageCount.' },
          { name: 'pageCount', type: 'number', description: '' },
          {
            name: 'pageSizeOptions / onPageSizeChange',
            type: 'number[]',
            description: 'Shows "Rows per page".',
          },
          {
            name: 'showRange',
            type: 'boolean',
            default: 'true with total',
            description: '"51–100 of 1,250"',
          },
          { name: 'compact', type: 'boolean', default: 'false', description: '"Page x of y".' },
          { name: 'locale', type: 'string', description: 'Number format.' },
          { name: 'className', type: 'string', description: '' },
        ]}
      />
    </Section>
  </DocPage>
)

// ================================================================== TreeView

export const TreeViewPage = () => (
  <DocPage
    title='TreeView'
    status='new'
    lead='Hierarchies: org units, folders, a chart of accounts, permissions. Single selection or checkboxes, lazy loading, filter and row actions.'
    imports={['TreeView', 'TreeItem']}
  >
    <Section title='Examples'>
      <E
        name='TreeBasic'
        title='Single selection'
        description='value + onSelect; defaultExpanded opens items. A click on a parent selects and opens it.'
      />
      <E name='TreeExpandedAll' title='Everything open' description="defaultExpanded='all'." />
      <E name='TreeIcons' title='Icons, badges, disabled items' />
      <E
        name='TreeMultiple'
        title='Checkboxes'
        description="selectionMode='multiple' - a parent checks its children and shows a partly checked state."
      />
      <E
        name='TreeLazy'
        title='Lazy loading'
        description='hasChildren + loadChildren - children are loaded when an item is opened (a spinner shows meanwhile).'
      />
      <E
        name='TreeFilter'
        title='Filter'
        description='filter - shows matches with their parents and highlights the text.'
      />
      <E
        name='TreeActions'
        title='Row actions and context menu'
        description='renderActions shows buttons on hover and focus; onItemContextMenu for right-click.'
      />
      <E name='TreeOptions' title='Size, expand trigger, indentation, no selection' layout='free' />
      <E
        name='TreeCustomLabel'
        title='Custom label'
        description='renderLabel - e.g. account number and balance.'
      />
      <E name='TreeEmpty' title='Empty' description='emptyText.' />
    </Section>
    <Section title='Guidelines'>
      <Guidelines
        dos={[
          'Use it for real hierarchies; flat lists belong in a list or table.',
          'Load big levels lazily and offer a filter.',
        ]}
        donts={[
          'More than ~5 levels - offer a breadcrumb or search instead.',
          'Actions that only appear on right-click.',
        ]}
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'items',
            type: 'TreeItem[]',
            description:
              '{ id, label, text?, icon?, badge?, disabled?, children?, hasChildren?, data? }',
          },
          {
            name: 'selectionMode',
            type: "'single' | 'multiple' | 'none'",
            default: "'single'",
            description: 'multiple shows checkboxes.',
          },
          {
            name: 'value / defaultValue / onSelect',
            type: 'string | null',
            description: 'Single selection.',
          },
          {
            name: 'checked / defaultChecked / onCheckedChange',
            type: 'string[]',
            description: 'Multiple selection.',
          },
          {
            name: 'expanded / defaultExpanded / onExpandedChange',
            type: "string[] (default also 'all')",
            description: 'Open items.',
          },
          {
            name: 'expandTrigger',
            type: "'row' | 'icon'",
            default: "'row'",
            description: 'Whether a click on a parent row also opens it.',
          },
          {
            name: 'loadChildren',
            type: '(item) => Promise<TreeItem[]>',
            description: 'For items with hasChildren.',
          },
          { name: 'filter', type: 'string', description: 'Shows matches and their parents.' },
          {
            name: 'renderActions',
            type: '(item) => ReactNode',
            description: 'End of the row, on hover/focus.',
          },
          {
            name: 'renderLabel',
            type: '(item, { selected, hovered }) => ReactNode',
            description: '',
          },
          { name: 'onItemContextMenu', type: '(event, item) => void', description: '' },
          { name: 'size', type: "'small' | 'medium'", default: "'medium'", description: '' },
          {
            name: 'indent',
            type: 'number',
            default: '16',
            description: 'Indentation per level in px.',
          },
          { name: 'emptyText', type: 'ReactNode', description: '' },
          { name: 'aria-label / className', type: 'string', description: '' },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <KeyboardTable
        rows={[
          ['↑ / ↓', 'Previous / next visible item.'],
          ['→', 'Opens the item, or goes to its first child.'],
          ['←', 'Closes the item, or goes to its parent.'],
          ['Home / End', 'First / last visible item.'],
          ['Enter / Space', 'Selects (or checks) the item.'],
          ['*', 'Opens all siblings.'],
          ['Letters', 'Jumps to the next item starting with them.'],
        ]}
      />
      <Callout title='Former API'>
        <InlineCode>nodes</InlineCode> (TreeNode with render functions),{' '}
        <InlineCode>onNodeSelected</InlineCode>, <InlineCode>selectedNode</InlineCode> /{' '}
        <InlineCode>setSelectedNode</InlineCode> and{' '}
        <InlineCode>indentationPerLevelInPx</InlineCode> still work; folders given as nodes are open
        by default. <InlineCode>TreeView1</InlineCode> (tree from a path field) is deprecated.
      </Callout>
    </Section>
  </DocPage>
)

// ================================================================== TableOfContents

export const TableOfContentsPage = () => (
  <DocPage
    title='TableOfContents'
    status='new'
    lead='"On this page": the sections of a long page - documentation, settings, a long form - as links. The section in view is marked; a click scrolls there and moves the focus.'
    imports={['TableOfContents', 'useTableOfContents']}
  >
    <Section title='Examples'>
      <E
        name='TocAuto'
        title='Collected headings'
        description='container: the headings h2[id] and h3[id] of the container; the scroll area is found automatically.'
        layout='free'
      />
      <E
        name='TocLevels'
        title='Levels'
        description='the position in selector is the level: h2 = 1, h3 = 2.'
        layout='free'
      />
      <E
        name='TocCollapse'
        title='collapseInactive'
        description='sub entries only for the section in view.'
        layout='free'
      />
      <E name='TocMaxLevel' title='maxLevel' description='only the top level.' layout='free' />
      <E
        name='TocItems'
        title='Fixed entries'
        description='items: own labels and targets instead of collected headings.'
        layout='free'
      />
      <E
        name='TocSizes'
        title='Size and title'
        description="size='small'; title={null} hides the heading (then give an aria-label)."
        layout='free'
      />
      <E
        name='TocHook'
        title='useTableOfContents'
        description='the entries and the section in view for an own control - here a MenuButton and a Select for narrow layouts.'
        layout='free'
      />
    </Section>
    <Section title='Props'>
      <PropsTable
        rows={[
          {
            name: 'container',
            type: 'RefObject<HTMLElement> | HTMLElement',
            description:
              'collects the headings of this element (re-collected when the content changes)',
          },
          {
            name: 'selector',
            type: 'string',
            default: "'h2[id], h3[id]'",
            description: 'headings to collect; the level is the position of the matching part',
          },
          {
            name: 'items',
            type: 'TocItem[]',
            description: 'fixed entries { id, label, level? } instead of collected headings',
          },
          {
            name: 'state',
            type: 'TableOfContentsState',
            description: 'the result of an own useTableOfContents (one spy for several views)',
          },
          {
            name: 'scrollContainer',
            type: 'RefObject<HTMLElement> | HTMLElement',
            description:
              'the scrolling element (default: nearest scrollable ancestor, else the window)',
          },
          {
            name: 'offset',
            type: 'number',
            default: '48',
            description: 'distance from the top at which a section counts as reached (px)',
          },
          {
            name: 'title',
            type: 'ReactNode | null',
            default: "'On this page'",
            description: 'heading; null hides it',
          },
          {
            name: 'collapseInactive',
            type: 'boolean',
            default: 'false',
            description: 'deeper levels only below the active top-level entry',
          },
          { name: 'maxLevel', type: 'number', description: 'deepest level shown' },
          {
            name: 'size',
            type: "'small' | 'medium'",
            default: "'medium'",
            description: 'text size',
          },
          {
            name: 'updateHash',
            type: 'boolean',
            default: 'false',
            description: "writes '#id' into the address (not for pages with hash routing)",
          },
          { name: 'onNavigate', type: '(id) => void', description: 'after a click on an entry' },
          {
            name: 'aria-label',
            type: 'string',
            description: 'name of the navigation landmark (default: the title)',
          },
        ]}
      />
    </Section>
    <Section title='Accessibility'>
      <Prose>
        <ul>
          <li>
            A <InlineCode>nav</InlineCode> landmark with a list of links; the section in view has{' '}
            <InlineCode>aria-current="location"</InlineCode>.
          </li>
          <li>
            Tab moves through the links, Enter scrolls; the focus moves to the heading, so reading
            continues there.
          </li>
          <li>
            Smooth scrolling only without <InlineCode>prefers-reduced-motion</InlineCode>.
          </li>
        </ul>
      </Prose>
    </Section>
    <Guidelines
      dos={[
        'Use it for pages longer than about two screens with at least three sections.',
        'Give every target heading a stable id.',
        'On narrow screens offer the sections in a menu (useTableOfContents).',
      ]}
      donts={[
        'Do not use it as the main navigation between pages - that is NavMenu.',
        'Do not list more than two levels; use collapseInactive for long pages.',
      ]}
    />
  </DocPage>
)
