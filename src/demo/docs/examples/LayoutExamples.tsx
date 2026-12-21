import React, { useState } from 'react'
import {
  Icon,
  Button,
  Card,
  Divider,
  EmptyState,
  IconButton,
  MultiPanelLayout,
  PageHeader,
  Skeleton,
  SplitPane,
  Switch,
  Tabs,
  Toolbar,
  ToolbarItem,
} from '../../../index'

const Value: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className='text-sm text-fg-muted'>{children}</span>
)
const StatusBadge: React.FC<{ tone: 'success' | 'warning'; children: React.ReactNode }> = ({
  tone,
  children,
}) => (
  <span
    className={
      tone == 'success'
        ? 'rounded-full bg-success-subtle px-2 py-0.5 text-xs font-medium text-success'
        : 'rounded-full bg-warning-subtle px-2 py-0.5 text-xs font-medium text-warning'
    }
  >
    {children}
  </span>
)
const Box: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className='flex h-full items-center justify-center bg-surface p-3 text-sm text-fg-muted'>
    {children}
  </div>
)

// ================================================================== Card

// #region CardBasic
export const CardBasic = () => (
  <div className='grid w-full grid-cols-2 gap-4'>
    <Card title='Contract P-2026-0042' description='Household insurance · since 01.03.2026'>
      Annual premium 184,20 €, paid monthly.
    </Card>
    <Card>Card without header - only content.</Card>
  </div>
)
// #endregion

// #region CardVariants
export const CardVariants = () => (
  <div className='grid w-full grid-cols-3 gap-4'>
    <Card variant='outlined' title='Outlined' description='Default'>
      Border, flat.
    </Card>
    <Card variant='elevated' title='Elevated'>
      Shadow, e.g. on a coloured background.
    </Card>
    <Card variant='filled' title='Filled'>
      Sunken background, for groups inside a page.
    </Card>
  </div>
)
// #endregion

// #region CardParts
export const CardParts = () => (
  <div className='w-full max-w-md'>
    <Card
      icon={<Icon name='mail' />}
      title='Payslip November'
      description='Sent to 128 employees'
      actions={
        <>
          <IconButton
            size='small'
            variant='subtle'
            label='Download'
            icon={<Icon name='download' />}
          />
          <IconButton size='small' variant='subtle' label='Delete' icon={<Icon name='trash-2' />} />
        </>
      }
      footer={
        <>
          <Button size='small' variant='subtle'>
            Details
          </Button>
          <Button size='small' variant='primary'>
            Send again
          </Button>
        </>
      }
    >
      3 delivery errors - the addresses are missing.
    </Card>
  </div>
)
// #endregion

// #region CardMedia
export const CardMedia = () => (
  <div className='w-72'>
    <Card
      media={
        <div className='flex h-28 items-end gap-1 bg-primary-subtle px-4 pb-3'>
          {[40, 65, 50, 80, 72, 95].map((h, i) => (
            <span
              key={i}
              className='w-6 rounded-t-sm bg-primary'
              style={{ height: h + '%' }}
            ></span>
          ))}
        </div>
      }
      title='Revenue'
      description='+12 % compared to last year'
    />
  </div>
)
// #endregion

// #region CardPadding
export const CardPadding = () => (
  <div className='grid w-full grid-cols-3 gap-4'>
    {(['none', 'compact', 'normal'] as const).map((p) => (
      <Card key={p} padding={p} title={`padding='${p}'`}>
        Body text
      </Card>
    ))}
  </div>
)
// #endregion

// #region CardClickable
export const CardClickable = () => {
  const [plan, setPlan] = useState('team')
  const plans = [
    { id: 'basic', title: 'Basic', text: 'Up to 5 users' },
    { id: 'team', title: 'Team', text: 'Up to 50 users' },
    { id: 'enterprise', title: 'Enterprise', text: 'Unlimited, SSO' },
  ]
  return (
    <div className='grid w-full grid-cols-3 gap-4'>
      {plans.map((p) => (
        <Card key={p.id} title={p.title} onClick={() => setPlan(p.id)} selected={plan == p.id}>
          {p.text}
        </Card>
      ))}
      <Card title='Legacy (not available)' onClick={() => {}} disabled>
        Disabled
      </Card>
    </div>
  )
}
// #endregion

// #region CardCollapsible
export const CardCollapsible = () => (
  <div className='flex w-full max-w-md flex-col gap-3'>
    <Card collapsible title='Bank account' description='DE12 5001 0517 0648 4898 90'>
      Account holder Anna Müller, Sparkasse Musterstadt.
    </Card>
    <Card collapsible defaultCollapsed title='Tax data' description='Collapsed by default'>
      Tax class 1, church tax no.
    </Card>
  </div>
)
// #endregion

// #region CardKpis
export const CardKpis = () => (
  <div className='grid w-full grid-cols-4 gap-3'>
    {[
      ['Open invoices', '42', '+3 today'],
      ['Overdue', '7', '12.400 €'],
      ['Paid (month)', '318', '98 %'],
      ['Disputes', '1', 'since 3 days'],
    ].map(([label, value, note]) => (
      <Card key={label} padding='compact'>
        <div className='text-xs text-fg-muted'>{label}</div>
        <div className='text-2xl font-semibold tabular-nums'>{value}</div>
        <div className='text-xs text-fg-muted'>{note}</div>
      </Card>
    ))}
  </div>
)
// #endregion

// ================================================================== Toolbar

const tableCommands: ToolbarItem[] = [
  { id: 'new', label: 'New', icon: <Icon name='plus' />, variant: 'primary', priority: 'high' },
  { id: 'edit', label: 'Edit', icon: <Icon name='pencil' /> },
  { id: 'copy', label: 'Copy', icon: <Icon name='copy' /> },
  { id: 'delete', label: 'Delete', icon: <Icon name='trash-2' />, danger: true },
  { id: 'sep1', type: 'separator', label: '' },
  { id: 'export', label: 'Export', icon: <Icon name='download' />, priority: 'low' },
  { id: 'mail', label: 'Send by mail', icon: <Icon name='mail' />, priority: 'low' },
]

// #region ToolbarBasic
export const ToolbarBasic = () => {
  const [last, setLast] = useState('')
  return (
    <div className='flex w-full flex-col gap-2'>
      <Toolbar
        aria-label='Contracts'
        items={tableCommands.map((i) => ({ ...i, onClick: () => setLast(i.label) }))}
      />
      <Value>clicked: {last}</Value>
    </div>
  )
}
// #endregion

// #region ToolbarIconOnly
export const ToolbarIconOnly = () => (
  <Toolbar
    aria-label='Text'
    items={[
      { id: 'save', label: 'Save', icon: <Icon name='save' />, iconOnly: true },
      { id: 'copy', label: 'Copy', icon: <Icon name='copy' />, iconOnly: true },
      { id: 's', type: 'separator', label: '' },
      { id: 'search', label: 'Search', icon: <Icon name='search' />, iconOnly: true },
      { id: 'filter', label: 'Filter', icon: <Icon name='funnel' />, iconOnly: true },
      {
        id: 'settings',
        label: 'Settings',
        icon: <Icon name='settings' />,
        iconOnly: true,
        disabled: true,
      },
    ]}
  />
)
// #endregion

// #region ToolbarToggles
export const ToolbarToggles = () => {
  const [view, setView] = useState('list')
  const [filter, setFilter] = useState(true)
  return (
    <Toolbar
      aria-label='View'
      items={[
        {
          id: 'list',
          label: 'List',
          type: 'toggle',
          pressed: view == 'list',
          onClick: () => setView('list'),
        },
        {
          id: 'cards',
          label: 'Cards',
          type: 'toggle',
          pressed: view == 'cards',
          onClick: () => setView('cards'),
        },
        { id: 's', type: 'separator', label: '' },
        {
          id: 'filter',
          label: 'Filter',
          icon: <Icon name='funnel' />,
          iconOnly: true,
          type: 'toggle',
          pressed: filter,
          onClick: () => setFilter(!filter),
        },
      ]}
    />
  )
}
// #endregion

// #region ToolbarEnd
export const ToolbarEnd = () => (
  <div className='w-full'>
    <Toolbar
      aria-label='Employees'
      variant='bordered'
      items={tableCommands.slice(0, 4)}
      endItems={[
        { id: 'search', label: 'Search', icon: <Icon name='search' />, iconOnly: true },
        { id: 'settings', label: 'Settings', icon: <Icon name='settings' />, iconOnly: true },
      ]}
    />
  </div>
)
// #endregion

// #region ToolbarCustom
export const ToolbarCustom = () => {
  const [onlyMine, setOnlyMine] = useState(false)
  return (
    <Toolbar
      aria-label='Tasks'
      items={[
        { id: 'new', label: 'New task', icon: <Icon name='plus' />, variant: 'primary' },
        { id: 's', type: 'separator', label: '' },
        {
          id: 'mine',
          type: 'custom',
          label: 'Only mine',
          render: () => (
            <Switch size='small' checked={onlyMine} onChange={setOnlyMine} label='Only mine' />
          ),
        },
      ]}
    />
  )
}
// #endregion

// #region ToolbarOverflow
export const ToolbarOverflow = () => {
  const [width, setWidth] = useState(360)
  return (
    <div className='flex w-full flex-col gap-3'>
      <div className='flex items-center gap-2'>
        {[640, 360, 220].map((w) => (
          <Button
            key={w}
            size='small'
            variant={w == width ? 'primary' : 'secondary'}
            onClick={() => setWidth(w)}
          >
            {w}px
          </Button>
        ))}
      </div>
      <div className='rounded-panel border border-dashed border-border p-1' style={{ width }}>
        <Toolbar aria-label='Contracts' items={tableCommands} />
      </div>
      <Value>"low" items move first, "high" ones never; separators disappear with them.</Value>
    </div>
  )
}
// #endregion

// #region ToolbarSizes
export const ToolbarSizes = () => (
  <div className='flex flex-col gap-3'>
    {(['small', 'medium', 'large'] as const).map((s) => (
      <Toolbar key={s} size={s} aria-label={s} overflow={false} items={tableCommands.slice(0, 3)} />
    ))}
  </div>
)
// #endregion

// ================================================================== Divider

// #region DividerExample
export const DividerExample = () => (
  <div className='flex w-full flex-col'>
    <span className='text-sm'>Above</span>
    <Divider />
    <span className='text-sm'>Below - dashed:</span>
    <Divider variant='dashed' />
    <Divider label='or' />
    <Divider label='Bank account' labelPosition='start' />
    <div className='flex items-center'>
      <Button size='small' variant='subtle'>
        Edit
      </Button>
      <Divider orientation='vertical' spacing='small' />
      <Button size='small' variant='subtle'>
        Copy
      </Button>
      <Divider orientation='vertical' spacing='small' />
      <Button size='small' variant='subtle'>
        Delete
      </Button>
    </div>
  </div>
)
// #endregion

// #region DividerSpacing
export const DividerSpacing = () => (
  <div className='grid w-full grid-cols-4 gap-4'>
    {(['none', 'small', 'medium', 'large'] as const).map((s) => (
      <div key={s} className='flex flex-col rounded-control bg-surface-sunken p-2 text-xs'>
        <span>spacing='{s}'</span>
        <Divider spacing={s} />
        <span>text</span>
      </div>
    ))}
  </div>
)
// #endregion

// ================================================================== PageHeader

// #region PageHeaderFull
export const PageHeaderFull = () => (
  <div className='w-full overflow-hidden rounded-panel border border-border'>
    <PageHeader
      breadcrumb={[
        { label: 'Human resources', onClick: () => {} },
        { label: 'Employees', onClick: () => {} },
        { label: 'Anna Müller' },
      ]}
      title='Anna Müller'
      status={<StatusBadge tone='success'>Active</StatusBadge>}
      description='Senior accountant · Finance'
      meta={
        <>
          <span>Personnel no. 4711</span>
          <span>Since 01.04.2019</span>
          <span>Munich</span>
        </>
      }
      actions={
        <>
          <Button variant='subtle' icon={<Icon name='mail' />}>
            Message
          </Button>
          <Button variant='primary' icon={<Icon name='pencil' />}>
            Edit
          </Button>
        </>
      }
    />
  </div>
)
// #endregion

// #region PageHeaderTabs
export const PageHeaderTabs = () => (
  <div className='w-full overflow-hidden rounded-panel border border-border'>
    <PageHeader
      title='Contract P-2026-0042'
      onBack={() => {}}
      status={<StatusBadge tone='warning'>Draft</StatusBadge>}
    >
      <Tabs
        aria-label='Contract'
        items={[
          { id: 'data', label: 'Data' },
          { id: 'parties', label: 'Parties', badge: 3 },
          { id: 'docs', label: 'Documents' },
        ]}
      />
    </PageHeader>
  </div>
)
// #endregion

// #region PageHeaderSizes
export const PageHeaderSizes = () => (
  <div className='flex w-full flex-col gap-3'>
    {(['small', 'medium', 'large'] as const).map((s) => (
      <div key={s} className='overflow-hidden rounded-panel border border-border'>
        <PageHeader
          size={s}
          headingLevel={2}
          icon={<Icon name='settings' />}
          title={`size='${s}'`}
          description='Title, description and actions'
          actions={<Button size={s == 'large' ? 'medium' : 'small'}>Action</Button>}
        />
      </div>
    ))}
  </div>
)
// #endregion

// #region PageHeaderSticky
export const PageHeaderSticky = () => (
  <div className='h-56 w-full overflow-auto rounded-panel border border-border'>
    <PageHeader
      sticky
      title='Invoices'
      description='Scroll the list - the header stays'
      actions={<Button size='small'>New</Button>}
    />
    <ul className='m-0 p-4 text-sm'>
      {Array.from({ length: 30 }, (_, i) => (
        <li key={i}>Invoice 2026-{String(i + 1).padStart(4, '0')}</li>
      ))}
    </ul>
  </div>
)
// #endregion

// #region PageHeaderPlain
export const PageHeaderPlain = () => (
  <div className='w-full'>
    <PageHeader
      divider={false}
      size='small'
      headingLevel={2}
      title='Without divider'
      description='e.g. inside a card'
    />
  </div>
)
// #endregion

// ================================================================== SplitPane

// #region SplitHorizontal
export const SplitHorizontal = () => (
  <div className='h-56 w-full overflow-hidden rounded-panel border border-border'>
    <SplitPane defaultSize='35%' minSize={120}>
      <Box>Customer list</Box>
      <Box>Customer details</Box>
    </SplitPane>
  </div>
)
// #endregion

// #region SplitVertical
export const SplitVertical = () => (
  <div className='h-72 w-full overflow-hidden rounded-panel border border-border'>
    <SplitPane orientation='vertical' defaultSize={150} minSize={60}>
      <Box>Invoices</Box>
      <Box>Positions of the selected invoice</Box>
    </SplitPane>
  </div>
)
// #endregion

// #region SplitEnd
export const SplitEnd = () => (
  <div className='h-56 w-full overflow-hidden rounded-panel border border-border'>
    <SplitPane primary='end' defaultSize={220} minSize={160} maxSize='60%'>
      <Box>Main content</Box>
      <Box>Properties (fixed width on the right)</Box>
    </SplitPane>
  </div>
)
// #endregion

// #region SplitCollapsible
export const SplitCollapsible = () => {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <div className='flex w-full flex-col gap-2'>
      <div className='flex items-center gap-2'>
        <Button size='small' onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? 'Show filters' : 'Hide filters'}
        </Button>
        <Value>Enter or double-click on the separator collapses too.</Value>
      </div>
      <div className='h-56 overflow-hidden rounded-panel border border-border'>
        <SplitPane
          collapsible
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          collapsedLabel='Filters'
          defaultSize={220}
        >
          <Box>Filters</Box>
          <Box>Results</Box>
        </SplitPane>
      </div>
    </div>
  )
}
// #endregion

// #region SplitStored
export const SplitStored = () => {
  const [px, setPx] = useState<number | null>(null)
  return (
    <div className='flex w-full flex-col gap-2'>
      <div className='h-48 overflow-hidden rounded-panel border border-border'>
        <SplitPane
          storageKey='docs.split.example'
          collapsible
          defaultSize='40%'
          onSizeChange={setPx}
        >
          <Box>Resize me and reload the page</Box>
          <Box>The size stays</Box>
        </SplitPane>
      </div>
      <Value>onSizeChange: {px ?? '-'} px</Value>
    </div>
  )
}
// #endregion

// #region SplitNested
export const SplitNested = () => (
  <div className='h-72 w-full overflow-hidden rounded-panel border border-border'>
    <SplitPane defaultSize={180} minSize={120}>
      <Box>Navigation</Box>
      <SplitPane primary='end' orientation='vertical' defaultSize={100} minSize={60}>
        <Box>Editor</Box>
        <Box>Console</Box>
      </SplitPane>
    </SplitPane>
  </div>
)
// #endregion

// #region SplitDisabled
export const SplitDisabled = () => (
  <div className='h-40 w-full overflow-hidden rounded-panel border border-border'>
    <SplitPane disabled defaultSize='50%'>
      <Box>Fixed</Box>
      <Box>Fixed</Box>
    </SplitPane>
  </div>
)
// #endregion

// ================================================================== EmptyState

// #region EmptyKinds
export const EmptyKinds = () => (
  <div className='grid w-full grid-cols-3 gap-3'>
    <EmptyState
      bordered
      size='small'
      kind='empty'
      title='No contracts yet'
      description='Create the first one.'
      actions={
        <Button size='small' variant='primary' icon={<Icon name='plus' />}>
          New contract
        </Button>
      }
    />
    <EmptyState
      bordered
      size='small'
      kind='search'
      title='No results'
      description='Check the filter.'
      actions={<Button size='small'>Reset filter</Button>}
    />
    <EmptyState
      bordered
      size='small'
      kind='error'
      title='Could not load'
      description='The server did not answer.'
      actions={<Button size='small'>Retry</Button>}
    />
    <EmptyState
      bordered
      size='small'
      kind='noAccess'
      title='No permission'
      description='Ask your administrator.'
    />
    <EmptyState bordered size='small' kind='done' title='All done' description='No open tasks.' />
    <EmptyState
      bordered
      size='small'
      icon={<Icon name='mail' />}
      title='Own icon'
      description='icon replaces the kind icon.'
    />
  </div>
)
// #endregion

// #region EmptySizes
export const EmptySizes = () => (
  <div className='grid w-full grid-cols-3 items-start gap-3'>
    {(['small', 'medium', 'large'] as const).map((s) => (
      <EmptyState
        key={s}
        bordered
        size={s}
        kind='search'
        title={`size='${s}'`}
        description='No matching invoices.'
      />
    ))}
  </div>
)
// #endregion

// #region EmptyInCard
export const EmptyInCard = () => (
  <div className='w-full max-w-md'>
    <Card
      title='Attachments'
      actions={<IconButton size='small' variant='subtle' label='Add' icon={<Icon name='plus' />} />}
    >
      <EmptyState size='small' title='No attachments' description='Drop files here or use +.' />
    </Card>
  </div>
)
// #endregion

// ================================================================== Skeleton

// #region SkeletonVariants
export const SkeletonVariants = () => (
  <div className='grid w-full grid-cols-3 items-start gap-6'>
    <div className='flex flex-col gap-1'>
      <Value>variant='text', lines=3</Value>
      <Skeleton lines={3} />
    </div>
    <div className='flex flex-col gap-1'>
      <Value>variant='rect'</Value>
      <Skeleton variant='rect' height={72} />
    </div>
    <div className='flex flex-col gap-1'>
      <Value>variant='circle'</Value>
      <Skeleton variant='circle' width={48} />
    </div>
  </div>
)
// #endregion

// #region SkeletonComposed
export const SkeletonComposed = () => {
  const [loading, setLoading] = useState(true)
  return (
    <div className='flex w-full max-w-md flex-col gap-2'>
      <Switch checked={loading} onChange={setLoading} label='Loading' />
      <div aria-busy={loading} className='rounded-panel border border-border p-4'>
        {loading ? (
          <div className='flex items-start gap-3'>
            <Skeleton variant='circle' width={40} />
            <div className='flex grow flex-col gap-2'>
              <Skeleton width='40%' height='1rem' />
              <Skeleton lines={2} />
            </div>
          </div>
        ) : (
          <div className='flex items-start gap-3'>
            <span className='flex h-10 w-10 items-center justify-center rounded-full bg-primary-subtle text-primary-text'>
              AM
            </span>
            <div className='flex flex-col'>
              <span className='font-semibold'>Anna Müller</span>
              <span className='text-sm text-fg-muted'>
                Senior accountant, Finance. Works in Munich since 2019.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
// #endregion

// #region SkeletonTable
export const SkeletonTable = () => (
  <div
    aria-busy='true'
    className='flex w-full flex-col gap-3 rounded-panel border border-border p-3'
  >
    {Array.from({ length: 5 }, (_, r) => (
      <div key={r} className='grid grid-cols-4 gap-4'>
        {Array.from({ length: 4 }, (_, c) => (
          <Skeleton key={c} width={c == 0 ? '80%' : '60%'} />
        ))}
      </div>
    ))}
  </div>
)
// #endregion

// #region SkeletonStatic
export const SkeletonStatic = () => (
  <div className='w-64'>
    <Skeleton lines={2} animated={false} />
  </div>
)
// #endregion

// ================================================================== MultiPanelLayout

const structurePanel = {
  title: 'Structure',
  icon: <Icon name='settings' />,
  content: <Box>Structure tree</Box>,
}
const searchPanel = {
  title: 'Search',
  icon: <Icon name='search' />,
  content: <Box>Search panel</Box>,
}
const filterPanel = {
  title: 'Filter',
  icon: <Icon name='funnel' />,
  content: <Box>Filter panel</Box>,
}

// #region MplArrow
export const MplArrow = () => (
  <div className='h-64 w-full overflow-hidden rounded-panel border border-border'>
    <MultiPanelLayout
      storageKey='docs.mpl.arrow'
      initialLeftPanelContent={<Box>Left panel</Box>}
      initialRightPanelContent={<Box>Right panel</Box>}
      mainContent={<Box>Main content - arrows collapse the side panels</Box>}
    />
  </div>
)
// #endregion

// #region MplSmallBar
export const MplSmallBar = () => (
  <div className='h-64 w-full overflow-hidden rounded-panel border border-border'>
    <MultiPanelLayout
      storageKey='docs.mpl.bar'
      leftCollapsedMode='smallBar'
      rightCollapsedMode='smallBar'
      initialLeftPanelContent={<Box>Left panel</Box>}
      initialRightPanelContent={<Box>Right panel</Box>}
      mainContent={<Box>Collapsed panels leave a small bar</Box>}
    />
  </div>
)
// #endregion

// #region MplTabs
export const MplTabs = () => (
  <div className='h-72 w-full overflow-hidden rounded-panel border border-border'>
    <MultiPanelLayout
      storageKey='docs.mpl.tabs'
      leftCollapsedMode='smallTabs'
      rightCollapsedMode='smallTabs'
      initialLeftPanelContent={[structurePanel, searchPanel]}
      initialRightPanelContent={[filterPanel]}
      mainContent={
        <Box>
          Panel tabs: click switches, click on the active one hides; drag or right-click moves a
          panel
        </Box>
      }
    />
  </div>
)
// #endregion

// #region MplExternal
export const MplExternal = () => {
  const [left, setLeft] = useState(true)
  const [right, setRight] = useState(false)
  return (
    <div className='flex w-full flex-col gap-2'>
      <div className='flex gap-4'>
        <Switch checked={left} onChange={setLeft} label='Left panel' />
        <Switch checked={right} onChange={setRight} label='Right panel' />
      </div>
      <div className='h-56 overflow-hidden rounded-panel border border-border'>
        <MultiPanelLayout
          storageKey='docs.mpl.external'
          leftCollapsedMode='none'
          rightCollapsedMode='none'
          leftVisible={left}
          rightVisible={right}
          setLeftVisible={setLeft}
          setRightVisible={setRight}
          initialLeftPanelContent={<Box>Left</Box>}
          initialRightPanelContent={<Box>Right</Box>}
          mainContent={<Box>Visibility controlled from outside</Box>}
        />
      </div>
    </div>
  )
}
// #endregion

// #region MplTopBottom
export const MplTopBottom = () => (
  <div className='h-80 w-full overflow-hidden rounded-panel border border-border'>
    <MultiPanelLayout
      storageKey='docs.mpl.topbottom'
      topPanelContent={<Box>Top panel (e.g. filter bar)</Box>}
      bottomPanelContent={<Box>Bottom panel (e.g. log)</Box>}
      initialLeftPanelContent={<Box>Left</Box>}
      mainContent={<Box>Main content</Box>}
    />
  </div>
)
// #endregion
