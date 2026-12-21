import React, { useEffect, useId, useRef, useState } from 'react'
import Breadcrumb, { BreadcrumbItem } from '../controls/Breadcrumb'
import { cx } from '../controls/controlStyles'
import Drawer from '../controls/Drawer'
import IconButton from '../controls/IconButton'
import Markdown from '../controls/Markdown'
import NavMenu, { NavMenuItem } from '../controls/NavMenu'
import SearchInput from '../controls/SearchInput'
import Icon from '../icons/Icon'
import { filterMenu, folderIds, labelText, pagesNextTo, pagesOf, pathTo } from './menuModel'
import MenuSearch from './MenuSearch'
import AreaRail from './AreaRail'
import { isPageTemplate, PageTemplate, PageTemplateOptions } from './pageTemplates'

export interface AppFrameProps {
  /** default 'classic' */
  template?: PageTemplate
  options?: PageTemplateOptions
  /** logo and name of the application */
  title: React.ReactNode
  /** the entries at the top are the areas */
  menu: NavMenuItem[]
  /** id of the current page */
  value?: string | null
  onSelect?: (id: string, item: NavMenuItem) => void
  /** right side of the top bar: user, settings, notifications */
  actions?: React.ReactNode
  /** instead of the path in the menu */
  breadcrumb?: BreadcrumbItem[]
  /** instead of `options.footer` */
  footer?: React.ReactNode
  /** ids of the closed folders (controlled); default: all are open */
  collapsed?: string[]
  onCollapsedChange?: (collapsed: string[]) => void
  /** false: the page scrolls itself; default true */
  scroll?: boolean
  children?: React.ReactNode
  className?: string
}

/** below this width of the frame the menu becomes a drawer */
const narrowWidth = 768

function useNarrow(ref: React.RefObject<HTMLElement | null>): boolean {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const element: HTMLElement | null = ref.current
    if (!element || typeof ResizeObserver == 'undefined') return
    const observer = new ResizeObserver(() =>
      setNarrow(element.clientWidth > 0 && element.clientWidth < narrowWidth),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return narrow
}

/**
 * The frame of an application: top bar, menu, breadcrumb, footer around the page. The template decides
 * where the menu stands; on narrow screens it always is a drawer. The shell uses it, it works without
 * shell as well.
 *
 * @example
 * <AppFrame template='areas' title='CRM' menu={menu} value={page} onSelect={setPage}><Page /></AppFrame>
 */
const AppFrame: React.FC<AppFrameProps> = ({
  template: wanted = 'classic',
  options = {},
  title,
  menu,
  value,
  onSelect,
  actions,
  breadcrumb,
  footer,
  collapsed: controlledCollapsed,
  onCollapsedChange,
  scroll = true,
  children,
  className,
}) => {
  const id: string = useId()
  const root = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const narrow: boolean = useNarrow(root)
  const [menuOpen, setMenuOpen] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [filter, setFilter] = useState('')
  /** icon bar: the area whose menu is open */
  const [flyout, setFlyout] = useState<string | null>(null)
  const flyoutTrigger = useRef<HTMLButtonElement | null>(null)
  const railBox = useRef<HTMLDivElement>(null)
  const [ownCollapsed, setOwnCollapsed] = useState<string[]>([])
  const collapsed: string[] = controlledCollapsed ?? ownCollapsed
  const template: PageTemplate = isPageTemplate(wanted) ? wanted : 'classic'
  const menuSearch: boolean = options.menuSearch !== false

  const path: NavMenuItem[] = pathTo(menu, value)
  const area: NavMenuItem | undefined = path[0]
  // an area opens with the page that was shown there last
  const lastPages = useRef<{ [areaId: string]: string }>({})
  useEffect(() => {
    if (area && value) lastPages.current[area.id] = value
  }, [area?.id, value])

  const select = (pageId: string, item: NavMenuItem) => {
    if (item.selectable === false) return
    setDrawerOpen(false)
    setFlyout(null)
    onSelect?.(pageId, item)
  }
  /** for entries that no NavMenu activates */
  const open = (item: NavMenuItem) => {
    item.onClick?.()
    select(item.id, item)
  }
  const openArea = (areaId: string) => {
    const target: NavMenuItem | undefined = menu.find((i) => i.id === areaId)
    if (!target) return
    const pages: NavMenuItem[] = pagesOf([target]).map((p) => p.item)
    const page: NavMenuItem | undefined =
      pages.find((p) => p.id === lastPages.current[areaId]) ?? pages[0]
    if (page) open(page)
  }

  // narrow frames and 'focus' show the menu on demand
  const drawerMode: boolean = narrow || template == 'focus'
  const byArea: boolean = template == 'areas' || template == 'two-columns'
  // a page outside of the menu belongs to no area: then the whole menu
  const sideItems: NavMenuItem[] =
    drawerMode || template == 'classic' || (byArea && !area)
      ? menu
      : byArea
        ? (area?.children ?? [])
        : []
  const hasSide: boolean = !drawerMode && (template == 'classic' || byArea) && sideItems.length > 0
  const hasRail: boolean = !drawerMode && (template == 'icon-bar' || template == 'two-columns')
  const hasFilter: boolean = menuSearch && (drawerMode || template == 'classic')
  const activeFilter: string = hasFilter ? filter : ''
  const shownItems: NavMenuItem[] = filterMenu(sideItems, activeFilter)
  const flyoutArea: NavMenuItem | undefined = hasRail
    ? menu.find((i) => i.id === flyout && template == 'icon-bar')
    : undefined

  // the menu of the icon bar closes with a click outside, it starts with the focus on its first entry
  useEffect(() => {
    if (!flyoutArea) return
    railBox.current?.querySelector<HTMLElement>('[data-flyout] [data-navitem]')?.focus()
    const close = (e: MouseEvent) => {
      if (!railBox.current?.contains(e.target as Node)) setFlyout(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [flyoutArea?.id])

  const menuTree = (items: NavMenuItem[], filtering: boolean) => {
    const folders: string[] = folderIds(items)
    return (
      <NavMenu
        aria-label='Main menu'
        items={items}
        value={value ?? null}
        expanded={filtering ? folders : folders.filter((f) => !collapsed.includes(f))}
        onExpandedChange={(expanded) => {
          // filtering opens everything, what the user closed stays closed afterwards
          if (filtering) return
          const next: string[] = [
            ...collapsed.filter((c) => !folders.includes(c)),
            ...folders.filter((f) => !expanded.includes(f)),
          ]
          if (!controlledCollapsed) setOwnCollapsed(next)
          onCollapsedChange?.(next)
        }}
        onSelect={select}
      />
    )
  }

  const sideMenu = (
    <>
      {hasFilter && (
        <div className='border-0 border-b border-solid border-border px-3 py-2'>
          <SearchInput
            size='small'
            placeholder='Filter...'
            aria-label='Filter menu'
            value={filter}
            onChange={setFilter}
            debounceMs={0}
          />
        </div>
      )}
      <div className='min-h-0 flex-1 overflow-auto p-2'>
        {menuTree(shownItems, activeFilter.trim() != '')}
      </div>
    </>
  )

  const neighbours: NavMenuItem[] = options.pageNavigation ? pagesNextTo(menu, value) : []
  const crumbs: BreadcrumbItem[] =
    breadcrumb ?? path.map((i) => ({ id: i.id, label: i.label, icon: undefined }))
  const footerContent: React.ReactNode =
    footer ?? (options.footer ? <Markdown text={options.footer} className='text-xs' /> : null)
  const isSideOpen: boolean = drawerMode ? drawerOpen : menuOpen

  return (
    <div
      ref={root}
      data-template={template}
      className={cx(
        'relative flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-canvas text-fg',
        className,
      )}
    >
      <a
        href={`#${id}`}
        className='sr-only rounded-control bg-surface-raised px-3 py-2 text-primary-text shadow-overlay focus:not-sr-only focus:absolute focus:top-1 focus:left-1 focus:z-50'
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        Skip to the page
      </a>
      <header
        data-ushell-region='topbar'
        className='flex min-h-12 shrink-0 items-center gap-3 border-0 border-b border-solid border-border bg-topbar px-3 py-1'
      >
        {(hasSide || (drawerMode && menu.length > 0)) && (
          <IconButton
            label={isSideOpen ? 'Close the menu' : 'Open the menu'}
            icon={<Icon name='menu' size={20} />}
            aria-expanded={isSideOpen}
            onClick={() => (drawerMode ? setDrawerOpen(true) : setMenuOpen((o) => !o))}
          />
        )}
        <div className={cx('min-w-0 font-semibold', narrow ? 'truncate' : 'shrink-0')}>{title}</div>
        {!narrow && template == 'menu-bar' && (
          <NavMenu
            aria-label='Main menu'
            orientation='horizontal'
            overflow
            className='min-w-0 flex-1'
            // at the top a heading is a menu like the others
            items={menu.map((i) => (i.type == 'group' ? { ...i, type: 'item' } : i))}
            value={value ?? null}
            defaultExpanded={folderIds(menu)}
            onSelect={select}
          />
        )}
        {!narrow && template == 'areas' && (
          <NavMenu
            aria-label='Areas'
            orientation='horizontal'
            overflow
            className='min-w-0 flex-1'
            items={menu.map(({ id: areaId, label, icon, badge, disabled }) => ({
              id: areaId,
              label,
              icon,
              badge,
              disabled,
            }))}
            value={area?.id ?? null}
            onSelect={openArea}
          />
        )}
        <div className='ml-auto flex shrink-0 items-center gap-1'>
          {menuSearch && !narrow && template != 'classic' && (
            <MenuSearch menu={menu} onSelect={(_, item) => open(item)} className='mr-1 w-44' />
          )}
          {actions}
        </div>
      </header>
      <div className='flex min-h-0 flex-1'>
        {hasRail && (
          <div
            ref={railBox}
            data-ushell-region='nav'
            className='relative flex shrink-0 border-0 border-r border-solid border-border bg-nav'
          >
            <AreaRail
              areas={menu}
              value={area?.id}
              open={template == 'icon-bar' ? (flyoutArea?.id ?? '') : undefined}
              labels={template == 'two-columns'}
              onSelect={(target, button) => {
                if (template == 'two-columns' || !target.children?.length) {
                  openArea(target.id)
                  return
                }
                flyoutTrigger.current = button
                setFlyout((f) => (f === target.id ? null : target.id))
              }}
            />
            {flyoutArea && (
              <div
                data-flyout
                role='region'
                aria-label={labelText(flyoutArea)}
                className='absolute top-0 bottom-0 left-full z-30 flex w-64 flex-col border border-solid border-border bg-nav shadow-overlay'
                onKeyDown={(e) => {
                  if (e.key != 'Escape') return
                  e.stopPropagation()
                  setFlyout(null)
                  flyoutTrigger.current?.focus()
                }}
              >
                <div className='px-4 pt-3 pb-1 text-sm font-semibold'>{flyoutArea.label}</div>
                <div className='min-h-0 flex-1 overflow-auto p-2'>
                  {menuTree(flyoutArea.children ?? [], false)}
                </div>
              </div>
            )}
          </div>
        )}
        {hasSide && menuOpen && (
          <div
            data-ushell-region='nav'
            className='flex w-64 shrink-0 flex-col border-0 border-r border-solid border-border bg-nav'
          >
            {sideMenu}
          </div>
        )}
        {drawerMode && (
          <Drawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            placement='left'
            size='small'
            title='Menu'
            bodyClassName='flex flex-col'
          >
            {sideMenu}
          </Drawer>
        )}
        <div className='flex min-w-0 flex-1 flex-col'>
          {options.breadcrumb && crumbs.length > 0 && (
            <div className='shrink-0 border-0 border-b border-solid border-border bg-surface px-4 py-1.5'>
              <Breadcrumb items={crumbs} />
            </div>
          )}
          {neighbours.length > 1 && (
            <div className='flex shrink-0 border-0 border-b border-solid border-border bg-surface px-3 py-1'>
              <NavMenu
                aria-label='Pages of this folder'
                orientation='horizontal'
                overflow
                className='min-w-0 flex-1'
                items={neighbours}
                value={value ?? null}
                onSelect={select}
              />
            </div>
          )}
          <main
            ref={main}
            id={id}
            tabIndex={-1}
            className={cx(
              'relative flex min-h-0 min-w-0 flex-1 outline-none',
              scroll ? 'flex-col overflow-auto' : 'overflow-hidden',
            )}
          >
            {children}
          </main>
        </div>
      </div>
      {footerContent && (
        <footer className='shrink-0 border-0 border-t border-solid border-border bg-topbar px-4 py-1.5 text-xs text-fg-muted'>
          {footerContent}
        </footer>
      )}
    </div>
  )
}

export default AppFrame
