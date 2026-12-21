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
    sections: ['Actions', 'Forms', 'Overlays', 'Navigation', 'Layout', 'Feedback'],
  },
  {
    id: 'data',
    title: 'Data',
    lead: 'Tables and record forms, bound to FUSE-fx repositories or any other data source, and Guifad, the generic user interface over a schema.',
    sections: ['Tables', 'Binding data', 'Filters', 'Guifad'],
  },
  {
    id: 'charts',
    title: 'Charts',
    lead: 'Charts for your own data, charts of a data source in one line, and reports that users build themselves.',
    sections: ['Charts', 'Reports'],
  },
  {
    id: 'legacy',
    title: 'Legacy',
    lead: 'Older components and examples. They keep working for existing modules; do not use them in new code.',
    sections: ['Old components', 'Old examples', 'Tools'],
  },
]

export const areaHref = (a: DocArea): string => '#/' + (a.startPage ?? 'overview-' + a.id)
