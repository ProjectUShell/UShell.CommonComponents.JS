import { ModuleDemoDescription } from './ModuleDemo'

/* The examples are module descriptions: what stands here can be copied to a module.json. */

const crmLayout = {
  entityLayouts: [
    {
      entityName: 'Customer',
      displayLabel: 'Client',
      displayLabelPlural: 'Clients',
      identityLabelPattern: '{Name} ({City})',
      tableFields: ['Name', 'City', 'Active'],
      fieldLayouts: [
        { fieldName: 'CountryId', displayLabel: 'Country' },
        { fieldName: 'Active', displayLabel: 'Active client' },
      ],
      partitions: [
        { name: 'General', type: 'group', fields: ['Name', 'Active'] },
        { name: 'Address', type: 'group', fields: ['City', 'CountryId'] },
      ],
      dislpayRemainingFields: false,
    },
  ],
}

/** one use case with these parameters */
const single = (widgetClass: string, parameters: any): ModuleDemoDescription => ({
  usecases: [
    {
      usecaseKey: `crm.${widgetClass}`,
      title: 'Customers',
      widgetClass,
      unitOfWorkDefaults: { entityName: 'Customer', ...parameters },
    },
  ],
})

// ---------------------------------------------------------------- overview
export const doubleClickOpensTab: ModuleDemoDescription = {
  usecases: [
    {
      usecaseKey: 'crm.customers',
      title: 'Customers',
      widgetClass: 'table',
      unitOfWorkDefaults: {
        entityName: 'Customer',
        events: { recordOpened: 'crm.open-customer', newRecord: 'crm.new-customer' },
      },
    },
    {
      usecaseKey: 'crm.customer',
      title: 'Customer {recordLabel}',
      widgetClass: 'form',
      unitOfWorkDefaults: { entityName: 'Customer' },
    },
  ],
  commands: [
    {
      uniqueCommandKey: 'crm.open-customer',
      commandType: 'start-usecase',
      menuFolder: '',
      targetWorkspaceKey: 'crm.workspace',
      targetUsecaseKey: 'crm.customer',
      initUnitOfWork: {
        mapDynamic: [
          { use: 'commandArgs://key', for: 'recordKey' },
          { use: 'commandArgs://label', for: 'recordLabel' },
        ],
      },
    },
    {
      uniqueCommandKey: 'crm.new-customer',
      commandType: 'start-usecase',
      menuFolder: '',
      targetWorkspaceKey: 'crm.workspace',
      targetUsecaseKey: 'crm.customer',
      initUnitOfWork: { mapDynamic: [{ use: 'commandArgs://values', for: 'defaultValues' }] },
    },
  ],
}

export const commandForSelection: ModuleDemoDescription = {
  usecases: [
    {
      usecaseKey: 'crm.customers',
      title: 'Customers',
      widgetClass: 'table',
      unitOfWorkDefaults: { entityName: 'Customer', selectionMode: 'single' },
    },
    {
      usecaseKey: 'crm.orders',
      title: 'Orders',
      widgetClass: 'table',
      unitOfWorkDefaults: { entityName: 'Order', hiddenFields: ['CustomerId'] },
    },
  ],
  commands: [
    {
      uniqueCommandKey: 'crm.orders-of-customer',
      commandType: 'start-usecase',
      label: 'Orders of the customer',
      menuFolder: '',
      menuOwnerUsecaseKey: 'crm.customers',
      targetWorkspaceKey: 'crm.workspace',
      targetUsecaseKey: 'crm.orders',
      initUnitOfWork: {
        mapDynamic: [{ use: 'unitOfWork://selectedKeys.0', for: 'fixedValues.CustomerId' }],
      },
    },
  ],
}

export const missingParameter: ModuleDemoDescription = {
  usecases: [
    {
      usecaseKey: 'crm.customers',
      title: 'Customers',
      widgetClass: 'table',
      unitOfWorkDefaults: { pageSize: '20' },
    },
  ],
}

// ---------------------------------------------------------------- table
export const tableBasic = single('table', {})
export const tableLayout = single('table', { layoutDescription: crmLayout })
export const tableTitle = single('table', { title: 'All customers' })
export const tableFields = single('table', { fields: ['City', 'Name'] })
export const tableHiddenFields = single('table', { hiddenFields: ['Id', 'Active'] })
export const tableFixedValues = single('table', { fixedValues: { CountryId: 1 } })
export const tableFilter = single('table', {
  filter: {
    matchAll: true,
    negate: false,
    predicates: [{ fieldName: 'City', operator: '|*', valueSerialized: '"M"' }],
    subTree: [],
  },
})
export const tableDefaultValues = single('table', { defaultValues: { City: 'Rome', Active: true } })
export const tableSorting = single('table', { sorting: [{ key: 'City', descending: true }] })
export const tablePaging = single('table', { pageSize: 3, pageSizes: [3, 5, 10] })
export const tableDensityCompact = single('table', { density: 'compact' })
export const tableDensityNormal = single('table', { density: 'normal' })
export const tableDensityComfortable = single('table', { density: 'comfortable' })
export const tableSelectSingle = single('table', {
  selectionMode: 'single',
  events: { selectionChanged: 'crm.customer-selected' },
})
export const tableSelectMultiple = single('table', {
  selectionMode: 'multiple',
  events: { selectionChanged: 'crm.customers-selected' },
})
export const tableMassEdit = single('table', { selectionMode: 'multiple', massEdit: true })
export const tableNoSearch = single('table', { showSearch: false })
export const tableAdvancedFilter = single('table', { advancedFilter: true })
export const tableSavedFilters = single('table', { advancedFilter: true, savedFilters: true })
export const tableNoDialog = single('table', { editInDialog: false })
export const tableNoNew = single('table', { allowNew: false })
export const tableNoDelete = single('table', { allowDelete: false })
export const tableReadOnly = single('table', { readOnly: true })

// ---------------------------------------------------------------- form
const form = (parameters: any) => single('form', { recordKey: 2, ...parameters })
export const formBasic = form({})
export const formNew = single('form', { defaultValues: { City: 'Rome', Active: true } })
export const formNoRecord = single('form', { allowNew: false })
export const formNotFound = form({ recordKey: 4711 })
export const formTitle = form({ title: 'Master data' })
export const formCards = form({ layoutDescription: crmLayout, sectionsAs: 'cards' })
export const formTabs = form({ layoutDescription: crmLayout, sectionsAs: 'tabs' })
export const formAccordion = form({ layoutDescription: crmLayout, sectionsAs: 'accordion' })
export const formPlain = form({ layoutDescription: crmLayout, sectionsAs: 'plain' })
export const formOneColumn = form({ columns: 1 })
export const formTwoColumns = form({ columns: 2 })
export const formThreeColumns = form({ columns: 3 })
export const formLabelsLeft = form({ labelPosition: 'left', columns: 1 })
export const formToolbarBottom = form({ toolbar: 'bottom' })
export const formDelete = form({ allowDelete: true })
export const formReadOnly = form({ readOnly: true })
export const formEvents = form({ events: { saved: 'crm.customer-saved' } })
export const formLinks = form({ events: { recordOpened: { Country: 'crm.open-country' } } })

// ---------------------------------------------------------------- guifad
export const guifadBasic = single('guifad', {})
export const guifadRecordKey = single('guifad', { recordKey: 3 })
export const guifadLayout = single('guifad', { layoutDescription: crmLayout })
export const guifadPageSizes = single('guifad', { pageSizes: [5, 25] })
export const guifadLabelsLeft = single('guifad', { recordKey: 3, labelPosition: 'left' })
export const guifadOpensTab: ModuleDemoDescription = {
  usecases: [
    {
      usecaseKey: 'crm.guifad',
      title: 'Customers',
      widgetClass: 'guifad',
      unitOfWorkDefaults: {
        entityName: 'Customer',
        events: { recordOpened: { Customer: 'crm.open-customer', Order: 'crm.open-order' } },
      },
    },
    {
      usecaseKey: 'crm.customer',
      title: 'Customer {recordLabel}',
      widgetClass: 'form',
      unitOfWorkDefaults: { entityName: 'Customer' },
    },
    {
      usecaseKey: 'crm.order',
      title: 'Order {recordLabel}',
      widgetClass: 'guifad',
      unitOfWorkDefaults: { entityName: 'Order' },
    },
  ],
  commands: ['customer', 'order'].map((name) => ({
    uniqueCommandKey: `crm.open-${name}`,
    commandType: 'start-usecase',
    menuFolder: '',
    targetWorkspaceKey: 'crm.workspace',
    targetUsecaseKey: `crm.${name}`,
    initUnitOfWork: {
      mapDynamic: [
        { use: 'commandArgs://key', for: 'recordKey' },
        { use: 'commandArgs://label', for: 'recordLabel' },
      ],
    },
  })),
}

// ---------------------------------------------------------------- list with detail
const orders = {
  title: 'Orders',
  widgetClass: 'table',
  keyField: 'CustomerId',
  unitOfWorkDefaults: { entityName: 'Order', fields: ['Number', 'OrderDate', 'Total'] },
}
const listDetail = (parameters: any) =>
  single('list-detail', { recordKey: 2, fields: ['Name', 'City'], ...parameters })
export const listDetailBasic = single('list-detail', { fields: ['Name', 'City'] })
export const listDetailTabs = listDetail({
  details: [{ title: 'Data', widgetClass: 'form' }, orders],
})
export const listDetailOrders = listDetail({ details: [orders] })
export const listDetailBelow = listDetail({ arrangement: 'below', details: [orders] })
export const listDetailSize = listDetail({ listSize: 60 })
export const listDetailLayout = listDetail({ fields: undefined, layoutDescription: crmLayout })
export const listDetailFixedValues = listDetail({
  recordKey: undefined,
  fixedValues: { CountryId: 1 },
})
export const listDetailNoSearch = listDetail({ showSearch: false, allowNew: false })
export const listDetailReadOnly = listDetail({ readOnly: true })
export const listDetailOpensTab: ModuleDemoDescription = {
  usecases: [
    {
      usecaseKey: 'crm.customers',
      title: 'Customers',
      widgetClass: 'list-detail',
      unitOfWorkDefaults: {
        entityName: 'Customer',
        fields: ['Name', 'City'],
        details: [orders],
        events: { recordOpened: 'crm.open-customer' },
      },
    },
    doubleClickOpensTab.usecases[1],
  ],
  commands: [doubleClickOpensTab.commands![0]],
}

// ---------------------------------------------------------------- board
const board = (parameters: any): ModuleDemoDescription => ({
  database: 'segments',
  ...single('kanban', { columnField: 'Segment', maxRecords: 20, ...parameters }),
})
export const kanbanBasic = board({})
export const kanbanLookup = board({ columnField: 'CountryId' })
export const kanbanColumns = board({
  columns: [
    { value: 2, title: 'Growing', color: 'var(--us-success)' },
    { value: 1, limit: 3 },
  ],
})
export const kanbanLimits = board({ limits: { '1': 3 } })
export const kanbanBlock = board({ limits: { '1': 3 }, limitMode: 'block' })
export const kanbanTitleField = board({ titleField: 'City' })
export const kanbanCardFields = board({ cardFields: ['City', 'Revenue'] })
export const kanbanFixedValues = board({ fixedValues: { CountryId: 1 } })
export const kanbanFilter = board({
  filter: {
    matchAll: true,
    negate: false,
    predicates: [{ fieldName: 'Revenue', operator: '>', valueSerialized: '150000' }],
    subTree: [],
  },
})
export const kanbanTitle = board({ title: 'Customers by segment' })
export const kanbanNoSearch = board({ showSearch: false, allowNew: false })
export const kanbanNoMenu = board({ moveMenu: false })
export const kanbanReadOnly = board({ readOnly: true })
export const kanbanEvents = board({
  events: { recordOpened: 'crm.open-customer', moved: 'crm.customer-moved' },
})

// ---------------------------------------------------------------- calendar
const absences = (widgetClass: string, parameters: any): ModuleDemoDescription => ({
  database: 'absences',
  ...single(widgetClass, {
    entityName: 'Absence',
    startField: 'From',
    endField: 'To',
    categoryField: 'Kind',
    ...parameters,
  }),
})
const calendar = (parameters: any) => absences('calendar', parameters)
export const calendarBasic = calendar({ endField: undefined, categoryField: undefined })
export const calendarEnd = calendar({ categoryField: undefined })
export const calendarCategories = calendar({})
export const calendarTexts = calendar({
  titleField: 'EmployeeId',
  descriptionFields: ['Title', 'Remark'],
})
export const calendarNoLegend = calendar({ legend: false })
export const calendarWeek = calendar({ view: 'week', hours: { from: 7, to: 19 } })
export const calendarWorkingHours = calendar({
  view: 'week',
  hours: { from: 6, to: 20 },
  workingHours: { from: 8, to: 17 },
  snapMinutes: 30,
})
export const calendarDay = calendar({ view: 'day', views: ['day', 'week'] })
export const calendarAgenda = calendar({ views: ['agenda'] })
export const calendarWeekdays = calendar({ weekends: false })
export const calendarWeekStart = calendar({ weekStart: 0, weekNumbers: false })
export const calendarAllDay = calendar({ allDay: true })
export const calendarFixedValues = calendar({
  fixedValues: { EmployeeId: 1 },
  defaultValues: { Title: 'Vacation', Kind: 1 },
})
export const calendarReadOnly = calendar({ readOnly: true })
export const calendarEvents = calendar({
  events: { recordOpened: 'hr.open-absence', newRecord: 'hr.new-absence', changed: 'hr.changed' },
})

// ---------------------------------------------------------------- timeline
const timeline = (parameters: any) =>
  absences('timeline', { rowField: 'EmployeeId', ...parameters })
export const timelineBasic = timeline({ categoryField: undefined })
export const timelineCategories = timeline({})
export const timelineGroups = timeline({ rowGroupField: 'Team' })
export const timelineDescription = timeline({ rowDescriptionField: 'Team' })
export const timelineRowHeader = timeline({ rowHeader: 'Employee', rowHeaderWidth: 140 })
export const timelineKnownValues = timeline({ rowField: 'Kind', titleField: 'EmployeeId' })
export const timelineUsedRows = timeline({ onlyUsedRows: true, zoom: 'week' })
export const timelineConflicts = timeline({ markConflicts: true })
export const timelineZoomWeek = timeline({ zoom: 'week' })
export const timelineZoomQuarter = timeline({ zoom: 'quarter' })
export const timelineZoomYear = timeline({ zoom: 'year' })
export const timelineOneZoom = timeline({ zooms: ['month'] })
export const timelineSameRow = timeline({ canChangeRow: false })
export const timelineReadOnly = timeline({ readOnly: true })
export const timelineEvents = timeline({
  events: { recordOpened: 'hr.open-absence', newRecord: 'hr.new-absence', changed: 'hr.changed' },
})

// ---------------------------------------------------------------- chart
const euro = {
  type: 'currency',
  currency: 'EUR',
  formatOptions: { maximumFractionDigits: 0 },
}
const chart = (parameters: any): ModuleDemoDescription => ({
  database: 'segments',
  ...single('chart', { groupBy: 'Segment', ...parameters }),
})
const orderChart = (parameters: any): ModuleDemoDescription => ({
  database: 'sales',
  ...single('chart', { entityName: 'Order', groupBy: 'month(OrderDate)', ...parameters }),
})
export const chartBasic = chart({})
export const chartHorizontal = chart({
  groupBy: 'CountryId',
  value: 'sum(Revenue)',
  sortBy: '^sum(Revenue)',
  orientation: 'horizontal',
  valueLabels: true,
  valueAxis: false,
  format: euro,
})
export const chartLimit = chart({ groupBy: 'City', sortBy: '^count(1)', limit: 3 })
export const chartSplit = chart({ groupBy: 'CountryId', splitBy: 'Segment' })
export const chartSideBySide = chart({
  groupBy: 'CountryId',
  splitBy: 'Segment',
  sideBySide: true,
})
export const chartValues = chart({
  value: ['min(Revenue)', 'avg(Revenue)', 'max(Revenue)'],
  format: euro,
})
export const chartLine = orderChart({ type: 'line', value: 'sum(Total)', format: euro })
export const chartQuarter = orderChart({ groupBy: 'quarter(OrderDate)' })
export const chartSmooth = orderChart({ type: 'line', curve: 'smooth', dots: true })
export const chartStep = orderChart({ type: 'line', curve: 'step' })
export const chartReference = orderChart({
  type: 'line',
  value: 'sum(Total)',
  format: euro,
  referenceLines: [{ value: 14000, label: 'Target' }],
})
export const chartArea = orderChart({ type: 'area', value: 'sum(Total)', format: euro })
export const chartPie = chart({ type: 'pie', groupBy: 'City', maxSlices: 5 })
export const chartDonut = chart({ type: 'donut', value: 'sum(Revenue)', format: euro })
export const chartTexts = chart({ title: 'Customers', description: 'Number per segment' })
export const chartPlain = chart({ categoryAxis: true, valueAxis: false, tableToggle: false })
export const chartNoLegend = chart({ groupBy: 'CountryId', splitBy: 'Segment', legend: false })
export const chartFixedValues = chart({ fixedValues: { CountryId: 1 } })
export const chartFilter = chart({
  filter: {
    matchAll: true,
    negate: false,
    predicates: [{ fieldName: 'Revenue', operator: '>', valueSerialized: '150000' }],
    subTree: [],
  },
})
export const chartNoRecords = chart({ showRecords: false })

/** a click opens a table with the records behind the bar */
const openOrders = {
  usecases: [
    {
      usecaseKey: 'crm.orders',
      title: 'Orders {origin}',
      widgetClass: 'table',
      unitOfWorkDefaults: { entityName: 'Order' },
    },
  ],
  commands: [
    {
      uniqueCommandKey: 'crm.show-orders',
      commandType: 'start-usecase',
      targetUsecaseKey: 'crm.orders',
      initUnitOfWork: {
        mapDynamic: [
          { use: 'commandArgs://filter', for: 'filter' },
          { use: 'commandArgs://label', for: 'origin' },
        ],
      },
    },
  ],
}
export const chartEvents: ModuleDemoDescription = {
  database: 'sales',
  usecases: [
    ...orderChart({ events: { recordsOpened: 'crm.show-orders' } }).usecases,
    ...openOrders.usecases,
  ],
  commands: openOrders.commands,
}

// ---------------------------------------------------------------- figure
const figure = (parameters: any): ModuleDemoDescription => ({
  database: 'sales',
  ...single('figure', { entityName: 'Order', ...parameters }),
})
const turnover = { title: 'Turnover', value: 'sum(Total)', dateField: 'OrderDate', format: euro }
export const figureBasic = figure({})
export const figureSum = figure({ title: 'Turnover', value: 'sum(Total)', format: euro })
export const figurePeriod = figure(turnover)
export const figureQuarter = figure({ ...turnover, period: 'quarter', trendPeriods: 4 })
export const figureCurrent = figure({ ...turnover, shownPeriod: 'current' })
export const figureNoTrend = figure({ ...turnover, trendPeriods: 0 })
export const figureDown = figure({ ...turnover, title: 'Costs', goodDirection: 'down' })
export const figureNeutral = figure({ ...turnover, goodDirection: 'neutral' })
export const figureExact = figure({ ...turnover, compact: false })
export const figureIcon = figure({ title: 'Orders', icon: 'package' })
export const figureNoRecords = figure({ showRecords: false })
export const figureEvents: ModuleDemoDescription = {
  database: 'sales',
  usecases: [
    ...figure({ ...turnover, events: { recordsOpened: 'crm.show-orders' } }).usecases,
    ...openOrders.usecases,
  ],
  commands: openOrders.commands,
}

// ---------------------------------------------------------------- dashboard
const cards: any[] = [
  {
    id: 'turnover',
    title: 'Turnover',
    widgetClass: 'figure',
    unitOfWorkDefaults: {
      entityName: 'Order',
      value: 'sum(Total)',
      dateField: 'OrderDate',
      format: euro,
    },
  },
  {
    id: 'orders',
    title: 'Orders',
    widgetClass: 'figure',
    unitOfWorkDefaults: { entityName: 'Order', dateField: 'OrderDate' },
  },
  {
    id: 'customers',
    title: 'Customers',
    widgetClass: 'figure',
    unitOfWorkDefaults: { entityName: 'Customer' },
  },
  {
    id: 'per-month',
    title: 'Turnover per month',
    widgetClass: 'chart',
    width: 7,
    unitOfWorkDefaults: {
      entityName: 'Order',
      type: 'line',
      groupBy: 'month(OrderDate)',
      value: 'sum(Total)',
      format: euro,
    },
  },
  {
    id: 'latest',
    title: 'Latest orders',
    widgetClass: 'table',
    width: 5,
    unitOfWorkDefaults: {
      entityName: 'Order',
      fields: ['Number', 'CustomerId', 'Total'],
      sorting: [{ key: 'OrderDate', descending: true }],
      pageSize: 5,
      showSearch: false,
      readOnly: true,
    },
  },
]
const dashboard = (parameters: any): ModuleDemoDescription => ({
  database: 'sales',
  usecases: [
    {
      usecaseKey: 'crm.dashboard',
      title: 'Overview',
      widgetClass: 'dashboard',
      unitOfWorkDefaults: { cards, ...parameters },
    },
  ],
})
export const dashboardBasic = dashboard({})
export const dashboardTexts = dashboard({ title: 'Sales', description: 'Figures of last month' })
export const dashboardFixedValues = dashboard({
  title: 'Customer 1',
  fixedValues: { CustomerId: 1 },
})
export const dashboardHidden = dashboard({
  cards: cards.map((c) =>
    c.id == 'customers' ? { ...c, defaultHidden: true } : { ...c, hideable: c.id != 'turnover' },
  ),
})
export const dashboardFrame = dashboard({
  cards: [
    {
      ...cards[3],
      title: 'Per month',
      description: 'All customers',
      icon: 'chart-line',
      minWidth: 4,
      minHeight: 3,
    },
    { ...cards[4], frame: false },
  ],
})
export const dashboardDense = dashboard({ rowHeight: 60, gap: 8 })
export const dashboardFixed = dashboard({ customizable: false, refreshButton: false })
export const dashboardRefresh = dashboard({ refreshMinutes: 5 })
export const dashboardEvents: ModuleDemoDescription = {
  database: 'sales',
  usecases: [
    ...dashboard({
      cards: cards.map((c) => ({
        ...c,
        unitOfWorkDefaults:
          c.id == 'per-month'
            ? { ...c.unitOfWorkDefaults, events: { recordsOpened: 'crm.show-orders' } }
            : c.unitOfWorkDefaults,
      })),
    }).usecases,
    ...openOrders.usecases,
  ],
  commands: openOrders.commands,
}

// ---------------------------------------------------------------- reports
const reports = (parameters: any): ModuleDemoDescription => ({
  database: 'sales',
  ...single('reports', { entityName: 'Order', storageKey: 'docs', ...parameters }),
})
const givenReports = [
  {
    name: 'Turnover per month',
    type: 'Line',
    groupBy: ['month(OrderDate)'],
    reportValues: ['sum(Total)'],
  },
  {
    name: 'Best customers',
    folder: 'Customers',
    type: 'Bar',
    groupBy: ['CustomerId'],
    reportValues: ['sum(Total)'],
    sortedBy: '^sum(Total)',
    limit: 5,
  },
]
export const reportsBasic = reports({})
export const reportsGiven = reports({ reports: givenReports })
export const reportsStart = reports({ reports: givenReports, report: 'Best customers' })
export const reportsFixedValues = reports({
  title: 'Orders of customer 1',
  fixedValues: { CustomerId: 1 },
  reports: givenReports,
  report: 'Turnover per month',
})
export const reportsStorage = reports({ storageKey: 'docs-second-list' })

// ---------------------------------------------------------------- assistant
const staffLayout = {
  entityLayouts: [
    {
      entityName: 'Employee',
      displayLabel: 'Employee',
      identityLabelPattern: '{FirstName} {LastName}',
      fieldLayouts: [
        { fieldName: 'CountryId', displayLabel: 'Country' },
        { fieldName: 'WorkPermit', displayLabel: 'Number of the permit' },
        { fieldName: 'Salary', valueFormat: 'currency', currency: 'EUR' },
        { fieldName: 'ValidFrom', displayLabel: 'Starts on', showTimePortion: false },
        { fieldName: 'Iban', displayLabel: 'IBAN', valueFormat: 'iban' },
      ],
    },
  ],
}
const staffSteps = [
  { title: 'Person', fields: ['FirstName', 'LastName', 'CountryId'] },
  { title: 'Work permit', fields: ['WorkPermit'], when: { CountryId: 3 } },
  { title: 'Contract', fields: ['Salary', 'ValidFrom'] },
  { title: 'Bank account', fields: ['Iban'], optional: true },
  { title: 'Check', summary: true },
]
const wizard = (parameters: any): ModuleDemoDescription => ({
  database: 'staff',
  usecases: [
    {
      usecaseKey: 'hr.hire',
      title: 'New employee',
      widgetClass: 'wizard',
      unitOfWorkDefaults: {
        entityName: 'Employee',
        layoutDescription: staffLayout,
        steps: staffSteps,
        ...parameters,
      },
    },
  ],
})
export const wizardBasic = wizard({})
export const wizardSections = wizard({
  steps: undefined,
  layoutDescription: {
    entityLayouts: [
      {
        ...staffLayout.entityLayouts[0],
        partitions: [
          { name: 'Person', type: 'group', fields: ['FirstName', 'LastName', 'CountryId'] },
          { name: 'Contract', type: 'group', fields: ['WorkPermit', 'Salary', 'ValidFrom'] },
        ],
      },
    ],
  },
})
export const wizardStepTexts = wizard({
  steps: [
    {
      title: 'Person',
      icon: 'user',
      description: 'As written in the passport.',
      fields: ['FirstName', 'LastName', 'CountryId', 'WorkPermit'],
    },
    { title: 'Contract', icon: 'file-text', fields: ['Salary', 'ValidFrom'] },
    { title: 'Check', icon: 'check', summary: true },
  ],
})
export const wizardDefaults = wizard({ defaultValues: { CountryId: 3, Salary: 3500 } })
export const wizardEdit = wizard({ recordKey: 1, navigation: 'free' })
export const wizardVertical = wizard({ orientation: 'vertical' })
export const wizardLabelsLeft = wizard({ labelPosition: 'left', columns: 1 })
export const wizardColumns1 = wizard({ columns: 1 })
export const wizardColumns2 = wizard({ columns: 2 })
export const wizardColumns3 = wizard({ columns: 3 })
export const wizardTexts = wizard({
  title: 'Hire somebody',
  finishLabel: 'Hire',
  finishedText: 'The payroll office gets a message.',
})
export const wizardCommands: ModuleDemoDescription = {
  database: 'staff',
  usecases: [
    {
      usecaseKey: 'hr.employees',
      title: 'Employees',
      widgetClass: 'table',
      unitOfWorkDefaults: {
        entityName: 'Employee',
        layoutDescription: staffLayout,
        events: { newRecord: 'hr.start-hire' },
      },
    },
    {
      usecaseKey: 'hr.hire',
      title: 'New employee',
      widgetClass: 'wizard',
      unitOfWorkDefaults: {
        entityName: 'Employee',
        layoutDescription: staffLayout,
        steps: staffSteps,
        closeAfterSave: true,
        events: { saved: 'hr.open-employee' },
      },
    },
    {
      usecaseKey: 'hr.employee',
      title: '{recordLabel}',
      widgetClass: 'form',
      unitOfWorkDefaults: { entityName: 'Employee', layoutDescription: staffLayout },
    },
  ],
  commands: [
    {
      uniqueCommandKey: 'hr.start-hire',
      commandType: 'start-usecase',
      targetUsecaseKey: 'hr.hire',
      initUnitOfWork: { mapDynamic: [{ use: 'commandArgs://values', for: 'defaultValues' }] },
    },
    {
      uniqueCommandKey: 'hr.open-employee',
      commandType: 'start-usecase',
      targetUsecaseKey: 'hr.employee',
      initUnitOfWork: {
        mapDynamic: [
          { use: 'commandArgs://key', for: 'recordKey' },
          { use: 'commandArgs://label', for: 'recordLabel' },
        ],
      },
    },
  ],
}

// ---------------------------------------------------------------- import
const importRows =
  'Last name;E-Mail;Salary;Start;Bank\n' +
  'Miller;miller@example.com;4.500,00;01.04.2026;First Bank\n' +
  'Smith;smith@example.com;3.100,00;15.04.2026;SECOXX22\n' +
  'Brown;brown@example.com;2.900,00;01.05.2026;Unknown Bank\n'
const importer = (parameters: any, sampleRows = importRows): ModuleDemoDescription => ({
  database: 'import',
  sampleRows,
  usecases: [
    {
      usecaseKey: 'hr.import',
      title: 'Import',
      widgetClass: 'import',
      unitOfWorkDefaults: { entityName: 'Employee', ...parameters },
    },
  ],
})
export const importBasic = importer({})
export const importUpdate = importer({ allowUpdate: true, existing: 'update' })
export const importKeys = importer({ allowUpdate: true, keyFields: ['LastName', 'Email'] })
export const importColumns = importer(
  { columnNames: [{ field: 'LastName', names: ['Employee', 'Mitarbeiter'] }] },
  'Mitarbeiter;E-Mail\nGreen;green@example.com\nWhite;white@example.com\n',
)
export const importFields = importer({ fields: ['LastName', 'Email'] })
export const importHidden = importer({ hiddenFields: ['Salary'] })
export const importFixed = importer({
  title: 'Staff of the First Bank',
  fixedValues: { BankId: 1 },
})
export const importLayout = importer({
  layoutDescription: {
    entityLayouts: [
      {
        entityName: 'Employee',
        fieldLayouts: [
          { fieldName: 'LastName', displayLabel: 'Surname' },
          { fieldName: 'Start', displayLabel: 'Starts on', showTimePortion: false },
        ],
      },
    ],
  },
})
export const importWarn = importer({ warnRows: 2 })
export const importEvents = importer({ events: { imported: 'hr.imported' } })

// ---------------------------------------------------------------- documents
const documentLayout = {
  entityLayouts: [
    {
      entityName: 'PersonDocument',
      fieldLayouts: [
        {
          fieldName: 'Category',
          dropdownStaticEntries: {
            Contract: 'Contract',
            Identity: 'Identity card',
            Other: 'Other',
          },
        },
      ],
    },
  ],
}
const documents = (parameters: any): ModuleDemoDescription => ({
  database: 'files',
  usecases: [
    {
      usecaseKey: 'hr.documents',
      title: 'Documents',
      widgetClass: 'documents',
      unitOfWorkDefaults: {
        entityName: 'PersonDocument',
        fileService: 'docs.files',
        fixedValues: { PersonId: 1 },
        layoutDescription: documentLayout,
        ...parameters,
      },
    },
  ],
})
export const documentsBasic = documents({})
export const documentsDetail: ModuleDemoDescription = {
  database: 'files',
  usecases: [
    {
      usecaseKey: 'hr.people',
      title: 'People',
      widgetClass: 'list-detail',
      unitOfWorkDefaults: {
        entityName: 'Person',
        details: [
          {
            title: 'Documents',
            widgetClass: 'documents',
            keyField: 'PersonId',
            unitOfWorkDefaults: {
              entityName: 'PersonDocument',
              fileService: 'docs.files',
              layoutDescription: documentLayout,
            },
          },
          { title: 'Data', widgetClass: 'form' },
        ],
      },
    },
  ],
}
export const documentsCategory = documents({
  title: 'Contracts',
  fixedValues: { PersonId: 1, Category: 'Contract' },
})
export const documentsAll = documents({ fixedValues: undefined })
export const documentsFilter = documents({
  filter: {
    matchAll: true,
    predicates: [{ fieldName: 'Category', operator: '!=', valueSerialized: '"Contract"' }],
  },
})
export const documentsFieldNames = documents({
  documentFields: { name: 'FileName', key: 'FileKey', size: 'FileSize', modified: 'UploadedAt' },
})
export const documentsTiles = documents({ view: 'tiles' })
export const documentsPanel = documents({ preview: 'panel' })
export const documentsNoPreview = documents({ preview: 'none' })
export const documentsPlain = documents({ showSearch: false, showViewSwitch: false })
export const documentsRules = documents({ accept: '.pdf,image/*', maxSizeMb: 5, maxFiles: 6 })
export const documentsRename = documents({ duplicates: 'rename' })
export const documentsAllow = documents({ duplicates: 'allow' })
export const documentsPaste = documents({ pasteAnywhere: true })
export const documentsReadOnly = documents({ readOnly: true })

// ---------------------------------------------------------------- file explorer
const files = (parameters: any): ModuleDemoDescription => ({
  database: 'files',
  usecases: [
    {
      usecaseKey: 'office.files',
      title: 'Files',
      widgetClass: 'files',
      unitOfWorkDefaults: {
        fileService: 'docs.files',
        directory: '/shared',
        rootLabel: 'Shared files',
        ...parameters,
      },
    },
  ],
})
export const filesBasic = files({})
export const filesRoot = files({ directory: undefined, rootLabel: undefined })
export const filesFolder = files({ folder: '/2026/invoices' })
export const filesTiles = files({ title: 'Pictures', folder: '/images', view: 'tiles' })
export const filesPanel = files({ preview: 'panel' })
export const filesNoPreview = files({ preview: 'none' })
export const filesPlain = files({ showSearch: false, showViewSwitch: false })
export const filesRules = files({ accept: '.pdf,.txt', maxSizeMb: 10 })
export const filesReadOnly = files({ readOnly: true })

// ---------------------------------------------------------------- text
const messageCommand = {
  uniqueCommandKey: 'crm.new-customer',
  commandType: 'start-usecase',
  targetUsecaseKey: 'crm.customer',
  initUnitOfWork: { mapDynamic: [{ use: 'commandArgs://name', for: 'defaultValues.Name' }] },
}
const customerForm = {
  usecaseKey: 'crm.customer',
  title: 'New customer',
  widgetClass: 'form',
  unitOfWorkDefaults: { entityName: 'Customer' },
}
const content = (widgetClass: string, parameters: any): ModuleDemoDescription => ({
  usecases: [
    { usecaseKey: 'crm.start', title: 'Start', widgetClass, unitOfWorkDefaults: parameters },
  ],
})
const helpText = [
  '# Welcome',
  '',
  'The sales department works with **customers** and their *orders*.',
  '',
  '## Discounts',
  '',
  '| Turnover | Discount |',
  '|---------:|---------:|',
  '| 1,000 | 2 % |',
  '| 5,000 | 3 % |',
  '',
  '## Every morning',
  '',
  '1. Look at the open orders',
  '2. Call the customers of yesterday',
]
export const textBasic = content('text', { text: helpText })
export const textOneText = content('text', { text: '**One text**\n\n- with\n- line breaks' })
export const textFile = content('text', { url: 'help/start.md' })
export const textContents = content('text', { text: helpText, showContents: true })
export const textFull = content('text', {
  title: 'Terms',
  width: 'full',
  text: 'Our terms apply to all orders. '.repeat(14),
})
export const textCommands: ModuleDemoDescription = {
  usecases: [
    {
      usecaseKey: 'crm.start',
      title: 'Start',
      widgetClass: 'text',
      unitOfWorkDefaults: {
        text: [
          'Start with a [new customer](command:crm.new-customer).',
          '',
          'Values are possible: [customer "Test"](command:crm.new-customer?name=Test).',
        ],
      },
    },
    customerForm,
  ],
  commands: [messageCommand],
}

// ---------------------------------------------------------------- web page
export const webPageBasic = content('web-page', { url: 'help/page.html' })
export const webPageToolbar = content('web-page', {
  title: 'Another application',
  url: 'help/page.html',
  showToolbar: true,
})
export const webPagePermissions = content('web-page', {
  url: 'help/page.html',
  permissions: ['forms'],
})
export const webPageValues: ModuleDemoDescription = {
  usecases: [
    {
      usecaseKey: 'crm.customers',
      title: 'Customers',
      widgetClass: 'table',
      unitOfWorkDefaults: {
        entityName: 'Customer',
        events: { recordOpened: 'crm.show-in-other-application' },
      },
    },
    {
      usecaseKey: 'crm.customer-page',
      title: '{recordLabel}',
      widgetClass: 'web-page',
      unitOfWorkDefaults: { url: 'help/page.html?customer={recordKey}' },
    },
  ],
  commands: [
    {
      uniqueCommandKey: 'crm.show-in-other-application',
      commandType: 'start-usecase',
      targetUsecaseKey: 'crm.customer-page',
      initUnitOfWork: {
        mapDynamic: [
          { use: 'commandArgs://key', for: 'recordKey' },
          { use: 'commandArgs://label', for: 'recordLabel' },
        ],
      },
    },
  ],
}

// ---------------------------------------------------------------- start page
const tiles = [
  {
    title: 'New customer',
    description: 'Address and contact',
    icon: 'user-plus',
    command: 'crm.new-customer',
  },
  { title: 'Orders', description: 'Search and edit', icon: 'file-text', command: 'crm.orders' },
  { title: 'Reports', icon: 'chart-bar', command: 'crm.reports' },
  { title: 'Handbook', description: 'New browser tab', icon: 'globe', url: 'help/start.md' },
]
const startPage = (parameters: any): ModuleDemoDescription => ({
  usecases: [
    {
      usecaseKey: 'crm.start',
      title: 'Start',
      widgetClass: 'start-page',
      unitOfWorkDefaults: { tiles, ...parameters },
    },
    customerForm,
  ],
  commands: [messageCommand],
})
export const startPageBasic = startPage({})
export const startPageTexts = startPage({
  title: 'Good to see you',
  description: 'Choose what you want to do.',
})
export const startPageGroups = startPage({
  tiles: tiles.map((t, i) => ({ ...t, group: i < 2 ? 'Every day' : 'Now and then' })),
})
const countTiles = [
  {
    title: 'Active customers',
    icon: 'users',
    command: 'crm.show-records',
    entityName: 'Customer',
    fixedValues: { Active: true },
  },
  {
    title: 'Large orders',
    description: 'From 500',
    icon: 'file-text',
    command: 'crm.show-records',
    entityName: 'Order',
    filter: {
      matchAll: true,
      predicates: [{ fieldName: 'Total', operator: '>=', valueSerialized: '500' }],
    },
  },
]
export const startPageCounts: ModuleDemoDescription = {
  usecases: [
    {
      usecaseKey: 'crm.start',
      title: 'Start',
      widgetClass: 'start-page',
      unitOfWorkDefaults: { tiles: countTiles },
    },
    {
      usecaseKey: 'crm.records',
      title: '{origin}',
      widgetClass: 'table',
      unitOfWorkDefaults: {},
    },
  ],
  commands: [
    {
      uniqueCommandKey: 'crm.show-records',
      commandType: 'start-usecase',
      targetUsecaseKey: 'crm.records',
      initUnitOfWork: {
        mapDynamic: [
          { use: 'commandArgs://entityName', for: 'entityName' },
          { use: 'commandArgs://filter', for: 'filter' },
          { use: 'commandArgs://label', for: 'origin' },
        ],
      },
    },
  ],
}
export const startPageSmall = startPage({ size: 'small' })
export const startPageLarge = startPage({ size: 'large' })
export const startPageDashboard: ModuleDemoDescription = content('dashboard', {
  customizable: false,
  refreshButton: false,
  cards: [
    {
      id: 'news',
      title: 'News',
      widgetClass: 'text',
      width: 6,
      unitOfWorkDefaults: { text: '**Monday:** inventory\n\n**Tuesday:** new prices' },
    },
    {
      id: 'tiles',
      title: 'Start',
      widgetClass: 'start-page',
      width: 6,
      unitOfWorkDefaults: { size: 'small', tiles },
    },
  ],
})

// PORTFOLIO CHOOSER: the index comes as data address, a real host delivers PortfolioIndex.json
const portfolioIndex = (entries: any[]): string =>
  'data:application/json,' + encodeURIComponent(JSON.stringify(entries))
const portfolios = [
  { label: 'U-Shell Demo', portfolioUrl: 'default.portfolio.json' },
  { label: 'Sales', portfolioUrl: 'sales.portfolio.json', tags: { Area: 'Sales', Stage: 'Live' } },
  {
    label: 'Sales (test)',
    portfolioUrl: 'sales-test.portfolio.json',
    tags: { Area: 'Sales', Stage: 'Test' },
  },
  {
    label: 'Warehouse',
    portfolioUrl: 'warehouse.portfolio.json',
    tags: { Area: 'Logistics', Stage: 'Live' },
  },
  {
    label: 'Warehouse (test)',
    portfolioUrl: 'warehouse-test.portfolio.json',
    tags: { Area: 'Logistics', Stage: 'Test' },
  },
  {
    label: 'Accounting',
    portfolioUrl: 'accounting.portfolio.json',
    tags: { Area: 'Finance', Stage: 'Live' },
  },
  {
    label: 'Controlling',
    portfolioUrl: 'controlling.portfolio.json',
    tags: { Area: 'Finance', Stage: 'Live' },
  },
]
const portfolioChooser = (parameters: any): ModuleDemoDescription => ({
  usecases: [
    {
      usecaseKey: 'shell.portfolios',
      title: 'Portfolios',
      widgetClass: 'portfolio-chooser',
      unitOfWorkDefaults: parameters,
    },
  ],
})
export const portfolioChooserBasic = portfolioChooser({
  indexUrl: portfolioIndex(portfolios.slice(0, 4).map(({ tags, ...p }) => p)),
})
export const portfolioChooserTags = portfolioChooser({ indexUrl: portfolioIndex(portfolios) })
export const portfolioChooserFilterTags = portfolioChooser({
  indexUrl: portfolioIndex(portfolios),
  filterTags: ['Stage'],
})
export const portfolioChooserSearch = portfolioChooser({
  indexUrl: portfolioIndex(portfolios),
  searchFrom: 3,
})
export const portfolioChooserNoSearch = portfolioChooser({
  indexUrl: portfolioIndex(portfolios),
  searchFrom: 100,
})
export const portfolioChooserDescriptions = portfolioChooser({
  indexUrl: portfolioIndex([
    {
      label: 'Sales',
      portfolioUrl: 'sales.portfolio.json',
      icon: 'chart-bar',
      description: 'Customers, offers and orders',
    },
    {
      label: 'Warehouse',
      portfolioUrl: 'warehouse.portfolio.json',
      icon: 'package',
      description: 'Stock, deliveries and inventory',
    },
    {
      label: 'Accounting',
      portfolioUrl: 'accounting.portfolio.json',
      icon: 'calculator',
      description: 'Invoices and payments',
    },
  ]),
})
export const portfolioChooserTexts = portfolioChooser({
  title: 'Where do you want to work?',
  description: 'Each portfolio is an application of its own. You can switch at any time.',
  indexUrl: portfolioIndex(portfolios.slice(0, 4)),
})
export const portfolioChooserEmpty = portfolioChooser({ indexUrl: portfolioIndex([]) })
export const portfolioChooserFailed = portfolioChooser({ indexUrl: 'missing/PortfolioIndex.json' })
