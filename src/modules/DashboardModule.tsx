import React, { useEffect, useMemo, useReducer } from 'react'
import { IWidget } from 'ushell-modulebase'
import Dashboard, { DashboardCard } from '../boards/Dashboard'
import { DashboardLayout } from '../boards/dashboardModel'
import IconButton from '../controls/IconButton'
import Icon from '../icons/Icon'
import { fixedValuesParameter, layoutParameter, titleParameter } from './commonParameters'
import { StandardModule } from './moduleDescription'
import { ModuleArea, ModuleInCardContext, ModuleProblems, moduleProblems } from './ModuleFrame'
import { announceRecordsChanged, updateUnitOfWork, useModuleContext } from './moduleRuntime'
import NestedModule from './NestedModule'

interface CardDescription {
  id: string
  title: string
  description?: string
  icon?: string
  widgetClass: string
  unitOfWorkDefaults?: { [name: string]: any }
  width?: number
  height?: number
  minWidth?: number
  minHeight?: number
  frame?: boolean
  hideable?: boolean
  defaultHidden?: boolean
}

interface DashboardModuleParameters {
  cards: CardDescription[]
  title?: string
  description?: string
  fixedValues?: { [field: string]: unknown }
  layoutDescription?: any
  customizable: boolean
  refreshButton: boolean
  refreshMinutes: number
  rowHeight: number
  gap: number
}

const isFigure = (card: CardDescription): boolean =>
  ['figure', 'kpi'].includes(card.widgetClass.toLowerCase())

const DashboardModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const {
    parameters: p,
    manager,
    widget: latest,
  } = useModuleContext<DashboardModuleParameters>(widget, dashboardModule.parameters)
  const [, render] = useReducer((n: number) => n + 1, 0)
  const problems = moduleProblems(widget, dashboardModule.parameters, null, undefined)
  const usable: boolean = problems.length == 0
  const cards: CardDescription[] = usable ? p.cards : NO_CARDS

  const refresh = () =>
    new Set(cards.map((c) => c.unitOfWorkDefaults?.entityName).filter(Boolean)).forEach((name) =>
      announceRecordsChanged(name as string),
    )
  useEffect(() => {
    if (!usable || p.refreshMinutes <= 0) return
    const timer = setInterval(
      () => {
        // nobody looks at it: no requests
        if (!document.hidden) refresh()
      },
      Math.max(1, p.refreshMinutes) * 60000,
    )
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usable, cards, p.refreshMinutes])

  const shown: DashboardCard[] = useMemo(
    () =>
      cards.map((c) => {
        const own: any = c.unitOfWorkDefaults ?? {}
        // values of the dashboard, e.g. the customer, go to the cards whose entity has such a field
        const fields: string[] =
          (own.entityName &&
            manager
              .tryGetDataSource(own.entityName, own.storeName)
              ?.entitySchema?.fields.map((f) => f.name.toLowerCase())) ||
          []
        const fixed = Object.entries(p.fixedValues ?? {}).filter(([name]) =>
          fields.includes(name.toLowerCase()),
        )
        const values: any =
          fixed.length > 0
            ? { fixedValues: { ...own.fixedValues, ...Object.fromEntries(fixed) } }
            : {}
        return {
          id: c.id,
          title: c.title,
          description: c.description,
          icon: c.icon ? <Icon name={c.icon} /> : undefined,
          width: c.width ?? (isFigure(c) ? 3 : 6),
          height: c.height ?? (isFigure(c) ? 2 : 4),
          minWidth: c.minWidth,
          minHeight: c.minHeight,
          // a key figure is a card itself
          frame: c.frame ?? !isFigure(c),
          hideable: c.hideable,
          defaultHidden: c.defaultHidden,
          render: () => (
            <NestedModule
              // other values: the state of the card does not fit any more
              key={JSON.stringify(values)}
              widget={latest}
              id={c.id}
              widgetClass={c.widgetClass}
              defaults={{ title: c.title, layoutDescription: p.layoutDescription, ...own }}
              values={values}
            />
          ),
        }
      }),
    [cards, manager, p.fixedValues, p.layoutDescription, latest],
  )

  if (!usable) return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />
  const layout: DashboardLayout | null = widget.state.unitOfWork?.viewState?.layout ?? null
  return (
    <ModuleArea>
      <ModuleInCardContext.Provider value={true}>
        <Dashboard
          cards={shown}
          title={p.title}
          description={p.description}
          rowHeight={p.rowHeight}
          gap={p.gap}
          customizable={p.customizable}
          layout={layout}
          onLayoutChange={(next) => {
            updateUnitOfWork(latest.current, { viewState: { layout: next } })
            render()
          }}
          actions={
            p.refreshButton ? (
              <IconButton
                variant='subtle'
                icon={<Icon name='refresh-cw' />}
                label='Load again'
                onClick={refresh}
              />
            ) : undefined
          }
        />
      </ModuleInCardContext.Provider>
    </ModuleArea>
  )
}

const NO_CARDS: CardDescription[] = []

export const dashboardModule: StandardModule = {
  widgetClass: 'dashboard',
  title: 'Dashboard',
  description:
    'Several standard modules as cards: key figures, charts, lists. Users arrange the cards themselves, their arrangement is kept.',
  category: 'Analysis',
  icon: 'layout-dashboard',
  component: DashboardModule,
  parameters: [
    {
      name: 'cards',
      title: 'Cards',
      type: 'items',
      required: true,
      group: 'Data',
      description: 'The cards in their order at the start.',
      items: [
        {
          name: 'id',
          title: 'Key',
          type: 'text',
          required: true,
          description: 'Unique and stable: the arrangement of the user refers to it.',
        },
        {
          name: 'title',
          title: 'Heading',
          type: 'text',
          required: true,
          description: 'Also the name of the card when users add it.',
        },
        {
          name: 'widgetClass',
          title: 'Module',
          type: 'module',
          required: true,
          description: 'figure, chart, table, calendar, ... - every standard module.',
        },
        {
          name: 'unitOfWorkDefaults',
          title: 'Parameters',
          type: 'moduleParameters',
          description: 'Parameters of the module.',
        },
        {
          name: 'width',
          title: 'Width',
          type: 'number',
          description: 'Columns of 12. Default 3 for a key figure, otherwise 6.',
        },
        {
          name: 'height',
          title: 'Height',
          type: 'number',
          description: 'Rows. Default 2 for a key figure, otherwise 4.',
        },
        {
          name: 'minWidth',
          title: 'Smallest width',
          type: 'number',
          description: 'For the user, default 2.',
        },
        {
          name: 'minHeight',
          title: 'Smallest height',
          type: 'number',
          description: 'For the user, default 1.',
        },
        {
          name: 'description',
          title: 'Description',
          type: 'text',
          description: 'Smaller text below the heading.',
        },
        { name: 'icon', title: 'Icon', type: 'text', description: 'Name of an icon.' },
        {
          name: 'frame',
          title: 'Frame',
          type: 'boolean',
          description: 'Frame and heading around the module. Default: on, off for a key figure.',
        },
        {
          name: 'hideable',
          title: 'Can be removed',
          type: 'boolean',
          default: true,
          description: 'Off: the user cannot remove the card.',
        },
        {
          name: 'defaultHidden',
          title: 'Hidden at the start',
          type: 'boolean',
          default: false,
          description: 'The user adds the card with "Customize".',
        },
      ],
    },
    {
      ...fixedValuesParameter,
      description:
        'Goes to all cards whose entity has such a field, for example PersonId in the details of a person.',
    },
    { ...titleParameter, description: 'Heading above the cards.' },
    {
      name: 'description',
      title: 'Description',
      type: 'text',
      group: 'Display',
      description: 'Smaller text below the heading.',
    },
    { ...layoutParameter, description: 'Layout for all cards that have none of their own.' },
    {
      name: 'rowHeight',
      title: 'Height of a row',
      type: 'number',
      default: 80,
      group: 'Display',
      description: 'In pixels.',
    },
    {
      name: 'gap',
      title: 'Space between the cards',
      type: 'number',
      default: 16,
      group: 'Display',
      description: 'In pixels.',
    },
    {
      name: 'customizable',
      title: 'Users arrange the cards',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: '"Customize": move, resize, remove and add cards; "Reset" goes back.',
    },
    {
      name: 'refreshButton',
      title: 'Button to load again',
      type: 'boolean',
      default: true,
      group: 'Behavior',
      description: 'Loads the records of all cards again.',
    },
    {
      name: 'refreshMinutes',
      title: 'Load again every ... minutes',
      type: 'number',
      default: 0,
      group: 'Behavior',
      description:
        'For screens that show the dashboard all day; 0: never. Pauses in the background.',
    },
  ],
  events: [],
  outputs: [],
}

export default DashboardModule
