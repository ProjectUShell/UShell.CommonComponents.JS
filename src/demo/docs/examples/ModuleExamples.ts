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
