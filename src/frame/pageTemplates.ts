/* The structure of the whole page. It is independent of the look (UShellTheme): every template works with every look. */

export type PageTemplate = 'classic' | 'menu-bar' | 'areas' | 'icon-bar' | 'two-columns' | 'focus'

export const pageTemplates: { id: PageTemplate; label: string; description: string }[] = [
  { id: 'classic', label: 'Classic', description: 'Menu on the left, fits most applications' },
  {
    id: 'menu-bar',
    label: 'Menu bar',
    description: 'Menus at the top, the page has the full width - for few entries and wide tables',
  },
  {
    id: 'areas',
    label: 'Areas',
    description:
      'Areas as tabs at the top, on the left only the menu of the area - for many modules',
  },
  {
    id: 'icon-bar',
    label: 'Icon bar',
    description:
      'A narrow bar with the areas as icons, their menu opens over the page - for small screens and experienced users',
  },
  {
    id: 'two-columns',
    label: 'Two columns',
    description:
      'The areas as icons on the left, their entries next to them - for many areas with many entries',
  },
  {
    id: 'focus',
    label: 'Focus',
    description: 'Only the top bar, the menu opens on demand - for one task at a time',
  },
]

export interface PageTemplateOptions {
  /** path of the current page above the content; default false */
  breadcrumb?: boolean
  /** search in the menu; default true */
  menuSearch?: boolean
  /** the pages of the same folder above the content; default false */
  pageNavigation?: boolean
  /** Markdown, for example the imprint; default: no footer */
  footer?: string
  /**
   * Icon names (lucide) of the areas by their label, for example { "Sales": "users" }: menu folders
   * of a portfolio are only text. Areas without icon show their initials in icon-bar and two-columns.
   */
  areaIcons?: { [area: string]: string }
}

export function isPageTemplate(value: any): value is PageTemplate {
  return pageTemplates.some((t) => t.id === value)
}
