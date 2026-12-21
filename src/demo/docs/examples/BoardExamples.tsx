import React, { useState } from 'react'
import {
  Button,
  Dashboard,
  DashboardCard,
  DashboardLayout,
  DataSourceChart,
  DataSourceKanban,
  DataSourceTable,
  KanbanBoard,
  KanbanMove,
  StatTile,
} from '../../../index'
import { useDemoDatabase } from './BindingExamples'

interface Task {
  id: number
  title: string
  status: string
  priority: number
  assignee: string
  due: string
}
const task = (id: number, title: string, status: string, priority: number, assignee: string) => ({
  id,
  title,
  status,
  priority,
  assignee,
  due: `2026-0${(id % 6) + 1}-1${id % 9}`,
})
const initialTasks: Task[] = [
  task(1, 'Import the contracts of 2025', 'todo', 1, 'Weber'),
  task(2, 'Check the bank details', 'todo', 2, 'Koch'),
  task(3, 'Letter to the customers', 'todo', 3, 'Weber'),
  task(4, 'Approve the invoices', 'doing', 1, 'Meyer'),
  task(5, 'Correct the addresses', 'doing', 2, 'Koch'),
  task(6, 'Close the quarter', 'done', 1, 'Meyer'),
]

/** the caller holds the cards */
function useTasks() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const save = (move: KanbanMove<Task>) =>
    setTasks((all) => all.map((t) => move.changedCards.find((c) => c.id == t.id) ?? t))
  return { tasks, save }
}

// ================================================================== KanbanBoard

// #region KanbanBasic
export const KanbanBasic = () => {
  // const [tasks, setTasks] = useState(initialTasks)
  // const save = (move) =>
  //   setTasks((all) => all.map((t) => move.changedCards.find((c) => c.id == t.id) ?? t))
  const { tasks, save } = useTasks()
  return (
    <div className='h-80'>
      <KanbanBoard
        aria-label='Tasks'
        cards={tasks}
        columnField='status'
        titleField='title'
        priorityField='priority'
        columns={[
          { value: 'todo', title: 'To do' },
          { value: 'doing', title: 'Doing' },
          { value: 'done', title: 'Done' },
        ]}
        onMove={save}
      />
    </div>
  )
}
// #endregion

// #region KanbanCards
export const KanbanCards = () => {
  const { tasks, save } = useTasks()
  const [opened, setOpened] = useState<string>('')
  return (
    <div className='flex flex-col gap-3'>
      <div className='h-96'>
        <KanbanBoard
          aria-label='Tasks with own cards'
          cards={tasks}
          columnField='status'
          titleField='title'
          priorityField='priority'
          columns={[
            { value: 'todo', title: 'To do', color: 'var(--us-primary)' },
            { value: 'doing', title: 'Doing', color: 'var(--us-warning)' },
            {
              value: 'done',
              title: 'Done',
              color: 'var(--us-success)',
              description: 'Last 30 days',
            },
          ]}
          renderCard={(t) => (
            <div className='flex flex-col gap-1'>
              <span className='font-medium'>{t.title}</span>
              <span className='flex justify-between text-xs text-fg-muted'>
                <span>{t.assignee}</span>
                <span>{new Date(t.due).toLocaleDateString()}</span>
              </span>
            </div>
          )}
          onCardClick={(t) => setOpened(t.title)}
          onMove={save}
        />
      </div>
      <span className='text-sm text-fg-muted'>Opened: {opened || '-'}</span>
    </div>
  )
}
// #endregion

// #region KanbanLimits
export const KanbanLimits = () => {
  const { tasks, save } = useTasks()
  const [block, setBlock] = useState(false)
  return (
    <div className='flex flex-col items-start gap-3'>
      <Button size='small' aria-pressed={block} onClick={() => setBlock((b) => !b)}>
        limitMode='{block ? 'block' : 'warn'}'
      </Button>
      <div className='h-80 w-full'>
        <KanbanBoard
          aria-label='Tasks with a limit'
          cards={tasks}
          columnField='status'
          titleField='title'
          priorityField='priority'
          limitMode={block ? 'block' : 'warn'}
          columns={[
            { value: 'todo', title: 'To do' },
            { value: 'doing', title: 'Doing', limit: 2 },
            { value: 'done', title: 'Done' },
          ]}
          onMove={save}
        />
      </div>
    </div>
  )
}
// #endregion

// #region KanbanRules
export const KanbanRules = () => {
  const { tasks, save } = useTasks()
  return (
    <div className='h-80'>
      <KanbanBoard
        aria-label='Tasks with rules'
        cards={tasks}
        columnField='status'
        titleField='title'
        columns={[
          { value: 'todo', title: 'To do' },
          { value: 'doing', title: 'Doing' },
          { value: 'done', title: 'Done' },
        ]}
        // done is final, nothing skips "Doing"
        canMove={(t, to) => t.status != 'done' && !(t.status == 'todo' && to == 'done')}
        // no "Move to ..." menu on the cards
        moveMenu={false}
        onMove={save}
      />
    </div>
  )
}
// #endregion

// #region KanbanReadOnly
export const KanbanReadOnly = () => (
  <div className='h-72'>
    <KanbanBoard
      aria-label='Tasks, read only'
      cards={initialTasks}
      columnField='status'
      titleField='title'
      columnValues={['todo', 'doing', 'done', 'archived']}
      readOnly
      emptyText='Nothing here'
    />
  </div>
)
// #endregion

// #region KanbanLoading
export const KanbanLoading = () => (
  <div className='h-48'>
    <KanbanBoard
      aria-label='Loading tasks'
      cards={[]}
      columnField='status'
      columnValues={['todo', 'doing', 'done']}
      loading
    />
  </div>
)
// #endregion

// ================================================================== DataSourceKanban

// #region KanbanSource
export const KanbanSource = () => {
  const db = useDemoDatabase()
  return (
    <div className='h-[28rem]'>
      <DataSourceKanban
        dataSource={db.tryGetDataSource('Customer')}
        dataSourceManager={db}
        columnField='Segment'
        cardFields={['City', 'CountryId', 'Revenue']}
      />
    </div>
  )
}
// #endregion

// #region KanbanLookup
export const KanbanLookup = () => {
  const db = useDemoDatabase()
  const [last, setLast] = useState('')
  return (
    <div className='flex flex-col gap-2'>
      <div className='h-96'>
        <DataSourceKanban
          dataSource={db.tryGetDataSource('Customer')}
          dataSourceManager={db}
          columnField='CountryId'
          maxRecords={20}
          renderCard={(_customer, text) => (
            <>
              <div className='font-medium'>{text('Name')}</div>
              <div className='text-xs text-fg-muted'>{text('Segment')}</div>
            </>
          )}
          onMoved={(m) => setLast(m.card.name)}
        />
      </div>
      <span className='text-sm text-fg-muted'>Last saved: {last || '-'}</span>
    </div>
  )
}
// #endregion

// #region KanbanSourceColumns
export const KanbanSourceColumns = () => {
  const db = useDemoDatabase()
  return (
    <div className='h-96'>
      <DataSourceKanban
        dataSource={db.tryGetDataSource('Customer')}
        dataSourceManager={db}
        columnField='Active'
        columns={[
          { value: true, title: 'Active customers', color: 'var(--us-success)' },
          { value: false, title: 'Former customers' },
        ]}
        limits={{ false: 5 }}
        filter={{
          matchAll: true,
          negate: false,
          predicates: [{ fieldName: 'City', operator: '==', valueSerialized: '"Munich"' }],
          subTree: [],
        }}
      />
    </div>
  )
}
// #endregion

// ================================================================== Dashboard

// #region DashboardBasic
export const DashboardBasic = () => {
  const db = useDemoDatabase()
  const customers = db.tryGetDataSource('Customer')
  const cards: DashboardCard[] = [
    {
      id: 'customers',
      title: 'Customers',
      width: 3,
      height: 2,
      frame: false,
      content: (
        <StatTile className='h-full' label='Customers' value={64} trend={[40, 48, 51, 57, 64]} />
      ),
    },
    {
      id: 'revenue',
      title: 'Revenue by segment',
      width: 9,
      height: 4,
      content: (
        <DataSourceChart
          dataSource={customers}
          dataSourceManager={db}
          groupBy='Segment'
          value='sum(Revenue)'
          height='100%'
        />
      ),
    },
    {
      id: 'list',
      title: 'Newest customers',
      description: 'By the date of the first order',
      width: 12,
      height: 4,
      render: () => (
        <DataSourceTable
          aria-label='Newest customers'
          dataSource={customers}
          dataSourceManager={db}
          include={['Name', 'City', 'CustomerSince']}
          defaultSorting={[{ key: 'CustomerSince', descending: true }]}
          defaultPageSize={5}
        />
      ),
    },
    {
      id: 'countries',
      title: 'Customers by country',
      width: 6,
      height: 4,
      minWidth: 4,
      minHeight: 3,
      defaultHidden: true,
      content: (
        <DataSourceChart
          dataSource={customers}
          dataSourceManager={db}
          groupBy='CountryId'
          orientation='horizontal'
          height='100%'
        />
      ),
    },
  ]
  return <Dashboard title='Sales' storageKey='docs-sales' cards={cards} />
}
// #endregion

const plain = (id: string, title: string, width: number, height = 1): DashboardCard => ({
  id,
  title,
  width,
  height,
  content: <span className='text-fg-muted'>Starts with {width} of 12 columns</span>,
})
const smallCards: DashboardCard[] = [
  plain('one', 'One', 4),
  plain('two', 'Two', 4),
  { ...plain('three', 'Three', 4), hideable: false },
]

// #region DashboardLayoutOutside
export const DashboardLayoutOutside = () => {
  // e.g. from the user settings of the backend
  const [layout, setLayout] = useState<DashboardLayout | null>(null)
  return (
    <div className='flex flex-col gap-3'>
      <Dashboard
        title='Layout from outside'
        cards={smallCards}
        rowHeight={112}
        layout={layout}
        onLayoutChange={setLayout}
      />
      <pre className='m-0 overflow-auto rounded-control bg-surface-sunken p-2 text-xs'>
        {JSON.stringify(layout)}
      </pre>
    </div>
  )
}
// #endregion

// #region DashboardFixed
export const DashboardFixed = () => (
  <Dashboard
    title='Fixed'
    description='No storageKey and no onLayoutChange: users cannot change it.'
    actions={<Button size='small'>Refresh</Button>}
    rowHeight={112}
    gap={8}
    cards={[plain('wide', 'Wide', 8), plain('small', 'Small', 4), plain('half', 'Half', 6)]}
  />
)
// #endregion

// #region DashboardEditing
export const DashboardEditing = () => {
  const [editing, setEditing] = useState(true)
  return (
    <Dashboard
      title='Customizing'
      rowHeight={112}
      cards={smallCards}
      customizable
      editing={editing}
      onEditingChange={setEditing}
    />
  )
}
// #endregion
