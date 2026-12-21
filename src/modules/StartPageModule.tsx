import React, { useEffect, useMemo, useState } from 'react'
import { LogicalExpression } from 'fusefx-repositorycontract'
import { IDataSourceManagerWidget, IWidget } from 'ushell-modulebase'
import { combineExpressions } from '../binding/columnFilters'
import { countRecords } from '../binding/useDataSourceTable'
import { cx } from '../controls/controlStyles'
import Icon from '../icons/Icon'
import { titleParameter } from './commonParameters'
import { moduleUrl } from './moduleAddress'
import { ModuleProblem, StandardModule } from './moduleDescription'
import { ModuleArea, ModuleProblems, moduleProblems } from './ModuleFrame'
import { useModuleContext, useRecordsChanged, valuesToExpression } from './moduleRuntime'

export interface StartPageTile {
  title: string
  description?: string
  icon?: string
  group?: string
  command?: string
  values?: { [name: string]: unknown }
  url?: string
  entityName?: string
  storeName?: string
  fixedValues?: { [field: string]: unknown }
  filter?: LogicalExpression
}

interface StartPageModuleParameters {
  title?: string
  description?: string
  tiles: StartPageTile[]
  size: 'small' | 'medium' | 'large'
}

const widths = { small: 180, medium: 260, large: 340 }

/** the records a tile stands for */
const filterOf = (tile: StartPageTile): LogicalExpression | undefined =>
  combineExpressions([tile.filter, valuesToExpression(tile.fixedValues)]) ?? undefined

/** number of the records; undefined while loading, null when they cannot be counted */
function useCount(
  manager: IDataSourceManagerWidget,
  tile: StartPageTile,
): number | null | undefined {
  const { entityName, storeName } = tile
  const [count, setCount] = useState<number | null>()
  const [version, setVersion] = useState(0)
  useRecordsChanged(entityName, () => setVersion((v) => v + 1))
  useEffect(() => {
    if (!entityName) return
    let current = true
    Promise.resolve()
      .then(() => {
        const dataSource = manager.tryGetDataSource(entityName, storeName)
        if (!dataSource) throw new Error(`There is no data source for '${entityName}'`)
        return countRecords(dataSource, filterOf(tile))
      })
      .then(
        (n) => current && setCount(n),
        (e) => {
          console.warn(`The records of the tile '${tile.title}' cannot be counted`, e)
          if (current) setCount(null)
        },
      )
    return () => {
      current = false
    }
  }, [manager, entityName, storeName, tile, version])
  return entityName ? count : undefined
}

const Tile: React.FC<{
  tile: StartPageTile
  size: StartPageModuleParameters['size']
  widget: React.MutableRefObject<IWidget>
  manager: IDataSourceManagerWidget
}> = ({ tile, size, widget, manager }) => {
  const count = useCount(manager, tile)
  const small: boolean = size == 'small'
  const className = cx(
    'flex h-full w-full min-w-0 cursor-pointer items-start rounded-panel border border-solid border-border bg-surface text-left font-[inherit] text-fg no-underline outline-none transition-shadow hover:shadow-panel focus-visible:ushell-focus',
    small ? 'gap-2 p-2.5' : 'gap-3 p-panel',
  )
  const content = (
    <>
      {tile.icon && (
        <span
          className={cx(
            'flex shrink-0 items-center justify-center rounded-control bg-primary-subtle text-primary-text',
            small ? 'h-7 w-7' : size == 'large' ? 'h-12 w-12' : 'h-10 w-10',
          )}
        >
          <Icon name={tile.icon} size={small ? 16 : size == 'large' ? 26 : 20} />
        </span>
      )}
      <span className='flex min-w-0 flex-1 flex-col gap-0.5 self-center'>
        <span className={cx('break-words font-semibold', size == 'large' && 'text-base')}>
          {tile.title}
        </span>
        {tile.description && (
          <span className='break-words text-xs text-fg-muted'>{tile.description}</span>
        )}
      </span>
      {typeof count == 'number' && (
        <span
          className={cx(
            'shrink-0 self-center font-semibold tabular-nums text-fg',
            small ? 'text-sm' : 'text-xl',
          )}
        >
          {count.toLocaleString()}
        </span>
      )}
      {tile.url && !tile.command && (
        <Icon name='external-link' size={14} className='mt-1 shrink-0 text-fg-muted' />
      )}
    </>
  )
  if (tile.command)
    return (
      <button
        type='button'
        className={className}
        onClick={() =>
          widget.current.widgetHost.fireEvent(tile.command!, {
            // the command can show exactly the counted records
            ...(tile.entityName && {
              entityName: tile.entityName,
              filter: filterOf(tile),
              label: tile.title,
            }),
            ...tile.values,
          })
        }
      >
        {content}
      </button>
    )
  return (
    <a
      className={className}
      href={moduleUrl(widget.current, tile.url!) ?? undefined}
      target='_blank'
      rel='noopener noreferrer'
    >
      {content}
    </a>
  )
}

const StartPageModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const {
    parameters: p,
    manager,
    widget: latest,
  } = useModuleContext<StartPageModuleParameters>(widget, startPageModule.parameters)
  const groups = useMemo(() => {
    const result = new Map<string, StartPageTile[]>()
    if (Array.isArray(p.tiles))
      p.tiles.forEach((t) => result.set(t?.group ?? '', [...(result.get(t?.group ?? '') ?? []), t]))
    return Array.from(result)
  }, [p.tiles])

  const problems: ModuleProblem[] = moduleProblems(
    widget,
    startPageModule.parameters,
    null,
    undefined,
  )
  if (problems.length == 0)
    p.tiles.forEach((t, i) => {
      const at = `tiles, entry ${i + 1}: `
      if (!t.command && !t.url)
        problems.push({ parameter: `tiles.${i}`, message: at + "'command' or 'url' is missing." })
      else if (!t.command && !moduleUrl(widget, t.url!))
        problems.push({
          parameter: `tiles.${i}.url`,
          message: at + `'${t.url}' is no web address.`,
        })
    })
  if (problems.length > 0)
    return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />

  return (
    <ModuleArea title={p.title}>
      {p.description && <p className='m-0 max-w-[75ch] text-fg-muted'>{p.description}</p>}
      {groups.map(([group, tiles]) => (
        <section key={group} className='flex flex-col gap-2' aria-label={group || undefined}>
          {group && <h3 className='m-0 mt-2 text-sm font-semibold'>{group}</h3>}
          <ul
            className='m-0 grid list-none gap-3 p-0'
            style={{
              gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${widths[p.size]}px), 1fr))`,
            }}
          >
            {tiles.map((t, i) => (
              <li key={i} className='min-w-0'>
                <Tile tile={t} size={p.size} widget={latest} manager={manager} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </ModuleArea>
  )
}

export const startPageModule: StandardModule = {
  widgetClass: 'start-page',
  aliases: ['tiles'],
  title: 'Start page',
  description:
    'Tiles that lead to the important places: each starts a command or opens an address, and can show how many records are waiting.',
  category: 'Content',
  icon: 'layout-grid',
  component: StartPageModule,
  parameters: [
    {
      name: 'tiles',
      title: 'Tiles',
      type: 'items',
      required: true,
      group: 'Data',
      description: 'In this order. Each needs a command or an address.',
      items: [
        {
          name: 'title',
          title: 'Title',
          type: 'text',
          required: true,
          description: 'Where the tile leads to.',
        },
        {
          name: 'description',
          title: 'Description',
          type: 'text',
          description: 'Smaller text below the title.',
        },
        { name: 'icon', title: 'Icon', type: 'text', description: 'Name of an icon.' },
        {
          name: 'group',
          title: 'Group',
          type: 'text',
          description: 'Tiles with the same text stand below a common heading.',
        },
        {
          name: 'command',
          title: 'Command',
          type: 'command',
          description:
            'Key of a command of the module descriptions, for example one that opens a workspace. With entityName it gets entityName, filter and label (commandArgs://filter), to show the counted records.',
        },
        {
          name: 'values',
          title: 'Values for the command',
          type: 'values',
          description: 'The command reads them with commandArgs://<name>.',
        },
        {
          name: 'url',
          title: 'Address',
          type: 'url',
          description: 'Without command: opens in a new browser tab.',
        },
        {
          name: 'entityName',
          title: 'Count records of',
          type: 'entity',
          description: 'Shows the number of the records of this entity.',
        },
        {
          name: 'fixedValues',
          title: 'Only with values',
          type: 'values',
          description: 'Counts only these records, for example { "Done": false }.',
        },
        {
          name: 'filter',
          title: 'Only with filter',
          type: 'filter',
          description: 'Counts only these records, for everything beyond equal values.',
        },
        {
          name: 'storeName',
          title: 'Data store',
          type: 'text',
          description: 'Only needed when several stores have an entity of this name.',
        },
      ],
    },
    titleParameter,
    {
      name: 'description',
      title: 'Description',
      type: 'text',
      group: 'Display',
      description: 'Text below the heading.',
    },
    {
      name: 'size',
      title: 'Size',
      type: 'choice',
      default: 'medium',
      choices: [
        { value: 'small', label: 'Small' },
        { value: 'medium', label: 'Medium' },
        { value: 'large', label: 'Large' },
      ],
      group: 'Display',
      description: 'The number per row follows from the width of the page.',
    },
  ],
  events: [],
  outputs: [],
}

export default StartPageModule
