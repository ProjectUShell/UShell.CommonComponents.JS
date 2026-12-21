/* Questions about a menu (NavMenuItem tree): where is a page, what stands next to it, what fits a search. */
import { NavMenuItem } from '../controls/NavMenu'

const hasChildren = (item: NavMenuItem): boolean => !!item.children && item.children.length > 0

/** the page can be opened: no folder, no heading, not disabled */
const isPage = (item: NavMenuItem): boolean =>
  item.type != 'group' && !item.disabled && (item.selectable ?? !hasChildren(item))

/** the entries from the top to this one; empty when it is not part of the menu */
export function pathTo(items: NavMenuItem[], id: string | null | undefined): NavMenuItem[] {
  if (!id) return []
  for (const item of items) {
    if (item.id === id) return [item]
    const below: NavMenuItem[] = pathTo(item.children ?? [], id)
    if (below.length > 0) return [item, ...below]
  }
  return []
}

export interface MenuPage {
  item: NavMenuItem
  /** labels of the folders above */
  folders: string[]
}

/** all pages in the order of the menu */
export function pagesOf(items: NavMenuItem[], folders: string[] = []): MenuPage[] {
  return items.flatMap((item) => [
    ...(isPage(item) ? [{ item, folders }] : []),
    ...(item.disabled ? [] : pagesOf(item.children ?? [], [...folders, labelText(item)])),
  ])
}

/** pages of the folder of the current page, headings between them do not separate */
export function pagesNextTo(items: NavMenuItem[], id: string | null | undefined): NavMenuItem[] {
  const folder: NavMenuItem | undefined = pathTo(items, id)
    .slice(0, -1)
    .filter((i) => i.type != 'group')
    .pop()
  const pages = (list: NavMenuItem[]): NavMenuItem[] =>
    list.flatMap((i) => (i.type == 'group' ? pages(i.children ?? []) : isPage(i) ? [i] : []))
  return pathTo(items, id).length > 0 ? pages(folder?.children ?? items) : []
}

export function labelText(item: NavMenuItem): string {
  return typeof item.label == 'string' || typeof item.label == 'number' ? String(item.label) : ''
}

/** entries with this text; a matching folder keeps everything in it */
export function filterMenu(items: NavMenuItem[], text: string): NavMenuItem[] {
  const search: string = text.trim().toLowerCase()
  if (!search) return items
  return items.flatMap((item) => {
    if (labelText(item).toLowerCase().includes(search)) return [item]
    const children: NavMenuItem[] = filterMenu(item.children ?? [], text)
    return children.length > 0 ? [{ ...item, children }] : []
  })
}

/** ids of all folders */
export function folderIds(items: NavMenuItem[]): string[] {
  return items.flatMap((i) => [
    ...(i.type != 'group' && hasChildren(i) ? [i.id] : []),
    ...folderIds(i.children ?? []),
  ])
}
