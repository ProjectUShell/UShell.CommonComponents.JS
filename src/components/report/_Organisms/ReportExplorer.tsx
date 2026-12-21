import React, { useMemo, useState } from 'react'
import Button from '../../../controls/Button'
import IconButton from '../../../controls/IconButton'
import { EmptyState } from '../../../controls/LayoutBits'
import SearchInput from '../../../controls/SearchInput'
import Tabs from '../../../controls/Tabs'
import TreeView, { TreeItem } from '../../../controls/TreeView'
import { ReportDefinition } from '../ReportDefinition'
import { useReportFavorites } from '../reportFavorites'

const StarIcon: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg
    viewBox='0 0 16 16'
    className='h-4 w-4'
    fill={filled ? 'currentColor' : 'none'}
    stroke='currentColor'
    strokeWidth='1.25'
    strokeLinejoin='round'
    aria-hidden='true'
  >
    <path d='M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z' />
  </svg>
)

/** folders ("Sales/Monthly") as tree, folders first */
export function reportTree(reports: ReportDefinition[]): TreeItem[] {
  const root: TreeItem[] = []
  const byName = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true })
  for (const report of [...reports].sort((a, b) => byName(a.name ?? '', b.name ?? ''))) {
    let level: TreeItem[] = root
    let path = 'folder:'
    for (const part of (report.folder ?? '').split('/').filter((p) => p.trim() != '')) {
      path += part + '/'
      let folder: TreeItem | undefined = level.find((i) => i.id == path)
      if (!folder) level.push((folder = { id: path, label: part, text: part, children: [] }))
      level = folder.children!
    }
    level.push({
      id: 'report:' + report.name,
      label: report.name,
      text: report.name,
      data: report,
    })
  }
  const sort = (items: TreeItem[]): TreeItem[] => {
    items.forEach((i) => i.children && sort(i.children))
    return items.sort(
      (a, b) => Number(!!b.children) - Number(!!a.children) || byName(a.text ?? '', b.text ?? ''),
    )
  }
  return sort(root)
}

export interface ReportExplorerProps {
  reportCollection: ReportDefinition[]
  enterReport: (report: ReportDefinition) => void
  createNewReport: () => void
  /** separates the favorites of several lists (e.g. the entity name) */
  favoritesKey?: string
}

/** the stored reports in their folders, with search and favorites */
const ReportExplorer: React.FC<ReportExplorerProps> = ({
  reportCollection,
  enterReport,
  createNewReport,
  favoritesKey,
}) => {
  const [tab, setTab] = useState<string>('all')
  const [search, setSearch] = useState<string>('')
  const { favorites, toggleFavorite } = useReportFavorites(favoritesKey)
  const items: TreeItem[] = useMemo(
    () =>
      reportTree(
        tab == 'favorites'
          ? reportCollection.filter((r) => favorites.includes(r.name))
          : reportCollection,
      ),
    [reportCollection, favorites, tab],
  )
  const newReport = (
    <Button size='small' variant='primary' onClick={createNewReport}>
      New report
    </Button>
  )

  const list = () => {
    if (items.length == 0) {
      return tab == 'favorites' ? (
        <EmptyState
          size='small'
          title='No favorites'
          description='Mark a report with the star to find it here.'
        />
      ) : (
        <EmptyState size='small' title='No reports yet' actions={newReport} />
      )
    }
    return (
      <TreeView
        // a new tree opens all folders
        key={tab}
        aria-label='Reports'
        items={items}
        selectionMode='none'
        defaultExpanded='all'
        filter={search}
        emptyText='No report found'
        onSelect={(_, item) => item.data && enterReport(item.data)}
        renderActions={(item) =>
          item.data && !favorites.includes(item.data.name) ? (
            <IconButton
              size='small'
              variant='subtle'
              icon={<StarIcon filled={false} />}
              label={`Add ${item.data.name} to the favorites`}
              onClick={(e) => {
                e.stopPropagation()
                toggleFavorite(item.data.name)
              }}
            />
          ) : null
        }
      />
    )
  }
  // favorites always show their star, the others on hover
  const withStars = (nodes: TreeItem[]): void =>
    nodes.forEach((n) => {
      if (n.children) withStars(n.children)
      else if (favorites.includes(n.data?.name))
        n.badge = (
          <IconButton
            size='small'
            variant='subtle'
            icon={<StarIcon filled />}
            label={`Remove ${n.data.name} from the favorites`}
            onClick={(e) => {
              e.stopPropagation()
              toggleFavorite(n.data.name)
            }}
          />
        )
    })
  withStars(items)

  return (
    <div className='UShell_ReportExplorer flex h-full w-full min-w-0 flex-col'>
      <Tabs
        fill
        aria-label='Reports'
        value={tab}
        onChange={setTab}
        panelClassName='overflow-auto pt-2'
        actions={
          <div className='flex items-center gap-2'>
            <SearchInput
              size='small'
              className='w-48'
              aria-label='Search reports'
              placeholder='Search'
              value={search}
              onChange={setSearch}
            />
            {newReport}
          </div>
        }
        items={[
          { id: 'all', label: 'All', badge: reportCollection.length || undefined, content: list },
          { id: 'favorites', label: 'Favorites', content: list },
        ]}
      />
    </div>
  )
}

export default ReportExplorer
