import React, { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import DataSourceKanban from '../binding/DataSourceKanban'
import { LocalStoreDataSourceManager } from '../data/LocalDataSourceManager'
import OldDashboard from '../components/dashboard/_Templates/Dashboard'
import Dashboard from './Dashboard'
import { DashboardLayout, gridColumnsFor, moveItem, resolveLayout, spanFor } from './dashboardModel'
import KanbanBoard, { KanbanBoardProps } from './KanbanBoard'
import { cardsOfColumn, placeCard, sameColumn } from './kanbanModel'

beforeEach(() => localStorage.clear())

const start = [
  { id: 1, title: 'Book', status: 'todo', priority: 1 },
  { id: 2, title: 'Code', status: 'todo', priority: 2 },
  { id: 3, title: 'Test', status: 'doing', priority: 1 },
]
const columns = [
  { value: 'todo', title: 'To do' },
  { value: 'doing', title: 'Doing' },
  { value: 'done', title: 'Done' },
]

const Board: React.FC<Partial<KanbanBoardProps>> = (props) => {
  const [cards, setCards] = useState<any[]>(start)
  return (
    <KanbanBoard
      cards={cards}
      columns={columns}
      columnField='status'
      titleField='title'
      priorityField='priority'
      {...props}
      onMove={(m) => {
        setCards((all) => all.map((c) => m.changedCards.find((x: any) => x.id == c.id) ?? c))
        props.onMove?.(m)
      }}
    />
  )
}
const column = (name: string) => screen.getByRole('region', { name })
const cardNames = (name: string) =>
  within(column(name))
    .queryAllByRole('group')
    .map((e) => e.getAttribute('aria-label'))
const card = (name: string) => screen.getByRole('group', { name })
const press = (...keys: string[]) =>
  keys.forEach((key) => fireEvent.keyDown(document.activeElement!, { key }))

describe('kanban model', () => {
  const p = (...values: (number | null)[]) => values.map((priority, i) => ({ id: i, priority }))
  const result = (cards: any[], index: number, card: any = { id: 'x', priority: 7 }) =>
    placeCard(cards, card, index, 'col', 'a', 'priority').map((c: any) => [c.id, c.priority])

  it('changes as few cards as possible', () => {
    expect(result([], 0)).toEqual([['x', 7]])
    expect(result(p(1, 2, 3), 3)).toEqual([['x', 4]])
    expect(result(p(1, 5, 6), 1)).toEqual([['x', 2]])
    expect(result(p(1, 2, 4), 0)).toEqual([
      [0, 2],
      [1, 3],
      ['x', 1],
    ])
    // equal and missing priorities
    expect(result(p(1, 1, 1), 2)).toEqual([
      [1, 2],
      [2, 4],
      ['x', 3],
    ])
    expect(result(p(1, null, null), 1)).toEqual([['x', 2]])
    expect(result(p(null, null), 1)).toEqual([
      [0, 1],
      ['x', 2],
    ])
  })
  it('orders and compares', () => {
    expect(cardsOfColumn(p(3, null, 1), 'none', null, 'priority').map((c) => c.id)).toEqual([
      2, 0, 1,
    ])
    expect(sameColumn(1, '1')).toBe(true)
    expect(sameColumn(null, '')).toBe(true)
    expect(sameColumn(0, null)).toBe(false)
  })
})

describe('KanbanBoard', () => {
  it('drag and drop reports copies, the moved card last', () => {
    const onMove = vi.fn()
    render(<Board onMove={onMove} />)
    fireEvent.dragStart(card('Code'))
    fireEvent.dragOver(column('Doing'), { clientY: -5 })
    fireEvent.drop(column('Doing'))
    expect(onMove).toHaveBeenCalledWith({
      card: start[1],
      from: 'todo',
      to: 'doing',
      index: 1,
      changedCards: [{ ...start[1], status: 'doing', priority: 2 }],
    })
    expect(cardNames('Doing')).toEqual(['Test', 'Code'])
    expect(start[1].status).toBe('todo')
  })

  it('keyboard: pick up, move, drop; the focus follows', () => {
    render(<Board />)
    act(() => card('Book').focus())
    press('ArrowDown')
    expect(card('Code')).toHaveFocus()
    press(' ', 'ArrowRight', 'ArrowUp')
    expect(cardNames('Doing')).toEqual(['Code', 'Test'])
    expect(card('Code')).toHaveFocus()
    press(' ')
    expect(cardNames('Doing')).toEqual(['Code', 'Test'])
    expect(cardNames('To do')).toEqual(['Book'])
    expect(card('Code')).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent('Code moved to Doing, position 1.')
    // over the empty column to the next card, Escape puts back
    press(' ', 'ArrowRight', 'Escape')
    expect(cardNames('Done')).toEqual([])
    expect(cardNames('Doing')).toEqual(['Code', 'Test'])
  })

  it('limits: marked, or refused', () => {
    const limited = columns.map((c) => (c.value == 'doing' ? { ...c, limit: 1 } : c))
    const { rerender } = render(<Board columns={limited} />)
    act(() => card('Book').focus())
    press(' ', 'ArrowRight', ' ')
    expect(column('Doing')).toHaveTextContent('2 / 1 cards, over the limit')
    rerender(<Board key='2' columns={limited} limitMode='block' />)
    act(() => card('Book').focus())
    press(' ', 'ArrowRight', ' ')
    // goes over the full column
    expect(cardNames('Doing')).toEqual(['Test'])
    expect(cardNames('Done')).toEqual(['Book'])
  })

  it('menu, canMove, readOnly, own cards and click', () => {
    const onCardClick = vi.fn()
    const { rerender } = render(
      <Board
        canMove={(_c, to) => to != 'done'}
        renderCard={(c: any) => <b>{c.title}!</b>}
        onCardClick={onCardClick}
      />,
    )
    expect(screen.getByText('Book!')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Move Book' }))
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Move to Doing'])
    fireEvent.click(screen.getByRole('menuitem'))
    expect(cardNames('Doing')).toEqual(['Test', 'Book'])
    expect(onCardClick).not.toHaveBeenCalled()
    act(() => card('Test').focus())
    press('Enter')
    expect(onCardClick).toHaveBeenCalledWith(start[2])
    rerender(<Board readOnly />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(card('Test')).toHaveAttribute('draggable', 'false')
  })

  it('the former props still work', () => {
    const updateCard = vi.fn()
    render(
      <KanbanBoard
        cards={start}
        columnField='status'
        columnValues={['todo', 'doing']}
        titleField='title'
        priorityField='priority'
        updateCard={updateCard}
      />,
    )
    act(() => card('Test').focus())
    press(' ', 'ArrowLeft', ' ')
    expect(updateCard.mock.calls.map((c) => [c[0].id, c[0].priority])).toEqual([
      [1, 2],
      [2, 3],
      [3, 1],
    ])
  })
})

describe('DataSourceKanban', () => {
  const field = (name: string, type: string, extra: any = {}) => ({
    name,
    type,
    maxLength: 0,
    summary: '',
    required: false,
    setabilityFlags: 7,
    filterable: 1,
    ...extra,
  })
  const schema = (statusExtra: any = {}): any => ({
    entities: [
      {
        name: 'Task',
        namePlural: 'Tasks',
        primaryKeyIndexName: 'PK',
        indices: [{ name: 'PK', unique: true, memberFieldNames: ['Id'] }],
        fields: [
          field('Id', 'Int32'),
          field('Title', 'String', { identityLabel: true }),
          field('Status', 'Int32', { knownValueRangeName: 'Status', ...statusExtra }),
          field('Hours', 'Decimal'),
        ],
      },
    ],
    relations: [],
    knownValueRanges: [
      {
        name: 'Status',
        knownValues: [
          { valueSerialized: '1', label: 'Open' },
          { valueSerialized: '2', label: 'Done' },
        ],
      },
    ],
  })
  function tasks(extra?: any) {
    const manager = new LocalStoreDataSourceManager(schema(extra), 'kanban-test')
    const source: any = manager.tryGetDataSource('Task')
    source.setAllRecords([
      { id: 1, title: 'Alpha', status: 1, hours: 2.5 },
      { id: 2, title: 'Beta', status: 2, hours: null },
      { id: 3, title: 'Gamma', status: null, hours: 1 },
    ])
    return { manager, source }
  }

  it('columns from the known values, fields on the cards, saves a move', async () => {
    const { manager, source } = tasks()
    const onMoved = vi.fn()
    render(
      <DataSourceKanban
        dataSource={source}
        dataSourceManager={manager}
        columnField='Status'
        cardFields={['Hours']}
        limits={{ 2: 1 }}
        onMoved={onMoved}
      />,
    )
    expect(await screen.findByRole('group', { name: 'Alpha' })).toHaveTextContent(/Hours: 2[.,]5/)
    expect(screen.getAllByRole('region').map((r) => r.querySelector('h3')!.textContent)).toEqual([
      '(empty)',
      'Open',
      'Done',
    ])
    act(() => card('Alpha').focus())
    press(' ', 'ArrowRight', ' ')
    expect(cardNames('Done')).toEqual(['Alpha', 'Beta'])
    await waitFor(() => expect(onMoved).toHaveBeenCalled())
    const stored: any = await source.getRecord({ id: 1 })
    expect(stored).toMatchObject({ title: 'Alpha', status: 2, hours: 2.5 })
    await waitFor(() => expect(cardNames('Done')).toEqual(['Alpha', 'Beta']))
  })

  it('without known values: the occurring values, sorted', async () => {
    const { manager, source } = tasks({ knownValueRangeName: '' })
    source.setAllRecords([3, 10, 2].map((status, id) => ({ id, title: 'T' + id, status })))
    render(
      <DataSourceKanban dataSource={source} dataSourceManager={manager} columnField='Status' />,
    )
    await screen.findByRole('group', { name: 'T0' })
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['2', '3', '10'])
  })

  it('a refused move goes back and shows the message', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { manager, source } = tasks()
    const failing = Object.create(source, {
      entityUpdateMethod: { value: () => Promise.reject(new Error('locked by M. Weber')) },
    })
    render(
      <DataSourceKanban dataSource={failing} dataSourceManager={manager} columnField='Status' />,
    )
    await screen.findByRole('group', { name: 'Alpha' })
    act(() => card('Alpha').focus())
    press(' ', 'ArrowRight', ' ')
    expect(cardNames('Done')).toContain('Alpha')
    await waitFor(() => expect(cardNames('Open')).toEqual(['Alpha']))
    expect(await screen.findByText('locked by M. Weber')).toBeInTheDocument()
  })

  it('a field that cannot be changed makes the board read only; unknown fields are an error', async () => {
    const { manager, source } = tasks({ setabilityFlags: 1 })
    const { rerender } = render(
      <DataSourceKanban dataSource={source} dataSourceManager={manager} columnField='Status' />,
    )
    expect(await screen.findByRole('group', { name: 'Alpha' })).toHaveAttribute(
      'draggable',
      'false',
    )
    rerender(
      <DataSourceKanban dataSource={source} dataSourceManager={manager} columnField='Nope' />,
    )
    expect(await screen.findByText('The field "Nope" does not exist.')).toBeInTheDocument()
  })
})

describe('dashboard model', () => {
  it('keeps the stored order, adds new cards, limits the sizes', () => {
    const stored: any = {
      cards: [
        { id: 'b', width: 99, height: 0 },
        { id: 'gone', width: 3, height: 3 },
        null,
        { id: 'b' },
      ],
    }
    expect(resolveLayout([{ id: 'a', width: 6 }, { id: 'b' }], stored)).toEqual([
      { id: 'b', width: 12, height: 1 },
      { id: 'gone', width: 3, height: 3 },
      { id: 'a', width: 6, height: 3 },
    ])
    expect(resolveLayout([], { cards: 'broken' } as any)).toEqual([])
  })
  it('moves and adapts to the width', () => {
    const items = ['a', 'b', 'c'].map((id) => ({ id, width: 4, height: 1 }))
    const ids = (l: any[]) => l.map((i) => i.id).join('')
    expect(ids(moveItem(items, 'c', 'a'))).toBe('cab')
    expect(ids(moveItem(items, 'a', null))).toBe('bca')
    expect([0, 1200, 700, 300].map(gridColumnsFor)).toEqual([12, 12, 6, 1])
    expect([spanFor(3, 12), spanFor(3, 6), spanFor(9, 6), spanFor(9, 1)]).toEqual([3, 2, 4, 1])
  })
})

describe('Dashboard', () => {
  const cards = [
    { id: 'a', title: 'Alpha', content: 'content a' },
    { id: 'b', title: 'Beta', render: () => 'content b', hideable: false },
    { id: 'c', title: 'Gamma', content: 'content c', defaultHidden: true },
  ]
  const order = () =>
    Array.from(document.querySelectorAll<HTMLElement>('[data-dashboard-card]')).map(
      (e) => e.dataset.dashboardCard,
    )
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

  it('arranges with the keyboard and the menus, stores and resets', () => {
    const { unmount } = render(<Dashboard title='Sales' storageKey='t' cards={cards} />)
    expect(order()).toEqual(['a', 'b'])
    click('Customize')
    act(() => card('Alpha').focus())
    press('ArrowRight')
    expect(order()).toEqual(['b', 'a'])
    expect(card('Alpha')).toHaveFocus()
    fireEvent.keyDown(card('Alpha'), { key: 'ArrowRight', shiftKey: true })
    expect(card('Alpha').style.gridColumn).toBe('span 5')
    click('Add card')
    fireEvent.click(screen.getByRole('menuitem', { name: 'Gamma' }))
    expect(order()).toEqual(['b', 'a', 'c'])
    fireEvent.keyDown(card('Alpha'), { key: 'Delete' })
    fireEvent.keyDown(card('Beta'), { key: 'Delete' })
    expect(order()).toEqual(['b', 'c'])
    click('Options of Beta')
    expect(screen.queryByRole('menuitem', { name: 'Remove' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Taller' }))
    expect(card('Beta').style.gridRow).toBe('span 4')
    unmount()

    render(<Dashboard storageKey='t' cards={cards} />)
    expect(order()).toEqual(['b', 'c'])
    click('Customize')
    click('Reset')
    expect(order()).toEqual(['a', 'b'])
    expect(localStorage.length).toBe(0)
  })

  it('drag and drop; layout from outside', () => {
    const onLayoutChange = vi.fn()
    const layout: DashboardLayout = { cards: [{ id: 'b', width: 6, height: 2 }] }
    render(<Dashboard cards={cards} layout={layout} onLayoutChange={onLayoutChange} editing />)
    expect(order()).toEqual(['b', 'a'])
    fireEvent.dragStart(card('Alpha'))
    fireEvent.dragOver(card('Beta'), { clientX: -1 })
    fireEvent.drop(card('Beta'))
    expect(onLayoutChange.mock.calls[0][0].cards.map((c: any) => c.id)).toEqual(['a', 'b', 'c'])
    // controlled: nothing changes until the layout does
    expect(order()).toEqual(['b', 'a'])
  })

  it('fixed without a place to store; the former Dashboard still works', () => {
    render(<Dashboard cards={cards} />)
    expect(screen.queryByRole('button', { name: 'Customize' })).not.toBeInTheDocument()
    const e = (title: string, row: number) => ({
      title,
      row,
      column: 0,
      render: () => <i>{title}!</i>,
    })
    render(<OldDashboard data={{ title: 'Old', entires: [e('two', 1), e('one', 0)] }} />)
    expect(screen.getByRole('heading', { name: 'Old' })).toBeInTheDocument()
    expect(document.body.textContent).toMatch(/one!.*two!/)
  })
})
