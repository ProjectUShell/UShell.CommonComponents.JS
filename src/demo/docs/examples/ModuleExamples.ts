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
