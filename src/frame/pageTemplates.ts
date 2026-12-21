/* The structure of the whole page. It is independent of the look (UShellTheme): every template works with every look. */

export type PageTemplate = 'classic' | 'menu-bar' | 'areas'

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
}

export function isPageTemplate(value: any): value is PageTemplate {
  return pageTemplates.some((t) => t.id === value)
}
