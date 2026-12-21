/** Areas of the documentation: the links in the header; the menu shows the groups of one area. */
export interface DocArea {
  id: string
  title: string
  lead: string
  /** DocEntry.section, in display order */
  sections: string[]
  /** page that opens for the area; default: the generated overview (#/overview-<id>) */
  startPage?: string
}

export const docAreas: DocArea[] = [
  {
    id: 'guide',
    title: 'Guide',
    lead: 'Installation, theming and migration.',
    sections: ['Getting started'],
    startPage: 'introduction',
  },
  {
    id: 'components',
    title: 'Components',
    lead: 'Controls for forms, navigation, layout and feedback. They know nothing about data sources and work in every React app.',
    sections: [
      'Basics',
      'Actions',
      'Forms',
      'Business inputs',
      'Files',
      'Overlays',
      'Navigation',
      'Layout',
      'Feedback',
    ],
  },
  {
    id: 'data',
    title: 'Data',
    lead: 'Tables and record forms, bound to FUSE-fx repositories or any other data source, and Guifad, the generic user interface over a schema.',
    sections: ['Tables', 'Binding data', 'Import', 'Documents', 'Filters', 'Guifad'],
  },
  {
    id: 'charts',
    title: 'Charts, boards & calendars',
    lead: 'Charts for your own data or a data source, reports that users build themselves, kanban boards, dashboards, calendars and timelines.',
    sections: ['Charts', 'Reports', 'Boards', 'Calendars'],
  },
  {
    id: 'templates',
    title: 'Page templates',
    lead: 'The frame of a whole application: menu, areas, breadcrumb and footer.',
    sections: ['Page templates'],
    startPage: 'page-templates',
  },
  {
    id: 'modules',
    title: 'Standard modules',
    lead: 'Whole use cases for the shell that a module description uses by name, with all parameters and events.',
    sections: ['Standard modules'],
    startPage: 'standard-modules',
  },
  {
    id: 'legacy',
    title: 'Legacy',
    lead: 'Older components and examples. They keep working for existing modules; do not use them in new code.',
    sections: ['Old components', 'Old examples', 'Tools'],
  },
]

export const areaHref = (a: DocArea): string => '#/' + (a.startPage ?? 'overview-' + a.id)
