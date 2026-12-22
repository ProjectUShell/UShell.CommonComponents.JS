# Change log
This files contains a version history including all changes relevant for semantic Versioning...

*(it is automatically maintained using the ['KornSW-VersioningUtil'](https://github.com/KornSW/VersioningUtil))*




## Upcoming Changes

 - New Feature: standard module `portfolio-chooser` (alias `portfolioChooser`): the portfolios of the host (`PortfolioIndex.json`) with search, filters by tags, the current one marked, loading and error states; `PortfolioChooser` component and helpers (`portfolioName`, `portfolioAddress`, `loadPortfolioIndex`, ...); docs page
 - Fix: the user button of the top bar was empty when the token has no name (unknown icon name); the figure module showed no icon; a test reports unknown icon names in the code
 - New Feature: top bar of `ShellLayout`: avatar menu (`ShellMenu.user`: name with initials, sign in/out) with dark mode and an "Appearance" side panel (color mode, menu or page template and look as pictures, primary color, density, reset) instead of the settings cog; `TopBarItem.label` and `badge`; all entries are buttons of control height with names, tooltips and focus ring, one click switches from one menu to the next
 - Fix: looks `modern` and `vivid` colored the navigation and top bar of pictures in other looks (the nearest look decides now, `--usn-*` / `--ust-*`)
 - New Feature: `PageTemplatePreview`: small inert picture of a page template in a look, for choosing a template or look (settings, designer)
 - New Feature: looks `modern` (dark navigation and top bar, large radii), `elegant` (warm, much space, serif headings) and `vivid` (top bar in the primary color); navigation and top bar of the page templates are marked with `data-ushell-region`, inline popups there keep the normal colors
 - New Feature: `allowTemplateChange` of the CI description lets users choose the page template in the settings
 - New Feature: looks define heading font, panel padding and gap (`--us-look-heading-font`, `--us-look-panel-p`, `--us-look-gap`); h1-h3 use the heading font
 - New Feature: docs: gallery of all page templates in all looks
 - New Feature: page templates `icon-bar` (areas as icons, their menu opens over the page), `two-columns` (areas with name, their menu next to them) and `focus` (only the top bar, menu as drawer); `templateOptions.areaIcons` gives the areas of a portfolio icons
 - New Feature: page templates `classic`, `menu-bar` and `areas` with breadcrumb, menu search, pages of the folder and footer: `AppFrame` for applications without shell, `template` and `templateOptions` of the CI description for `ShellLayout`; without template nothing changes
 - New Feature: on narrow screens the menu of a page template is a drawer
 - New Feature: `MenuSearch` finds pages of a menu; `NavMenu`: `overflow` moves entries without space into a menu "More"
 - New Feature: standard modules `start-page` (tiles that start commands or open addresses, with the number of records), `text` (Markdown from the module description or a file) and `web-page` (another application in a frame with chosen rights)
 - New Feature: `Markdown` shows formatted text without HTML, links can start commands
 - New Feature: the parameter descriptions of the standard modules know commands, addresses and Markdown
 - New Feature: standard modules `wizard` (record step by step, steps depending on values, continues where the user stopped), `import` (CSV, Excel, copied cells), `documents` (files of a record, also as detail of `list-detail`) and `files` (file explorer)
 - New Feature: `documents` and `files` get their service by name (`fileService`) from `services` of the module description
 - New Feature: `DataSourceDocuments`: `filter` and `chooseCategory`
 - New Feature: standard modules also check the fields named inside of lists (steps, cards, column names) and the key fields
 - New Feature: standard modules `chart`, `figure` (key figure with comparison and trend), `dashboard` (standard modules as cards the user arranges) and `reports` (own and given reports); a click on a value shows its records or starts a command
 - New Feature: `DataSourceChart`, `DataSourceReportService`, `ReportEditor` and `ReportChartEditor` take a `layout` (labels, static dropdown entries)
 - New Feature: `ReportManager1`: `openReport` and `onOpenReport`; `ReportManager`: `onOpenReport`; `canDeleteReport` of a report repository hides "Delete"
 - Fix: `DataSourceChart.onSelect`: with `splitBy` the filter only finds the records of the clicked color (`splitLabel` names it), not those of the whole group
 - Fix: `useDataSourceTable` / `DataSourceTable`: `defaultSorting` by a field that is no column was ignored
 - Fix: key figures and axes in languages without a short form for thousands showed one decimal ("26.076,8 €")
 - Fix: filters and sorting in the browser (local data) compared a date without time as UTC, "before April 1st" also found records of April 1st
 - New Feature: standard modules `list-detail` (list with the form and the related records of the selected one), `kanban`, `calendar` and `timeline`
 - New Feature: standard modules can contain other standard modules (`details` of `list-detail`); the parameter descriptions know lists of objects, several choices, ranges and modules
 - New Feature: standard modules name fields that do not exist in the entity
 - New Feature: `DataSourceCalendar` / `DataSourceTimeline`: `onCreate` gets the values of the new record as second argument
 - New Feature: standard modules `table`, `form` and `guifad` (`standardModules`, `findStandardModule`): whole use cases a module description names in `widgetClass`, with a description of all parameters, events and values for commands (`checkParameters` finds missing and wrong ones)
 - New Feature: events of the standard modules start commands of the use case (`events` in the unit of work, also per entity), e.g. a double click opens a record in a new tab
 - New Feature: `GuifadModule`: `rootEntityName`, `recordKey`, `pageSizes`, `labelPosition` and `events` in the unit of work; `Guifad`: `canEnterRecord`, `onRecordSaved`, `reloadTrigger`
 - New Feature: `announceRecordsChanged` / `useRecordsChanged`: open modules load again when records of their entity were changed
 - New Feature: `RecordDialog`; `useDataSourceTable` / `DataSourceTable`: `defaultPage` and `defaultSearch`; `LocalWidgetHost` notifies the subscribers of events
 - Fix: `TabControl` showed the neighbor instead of the tab named by `initialActiveTabIndex` after closing the active tab
 - New Feature: `Calendar` - month, week, day and agenda: all-day, timed and long entries, categories with legend, holidays and blocked times, move, resize and create with mouse or keyboard
 - New Feature: `Timeline` - one row per person, room or project with bars over week, month, quarter or year: groups, open ends, marked conflicts, move to other days and rows
 - New Feature: `DataSourceCalendar` and `DataSourceTimeline` - bound to a data source: loads only the visible time, saves moves with "Undo", form for new and existing records
 - New Feature: `ImportWizard` - import assistant for CSV, Excel (.xlsx) and copied cells: assign columns, find and correct mistakes, skip or change existing records, store row by row or all at once, rows with errors as file
 - New Feature: `DataSourceImport` - import into a data source: fields, checks and references from the schema, existing records by primary key, unique index or chosen fields
 - New Feature: `readTable`, `parseCsv`, `detectSeparator` read CSV and Excel files in the browser (separator, character set and sheet recognized or given)
 - New Feature: `DataSourceDocuments` - the documents of a record: upload, list or tiles, preview, download, rename, delete; descriptions in any `IDataSource`, contents in a `FileStore`; `saveDocuments` for new records
 - New Feature: `AfsDocuments` and `createAfsFileStore` for `IAfsRepository` of the AbstractFileSystem (folders, FTP, Git, OneDrive, ...); further stores: `createHttpFileStore`, `createMemoryFileStore`
 - New Feature: `AfsExplorer` - file explorer over `IAfsRepository`: folder tree, upload, preview, new folder, delete empty folders, move files by menu or drag and drop; `AfsFileStore` knows folders (`folders`, `createFolder`, `deleteFolder`, `move`)
 - New Feature: `AfsExplorer`: multiple selection (mouse, keyboard, checkboxes, frame), rename, move, copy and delete folders with their content, clipboard, search below the open folder, context menus, back/forward, enter a path, replace / keep both / skip for equal names, progress and cancel
 - New Feature: `AfsFileStore.move` takes a new name; `useFileUpload` `add(files, context)`; pictures of tiles are only loaded when they are visible
 - New Feature: `DocumentList` files can be dragged (`onDragStart`); `useFileUpload` `context`: waiting files keep the target they were added with, `AfsDocuments` no longer cancels uploads when the folder changes
 - New Feature: `FileInput`, `FileUpload` (progress, cancel, retry per file; `useFileUpload`, `FileDropZone`), `DocumentList`, `FilePreview` (images, PDF, texts, video, audio; html only as text)
 - New Feature: `ProgressBar` takes an `aria-label`
 - Fix: `LocalStoreDataSource.entityDeleteMethod` ignored a list of records, nothing was deleted
 - New Feature: `Wizard` leads through an entry step by step: checks per step (also on the server), conditional and optional steps, summary, progress to continue later; `useWizard` for an own user interface, `WizardSummary`
 - New Feature: `DataSourceWizard` creates or edits a record of a data source in steps; a step only names its fields
 - New Feature: `Stepper` shows the steps of a process: states, icons, vertical, compact when there is not enough width
 - New Feature: `DataSourceForm` / `useDataSourceForm`: `fieldApplies` hides fields that do not apply to the current values; they are not checked and keep their value
 - Fix: `DataSourceForm`: a required lookup of a new record starts empty instead of with 0, which counted as selected
 - New Feature: business inputs `CurrencyInput`, `PercentInput`, `IbanInput`, `TaxIdInput` (German tax ID, EU VAT ID), `PeriodInput`, `MonthInput`, `TimeInput`, `DurationInput` with typing shortcuts, checks and error texts; the checks and formats are also functions (`validateIban`, `parseMinutes`, `formatMoney`, ...)
 - New Feature: `valueFormat` in the field layout (`currency`, `percent`, `percentFraction`, `duration`, `iban`, `taxId`, `vatId`, `month`, `time`, `period`): forms, Guifad and tables use the matching input, check and text
 - New Feature: `FormField` shows the error or warning a control reports itself (`useFieldReport`)
 - New Feature: `Icon` - 150 icons by name in one style (drawings of `lucide-react`, new dependency), sizes, `filled`, `label`, `fallback`; also takes common names of Font Awesome (`fa-user`) and PrimeIcons (`pi pi-user`); searchable list in the documentation
 - New Feature: `registerIcons` adds own icons by name for the shell and all modules; `resolveIconName`, `hasIcon`, `getIconNames`, `iconGroups`
 - New Feature: `getIcon` finds all icons of the set and the names of the other libraries (before: ten names) and warns about unknown names; `TabItem.icon`
 - All controls and the files in `_Icons` use the icon set; the files stay as deprecated shells with the same props
 - Fix: the side menu of the shell covered the content on wide screens as soon as a loaded module used the class `fixed`
 - New Feature: `DataSourceKanban` - a kanban board of any `IDataSource` in one line: columns from known values, yes / no or a lookup, card fields with labels of the schema, a move is saved at once and taken back with a message when saving fails
 - New Feature: `KanbanBoard` with keyboard, "Move to ..." menu for touch screens, own cards (`renderCard`), column titles, colors and limits, `canMove`, `onMove`, `onCardClick`, `readOnly`; `priorityField` is optional; the former props still work
 - New Feature: `Dashboard` - grid of cards that users move, resize, remove and add themselves, stored in the browser (`storageKey`) or by the application (`layout`, `onLayoutChange`)
 - Documentation (`npm run demo`): areas in the header (Guide, Components, Data, Charts & boards, Legacy) with an overview page each, collapsible groups, search over pages, examples and props (Ctrl+K), links to single examples and props (`#/page/anchor`); all former links stay valid
 - Fix: `GuifadFuse` crashed when the backend could not be reached, it shows the message now
 - New Feature: `DataSourceChart` - a chart of any `IDataSource` in one line: groups (also periods like `month(OrderDate)`), split, count / sum / avg / min / max, labels of lookups and known values, `onSelect` with the filter of the records behind a point
 - New Feature: `DataSourceReportService` - evaluates reports of any `IDataSource` in the browser (at most `maxRecords`, default 10,000; the result tells when not all were loaded), so `ReportManager` works without report service in the backend; `evaluateReport`, `reportRowFilter`, `describeReportKey`, `useReportFavorites` exported
 - New Feature: `ReportManager` rebuilt on the design system: folders and search, favorites (stored in the browser), form editor with `FilterBuilder`, chart / table tabs, question before unsaved changes are lost and before reports are deleted or overwritten; same props and stored format, `dark` is ignored
 - New Feature: `ReportDefinition.sideBySide`, `ChartFrame` `note`; `LocalStorageReportRepository` takes a storage key
 - Breaking Change: "New Folder" of the report list is removed, folders come from the field "Folder" of the reports
 - Fix: report editor - existing values were shown as "avg", changing them had no effect, "min" was labeled "Max"
 - Fix: `ReportServiceConnector` rejects with the message of the server instead of swallowing errors
 - Fix: `Select` with several values grew out of its frame in narrow forms
 - New Feature: charts `BarChart`, `LineChart`, `AreaChart`, `PieChart` (also donut) and `StatTile` - grouped / stacked / horizontal, reference lines, value formats like `DataTable` plus durations, legend that hides series, loading / empty / error states, the values as a table, selection by click; helpers `chartColor`, `formatChartValue`, `formatCompactValue`, `formatDuration`
 - New Feature: design tokens `--us-chart-1..8` (Tailwind `chart-1..8`) for chart series, with own values for dark mode, checked for color blind readers
 - report charts (`ReportManager`, `ReportChart`) use the new charts; `ReportDonutChart` and `getReportColor` are deprecated shells, their `dark` parameter is ignored (the colors follow the theme)
 - Fix: report charts - bar charts with values on the y axis showed "test" as axis text, line and area charts ignored `stackBy` and several group by fields, pies without report values crashed, stacks missing in the first row were not drawn
 - Breaking Change: the dependencies `react-apexcharts` and `styled-components` are removed (nothing of them was exported), `recharts` raised from 2 to 3, `react-is` added
 - Fix: embedded sub entities of guifad (`embeddedRelations`) are shown directly below the fields in the scroll area of the form, no longer below the full-height form; `EntityForm` takes `children` (own content below the fields)
 - New Feature: guifad relations after the GuiFAD rules - entity layout `embeddedRelations` embeds 1:1 / 1:0..1 leaf sub entities in the details (group label with a checkbox: exists / not; checking creates, unchecking deletes after a confirmation; unsaved embedded changes block the navigation), lookup entities show the entities referring to them as a different folder (italic, dashed; rows open the record via `enterRecord`, without host they dive)
 - New Feature: `LookupField` - the lookup of record forms: combobox, with more entries than the threshold (entity layout `lookupDialogThreshold`, default 50) a [...] button with a search list in a dialog (`LookupSearchDialog`), an open link for entities that can be administrated; `RecordUiProvider` / `useRecordUi` (`openRecord`, `canOpenRecord`, `lookupDialogThreshold`) - guifad provides it when the host has `enterRecord`
 - New Feature: `embeddedSubEntitiesOf`, `GuifadEmbeddedSubEntity` exported; `subEntitiesOf` also returns the referrers (`kind: 'referrer'`)
 - New Feature: guifad search list after the GuiFAD rules - a click makes a row current (inverted), Ctrl / Shift select several rows (then no current entity), ↑ ↓ select the next row, no checkboxes; dummy rows "No items exist." / "Only 1 item allowed here." (1:1 levels, insert blocked); Escape in the details goes back to the search list
 - New Feature: `DataTable` `selectionStyle` ('checkbox' | 'row') and `activeStyle` ('subtle' | 'strong')
 - New Feature: `EntityTable` `selectionStyle` (default 'row'), `maxRecords`; with several `dataSourcesForm` the insert button opens the types; `onCreateRecord` gets the chosen type; `EntityTable1` exported
 - Breaking Change: `EntityTable` selects by row (click / Ctrl / Shift) instead of checkboxes by default (`selectionStyle='checkbox'` brings the checkboxes back)
 - `ObjectGraphNode.relationKind` (optional); the guifad main panel is a named region instead of a second `main` landmark
 - New Feature: guifad after the GuiFAD pattern (anatomy 2025): two-line breadcrumbs (ascending restores the navigation state), side panel with structure tree (⚫ anchor, 🗀 1:N, 🗎 1:1; double click / Enter dives), mini details, sub-items list and navigation stack, main panel with search list / details; same props of `Guifad`, `GuifadFuse`, `GuifadModule`
 - New Feature: exported guifad parts `GuifadBreadcrumbs`, `GuifadStructureTree`, `GuifadStack`, `GuifadMiniDetails`, `GuifadSubItemsList`, `subEntitiesOf`, `typeLabelOf`, `recordLabelOf`; `getParentFilter`, `getParentKey`, `setParentId`
 - New Feature: `TreeView` `onActivate` (double click / Enter); `EntityTable` `parentFilterActive` / `onParentFilterChange` / `onRecordsLoaded`
 - former guifad navigation (`StructureNavigation`, `StructureNavigation2000`, `EntityStructureControl`, `SidePanelTabControl`, `SidePanelSecondary`, guifad `Breadcrumb`) moved to `_deprecated/guifad` (old paths re-export)
 - New Feature: mass edit - `DataSourceTable` `massEdit` / `massEditFields` ("Edit selected"), `MassEditDialog` and `massUpdateRecords`: the same values in several records (fields with setability flag 4), FUSE-fx `MassupdateByKeys` / `Massupdate` when the data source reports `supportsMassupdate` (then also "all records of the filter"), otherwise record by record with progress and failure count
 - New Feature: the FUSE-fx data sources (route and body) implement `massupdateByKeys` and `massupdate`
 - New Feature: `useDataSourceForm` option `isNew` (a given record that is not saved yet); `SchemaFormField.settableOnBatchUpdate`; `toDateTimeInputValue`
 - guifad `EntityForm`, `EntityForm1`, `EntityFormInner` and `EntityFormModal` run on `DataSourceForm` with the same props (sections, lookups, validation, server errors); the style props (classNameBg, classNameInput*, classNameDropdown*, styleType, minWidthInput) are ignored, the look follows the theme
 - `UForm`, `UForm1`, `EntityFormGroup` and `LookUpSelect` moved to `_deprecated` (the old paths re-export them); `LookUpSelect` is a shell over `LookupSelect`
 - Fix: a new record in guifad showed the values of the record viewed before (unit of work restored edits of another record); only unsaved edits of the same record are restored now
 - Fix: `DateInput` with `datetime-local` / `month` showed server values with 7 fraction digits or a time zone as empty
 - New Feature: `DataSourceForm` - a complete form for one record of an `IDataSource` (FUSE-fx repository, local store): fields and sections (layout partitions as cards, tabs, accordion or headings) from schema and layout, 1 / 2 / 3 / auto columns, labels top or left, lookups (`LookupSelect`, optional "New ..."), load by `recordKey` or edit a `record`, new records with schema defaults and `defaultValues`, Save / Create / Discard / Cancel (with prompt), Ctrl+S, validation (schema, layout, own rules) with focus on the first error, server errors at the field (ASP.NET validation problem) or above the form, read only, `renderControl`, `fields` overrides, warning before leaving with unsaved changes
 - New Feature: `useDataSourceForm` (the binding as hook: values, dirty fields, errors, setability, save / reset / newRecord / load / confirmDiscard), `SchemaFieldControl` (the control of a schema field), `fieldsFromSchema`, `sectionsFromLayout`, `validateFieldValue`, `fieldErrorsOf`, `propertyKeyOf`
 - Docs: pages `DataSourceForm` (20 examples on a local demo entity with every field kind) and `useDataSourceForm`

 - New Feature: `LookupSelect` - selects one or several entries of another entity (foreign key) from a data source (`getEntityRefs`): loads when opened, searches on the server, "Load more", resolves the labels of selected keys that are not loaded, fixed `filter`, `onCreateNew` ("New ..." selects the created entry), `copyPaste` / `showSelectAll` in multiple mode
 - New Feature: `CheckboxGroup` - several choices out of a few visible options (values in option order, horizontal, "Select all" / "None", scrolling, FormField states)
 - New Feature: `Select` (multiple): `copyPaste` + `valueSeparator` (paste a list of values or labels - e.g. an Excel column - to select them, "Copy" copies the selected values) and `showSelectedOnlyToggle`
 - New Feature: `Button` with `href` renders a link (`target`, `rel` - `noopener noreferrer` for `_blank` -, `download`; disabled links are not followable)
 - New Feature: `Switch`: `invalid` and `required` (also from a FormField)
 - New Feature: `Drawer`: `dismissible={false}` - no close button, Escape and backdrop do not close
 - New Feature: `TextInput` / `TextArea`: deprecated `legacyStyleType` / `legacyBgClassName` for the shells of old components; `copyToClipboard`, `splitValueList` exported
 - Breaking Change: `DropdownMultiSelect` is a deprecated shell over `Select` (same props and `handle`, copy / paste of value lists; the hover colors, offsets and `closeOnScroll` are ignored); `MultiSelect` is a deprecated shell over `CheckboxGroup`; `MultiSelectFilter` uses `CheckboxGroup` and `Button`
 - Breaking Change: `InputField` and `GuidInputField` render `TextInput`, `TextArea`, `Button` and `IconButton` (same props and values; the clear button of number / unit / multi line fields sits beside the field, the hover classes are ignored)
 - Date time values show no time when it is 00:00 (tables, `formatCellValue`); `columnsFromSchema` follows `showTimePortion` / `showDatePortion` of the field layout (date only / time only)
 - Docs: pages `CheckboxGroup` and `LookupSelect`; examples for Button links, Switch validation, Drawer not dismissible, Select copy / paste and "Selected only"

 - Breaking Change: `EntityTable` (guifad) is built on `DataSourceTable`: same props, but the look and the toolbar are the ones of the design system (commands as icon buttons, export menu, "Filter" with FilterBuilder, saved filters, search field, column chooser); filters are chips (one per filter, as the former filter tags); `classNameBgToolbar` and `tableColors` are ignored; column filters of the generated columns are the FUSE column filters of `DataSourceTable`; the former universal search entries in `filterByEntityName` are dropped (the search field replaces them)
 - Breaking Change: `Table` (guifad, path `components/guifad/_Organisms/Table` kept) is a deprecated shell rendered by `DataTable`: same props, `TableColumn` / `TableColors` / `formatCellValue` stay; selection shows check boxes; `classNameHeader` and `tableColors` are ignored
 - Breaking Change: `LogicalExpressionEditor`, `LogicalExpressionTree`, `RelationEditor`, `FilterTag`, `FilterTagBar`, `QueryLibrary`, `Table2`, `ResizableTable`, `ResizeableTable` moved to `src/_deprecated` as shells on `FilterBuilder` / `SavedFilters` / `DataTable` (same props, the `classNameBg*` props are ignored); the building blocks `components/Table/*` moved to `src/_deprecated/Table` (unused)
 - New Feature: `DataSourceTable`: `isParent` / `showTree` - the records of a page as tree (parents start expanded); `flatTree(records, isParent)` exported
 - `PreviewTable` and `ReportTable` render a `DataTable` (report: server sorting by one column and paging as before)
 - `columnsFromSchema`: keys and identities are shown without thousands separator (2002, not 2.002)
 - `DataSourceTable`: in narrow tables the own commands keep their width, filter and search wrap below
 - Docs: `DataSourceTable` section "Trees" (isParent, showTree) on a demo department tree

 - New Feature: `FilterBuilder` - conditions in nested AND / OR groups, optionally negated ("Not"), as FUSE-fx `LogicalExpression`; operators and value inputs by field kind (text, number, date, yes/no, known values, lookups with search); incomplete conditions are left out and counted
 - New Feature: filter model `filterGroupToExpression` / `expressionToFilterGroup` (both ways, also older expressions), `operatorsOf`, `filterFieldsOf(columns)`, `describeExpression` (readable text with labels), `lookupOptionsLoader`
 - New Feature: `SavedFilters` (+ `loadSavedFilters`, `storeSavedFilters`) - filters saved per entity in the browser; same storage format as the guifad `QueryLibrary` (`QueryLib_<entity>`), existing saved queries stay available
 - New Feature: `DataSourceTable` / `useDataSourceTable`: `advancedFilter` (a "Filter" button that adds filters built with a FilterBuilder in a popover; several filters, one chip each - click edits, x removes - all combined with AND, like the filter tags of the former guifad EntityTable), `defaultAdvancedFilters`, `savedFilters` (stores and restores all current filters, one chip each); the hook returns `advancedFilters`, `addAdvancedFilter`, `updateAdvancedFilter`, `removeAdvancedFilter`, `setAdvancedFilters`, `advancedFilterDescriptions`, `filterFields`, `loadLookupOptions`; `clearFilters` also clears the advanced filters
 - Docs: pages `FilterBuilder` (all variants) and `SavedFilters`, example "Advanced filter and saved filters" on `DataSourceTable`
 - New Feature: `TableOfContents` - "On this page" navigation for long pages (documentation, settings, long forms): collects the headings of a container (`h2[id], h3[id]`, re-collected when the content changes; areas marked `data-toc-ignore` are left out) or takes fixed `items`, marks the section in view (scroll spy, also at the end of the page), scrolls only its own scroll area to a section (smooth unless `prefers-reduced-motion`) and moves the focus there; levels, `collapseInactive`, `maxLevel`, sizes, optional title, `updateHash`
 - New Feature: `useTableOfContents` (entries, section in view, `scrollTo` - e.g. for a MenuButton or Select on narrow screens) and `collectTocItems`
 - Docs: every page has an "On this page" navigation (sticky on the right on wide screens, a menu next to the title on narrow ones); sections and examples got anchors
 - New Feature: `DataSourceTable` - a `DataTable` bound to an `IDataSource` (FUSE-fx repository, local store, ...) in one line: columns from the entity schema (types, labels, identity label first, `systemInternal` hidden, known values as labels, lookups show the label of the referenced record via one `getEntityRefs` per page), server paging, sorting and counting, column filters that become FUSE-fx expressions (text operators, number/date ranges, yes/no, known values, lookups searched in the referenced entity, empty/not empty), filter chips, free text search (search fields from the schema, or the repository search when supported), fixed filter, initial filters and sorting, `clientSide` for small lists, own columns (override list or function), own toolbar with the state (reload)
 - New Feature: `useDataSourceTable(dataSource, options)` - the binding of `DataSourceTable` as hook for own layouts around a `DataTable`
 - New Feature: `columnsFromSchema`, `columnTypeOfField`, `lookupRelationOf`, `searchFieldsOf`, `searchExpressionOf` - DataTable columns and the search filter from a FUSE-fx entity schema and an entity layout
 - New Feature: `ColumnFilterEditor` and the filter helpers `columnFilterToExpression`, `columnFiltersToExpression`, `combineExpressions`, `isEmptyExpression`, `isEmptyColumnFilter`, `describeColumnFilter` (column filter values -> FUSE-fx expressions; values serialized as JSON; filters of several columns combined with AND, nothing dropped)
 - New Feature: FUSE data sources (`FuseDataSourceRoute`, `FuseDataSourceBody`) implement the new optional `IDataSource` members `count`, `getCapabilities` (cached, `{}` when the repository has none) and `getRecordsBySearchExpression`; `FuseDataSourceMethod` implements `count`; `LocalStoreDataSource` implements `count`
 - `LocalStoreDataSource.getEntityRefs` applies filter, sorting and paging (they were ignored)
 - Client side filters (local data sources, object graphs): `<` and `>` restrict (they were ignored), numbers and dates are compared as numbers and points in time (dates were compared as text), empty values never match an ordered comparison
 - requires `ushell-modulebase` ^1.1.0
 - Docs: section "Binding data" - guide "Bind a FUSE-fx repository", pages `DataSourceTable` (all variants on a local demo database), `useDataSourceTable`, "Filters and FUSE operators"
 - New Feature: `DataTable` - table for records: column types (text, number, integer, decimal, currency, percent, date, datetime, time, boolean, guid) with formatting and alignment, own cells, sorting (also by several columns, client or server), paging (client or server with `total`), single and multiple selection (checkboxes, Ctrl/Shift click, across pages), current row, row actions, expandable details, trees (`getChildren`, `childrenFromFlatList`, `rootsOfFlatList`), density, stripes, grid lines, pinned columns, sticky header, resizable / reorderable / hideable columns with a column chooser, column filter slots, footer row, toolbar slot, loading / empty / error states, user settings remembered with `storageKey`, full keyboard access (WAI-ARIA grid / treegrid); documented in `npm run demo` (section "Data")
 - `MenuButton`: new prop `tabIndex` (for composite widgets)
 - Input controls (`TextInput`, `SearchInput`, `NumberInput`, `DateInput`, `TextArea`, `Select`): a width in `className` (e.g. `w-56`) is applied now - before, the default full width of the frame won
 - `Pagination`: the page size choice is narrow again and its label does not wrap
 - New Feature: layout controls: `Card` (outlined/elevated/filled, icon, actions, footer, media, padding, clickable/selected, collapsible), `Toolbar` (groups, toggles, custom items, end items, keyboard with one tab stop, overflow into a "More" menu by priority), `PageHeader` (breadcrumb, back, status, meta, actions, tabs, sticky), `SplitPane` (horizontal/vertical, px or %, min/max, collapsible, stored size, keyboard) with the `ResizeHandle` building block, `Divider`, `EmptyState` (empty/search/error/noAccess/done), `Skeleton`; documented in `npm run demo`
 - `MultiPanelLayout`: design tokens instead of the navigation colors and debug borders, panel tabs and collapse arrows are buttons with names, splitters can be resized with the keyboard (arrows, Shift for bigger steps) and are announced as separators; same props
 - `MenuButton`: `aria-label` and `title` for icon-only triggers
 - `TextInput`: the clear button appears and disappears also without `value`; `TextArea`: `maxRows` also limits uncontrolled auto resize; `DateInput`: Date objects for `month` and `datetime-local` are read in local time (were UTC, month gave an invalid value)
 - developer documentation: every control page shows all variants, sizes, states and options
 - New Feature: navigation controls: `Tabs` (line/pill, badges, closable, actions, keyboard), `NavMenu` (vertical with groups and expandable folders, horizontal with dropdowns, keyboard), `Accordion` (single/multiple, keyboard; accepts the former props), `Breadcrumb` (collapses long paths), `SearchInput` (debounced, Enter, Escape clears), `Pagination` (page list with gaps, page size, range); documented in `npm run demo`
 - `TabControl`, `Menu`, `Menu1`, `VerticalMenu`, `HorizontalMenu` and `SearchBar` are deprecated shells over the new controls with their former props; SubMenus of the legacy menus now expand inline instead of opening a flyout; closing the only open Accordion section no longer opens the next one
 - shell menu (vertical and horizontal), menu filter and breadcrumb are built on NavMenu, SearchInput and Breadcrumb: keyboard operation (C-76), design tokens, current page marked for screen readers
 - New Feature: `TreeView` rebuilt (`controls/TreeView`): `items` (TreeItem with icon, badge, disabled), single selection or checkboxes with partly checked parents (`selectionMode`), lazy loading (`hasChildren` + `loadChildren`), `filter` with highlighting, row actions, custom labels, sizes, full keyboard support (arrows, Home/End, *, type-ahead); the former props (`nodes`, `onNodeSelected`, `selectedNode`/`setSelectedNode`, `indentationPerLevelInPx`, `expandTrigger`) still work, `_Molecules/TreeView` and `TreeView1` are deprecated shells
 - `AccordionMenu`: design tokens, items are buttons
 - New Feature: overlay and feedback controls: `Dialog` (sizes, footer, focus trap, Escape, scroll lock; lists and menus inside keep working), `Drawer`, `confirmDialog()` (Promise<boolean>), `showToast` / `dismissToast` (levels, title, action, pause on hover), `Alert`, `ProgressBar` (determinate and indeterminate), `StatusIcon`; documented in `npm run demo`
 - `Modal` (Modal3), `ModalOld`, `Modal2Old`, `showDialog`, `showDialog2`, `showNotification`, `showNotification1` and `Notification` are deprecated shells over the new controls with their former props; `Dialog` still accepts `buttons`/`onResult` (Escape answers 'Cancel' when there is a Cancel button); legacy modals still do not close on a backdrop click. ModalOld and Modal2Old moved to `_deprecated` and are exported from the index
 - Toasts stay 4 s (errors 8 s, previously 3 s), pause while hovered and have a close button
 - `AnchoredToast` positioned with @floating-ui; `@tippyjs/react` removed from the dependencies
 - New Feature: design system controls built only from the design tokens (follow look, primary color, density, dark mode; keyboard and ARIA): `Button`, `IconButton`, `MenuButton`, `SplitButton`, `Popover`, `Tooltip`, `FormField`, `TextInput`, `TextArea`, `NumberInput` (locale formatting, units, min/max/step), `DateInput`, `Checkbox`, `Switch`, `RadioGroup`, `Select` (single/multiple, search, groups, chips, select all, footer), `Spinner`
 - New Feature: developer documentation (`npm run demo`, static build `npm run demo:build`): pages per component with description, live examples with source code, props tables, guidelines, keyboard support; theme bar for look, primary color, density and dark mode; theming, design tokens and migration pages
 - `DropdownSelect`, `DropdownButton`, `MultiButton`, `Tooltip` and `Tooltip2` are deprecated: thin shells with the same props over `Select`, `Popover`/`MenuButton`, `SplitButton` and `Tooltip` (DropdownSelect search now matches anywhere in the label)
 - Legacy inputs (`InputField`, `BoolInputField`, `GuidInputField`, `MultiInputField`, `DropdownMultiSelect`) are styled by the selected look; `styleType`/`classNameBg`/`classNameHoverBg` are deprecated but still override when set explicitly (no internal default `styleType = 0` anymore)
 - Positioning of tooltips, menus and lists via `@floating-ui/react`
 - Fix: the shell sets the color mode on `<html>`, so lists, menus and tooltips rendered in portals follow dark mode
 - New Feature: 4 selectable looks (`business` default, `dense`, `minimal`, `soft`), configurable primary color (`--ushell-primary`, default blue, all shades derived), density (`normal`/`compact`) - via attributes/CSS, `applyUShellTheme`, a product CI description (`UShellCiDescription`, `resolveUShellTheme`) or by the user in the shell settings (look, primary color, density, reset)
 - New Feature: semantic design tokens (`bg-surface`, `text-fg-muted`, `border-border`, `bg-primary`, `bg-danger-subtle`, `h-control`, `rounded-panel`, `shadow-overlay`, ...) and helpers `ushell-input`, `ushell-focus`; legacy tokens follow the selected look
 - Breaking Change: theme split into `dist/theme.css` (token names, for every Tailwind build incl. modules) and `dist/looks.css` (values, imported once by the page); a page that imports only `theme.css` must add `looks.css`. The token `primary` now is the brand color of the theme
 - `ShellSettings` stores `look`, `density`, `primaryColor`; new `hasStoredShellSettings`; `ShellLayout` prop `ciDescription`
 - Fix: Tailwind-3 opacity utilities removed (dropdown click catcher painted the page black, modal backdrops opaque, modal header red); vertical shell layout no longer forces `nowrap` on widget content
 - Breaking Change: importing the package no longer injects CSS. Consumers import `ushell-common-components/dist/theme.css` (U-Shell theme as Tailwind 4 `@theme`, colors as CSS variables) and, for a complete app, `dist/base.css`; `dist/index.css` only contains the classes the components use
 - Breaking Change: build target ES2020 and Tailwind 4 (requires Chrome/Edge 111+, Safari 16.4+, Firefox 128+)
 - New Feature: input validation for guifad input fields, keyboard navigation and search in Dropdown/DropdownSelect/DropdownMultiSelect, tooltips (tippyjs), keyboard navigation and right-click hook in TreeView (PR #4)
 - New Feature: the package index exports all building blocks for module UIs and for the shell (shell menu, menu state, shell settings, GuifadModule, LocalStoreDataSource, Modal, TabControl and more); no deep imports into dist/esm or dist/cjs needed
 - New Feature: component playground without Create React App (`npm run demo`)
 - react and react-dom are peer dependencies (^18.2.0); unused and legacy dependencies removed
 - Fix: FUSE filter operator `==` instead of `=` (master-detail navigation in guifad failed)
 - Fix: failing data requests crashed the shell (`null.sort`) instead of showing an error
 - Fix: lookup values were not shown in guifad tables and editors
 - Fix: guifad crashed on layouts from JSON without `partitions`/`fields`/`fieldLayouts`
 - EntitySchemaService: improved entity generation (PR #4)
 - Tests with Vitest and React Testing Library
 - Breaking Change: `entityDeleteMethod`/`entityDelete` of the FUSE data sources resolve `true`/`false` (all requested keys deleted or not) and reject on fault, instead of resolving the raw UJMW envelope
 - Breaking Change: `FuseDataStore.init()`/`getSchemaRoot()` throw `SchemaRootLoadError` (an Error with url, status and cause) instead of the string 'no SchemaRoot'
 - Breaking Change: int64 values are kept as strings (`parseToFieldType`, entity defaults, number inputs beyond the safe integer range) instead of `BigInt`, which could not be serialized
 - Breaking Change: parent filters of master-detail data sources match nothing when the parent has no key (before: all children of all parents); the foreign key field is resolved from the index
 - New Feature: per-store token provider for `FuseDataStore` (`setTokenProvider`, optional constructor argument) taking precedence over the static `getTokenMethod`
 - New Feature: `MultiPanelLayout` prop `storageKey`, `KanbanBoard` prop `updateCards`, `BoardCard` prop `priorityField`, `SettingsDropdown` prop `buttonClassName`; exports `SchemaRootLoadError`, `readAllRecords`, `escapeSvValue`, `formatCellValue`, `convertNumberInput`, `toDateInputValue`
 - Fix: ids (`crypto.randomUUID`) crashed dropdowns, tables, inputs and notifications on plain http (intranet without TLS)
 - Fix: local store: deleting a record removed all other records; all entity types shared one storage key (migrated on first use); filter, sorting and paging were ignored; new records without key overwrote each other
 - Fix: object graph data source: deleting an unknown record removed the last one; ids and running numbers collided; total was the page length
 - Fix: client-side sorting and filtering (null values, number/date/bool, negated and case-insensitive filters)
 - Fix: composite keys (key expression, identity comparison)
 - Fix: CSV/TSV export: no endless paging, quoted values, protection against formula injection, columns in schema order, file name per entity
 - Fix: dates shifted by one day in forms and string conversion (UTC); decimals truncated in number inputs; unit inputs showed no value (F-13)
 - Fix: validation of required numbers, double/single, range checks of required fields
 - Fix: lookups limited to 10 entries, entity refs without real total, `getRecord` missing for method/route data sources, Count without filter rejected by FUSE-fx
 - Fix: service proxies hung on `await`, empty/non-JSON responses threw; `Authorization: null` header was sent without token
 - Fix: guifad ignored the layout (`tableFields`, `displayLabelPlural`, ...) inside the shell (F-20); new QueryClient on every render
 - Fix: guifad: paging, filters and saved queries leaked between entities; page number not reset; search filters accumulated; row selection and double click hit the wrong record after sorting/filtering/delete; typed values in the create dialog were lost; navigation was reset on every parent render; delete/export errors were not shown
 - Fix: guifad tables show booleans as Yes/No and formatted dates; empty cells instead of 1.1.1970/Invalid Date
 - Fix: success notifications were red (F-14); notifications overlapped
 - Fix: crashes in MultiPanelLayout (moving tabs), VerticalMenu (folders without children), shell settings/menu state (corrupt local storage), GlobalElementsContainer (no `#root2`)
 - Fix: report manager: errors showed "Loading" forever, saving a report deleted all following reports, editors mutated the definition
 - Fix: dropdown key listeners leaked, TabControl showed a blank tab after closing, HorizontalMenu stayed open, EntitySelection never enabled "Select", AccordionMenu rendered nothing without initial key, SearchBar cleared on blur, Tooltip/TreeView/AnchoredToast side effects on render
 - Fix: nested buttons in the top bar (invalid HTML, console warning)
 - Breaking Change: the unpublished schema editor (`components/schema-editor`) was removed; the schema editor of FUSE-fx is https://github.com/SmartStandards/FUSE-fx.ModelDesigner
 - New Feature: the package root exports `EntitySchemaService`, `IDataSourceManagerWidget`, `ObjectGraphDataSource`, `ObjectGraphDataSourceManager`, `EntityTableModule` and the report contracts (`IReportRepository`, `IReportService`, `ReportDefinition`, `ReportChartDefinition`, `ReportServiceConnector`, `LocalStorageReportRepository`, `ReportDonutChart`, `getReportColor`)
 - Removed unused leftovers (`ComponentFactory`, `UShellLayout`, `GenericFuseFxRepositoryConnector`, a copy of the shell's `MenuBuilder`)
 - Fix: focus and hover colors of input fields and the TreeView selection referenced undefined CSS variables (F-24)



## v 1.3.42
released **2026-03-12**, including:
 - new revision without significant changes



## v 1.3.41
released **2025-12-09**, including:
 - new revision without significant changes



## v 1.3.40
released **2025-07-16**, including:
 - new revision without significant changes



## v 1.3.39
released **2025-07-04**, including:
 - new revision without significant changes



## v 1.3.38
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.37
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.36
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.35
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.34
released **2025-07-03**, including:
 - new revision without significant changes



## v 1.3.33
released **2025-06-05**, including:
 - new revision without significant changes



## v 1.3.32
released **2025-05-29**, including:
 - new revision without significant changes



## v 1.3.31
released **2025-05-23**, including:
 - new revision without significant changes



## v 1.3.30
released **2025-05-20**, including:
 - new revision without significant changes



## v 1.3.29
released **2025-05-12**, including:
 - new revision without significant changes



## v 1.3.28
released **2025-05-01**, including:
 - new revision without significant changes



## v 1.3.27
released **2025-04-30**, including:
 - new revision without significant changes



## v 1.3.26
released **2025-04-30**, including:
 - new revision without significant changes



## v 1.3.25
released **2025-04-29**, including:
 - new revision without significant changes



## v 1.3.24
released **2025-04-27**, including:
 - new revision without significant changes



## v 1.3.23
released **2025-04-27**, including:
 - new revision without significant changes



## v 1.3.22
released **2025-04-27**, including:
 - new revision without significant changes



## v 1.3.21
released **2025-04-25**, including:
 - new revision without significant changes



## v 1.3.20
released **2025-04-23**, including:
 - new revision without significant changes



## v 1.3.19
released **2025-04-23**, including:
 - new revision without significant changes



## v 1.3.18
released **2025-04-13**, including:
 - new revision without significant changes



## v 1.3.17
released **2025-03-27**, including:
 - new revision without significant changes



## v 1.3.16
released **2025-03-26**, including:
 - new revision without significant changes



## v 1.3.15
released **2025-03-23**, including:
 - new revision without significant changes



## v 1.3.14
released **2025-03-22**, including:
 - new revision without significant changes



## v 1.3.13
released **2025-03-16**, including:
 - new revision without significant changes



## v 1.3.12
released **2025-03-16**, including:
 - new revision without significant changes



## v 1.3.11
released **2025-03-16**, including:
 - new revision without significant changes



## v 1.3.10
released **2025-03-15**, including:
 - new revision without significant changes



## v 1.3.9
released **2025-03-15**, including:
 - new revision without significant changes



## v 1.3.8
released **2025-03-15**, including:
 - new revision without significant changes



## v 1.3.7
released **2025-03-15**, including:
 - new revision without significant changes



## v 1.3.6
released **2025-03-11**, including:
 - new revision without significant changes



## v 1.3.5
released **2025-03-09**, including:
 - new revision without significant changes



## v 1.3.4
released **2025-03-08**, including:
 - new revision without significant changes



## v 1.3.3
released **2025-03-08**, including:
 - new revision without significant changes



## v 1.3.2
released **2025-03-06**, including:
 - new revision without significant changes



## v 1.3.1
released **2025-03-06**, including:
 - new revision without significant changes



## v 1.3.0
released **2025-03-06**, including:
 - **new Feature**s: Application Areas, Filter in Application Navigation, Application Breadcrumb



## v 1.2.186
released **2025-01-26**, including:
 - new revision without significant changes



## v 1.2.185
released **2025-01-25**, including:
 - new revision without significant changes



## v 1.2.184
released **2025-01-22**, including:
 - new revision without significant changes



## v 1.2.183
released **2025-01-22**, including:
 - new revision without significant changes



## v 1.2.182
released **2025-01-21**, including:
 - new revision without significant changes



## v 1.2.181
released **2024-11-25**, including:
 - new revision without significant changes



## v 1.2.180
released **2024-11-22**, including:
 - new revision without significant changes



## v 1.2.179
released **2024-11-21**, including:
 - new revision without significant changes



## v 1.2.178
released **2024-11-21**, including:
 - new revision without significant changes



## v 1.2.177
released **2024-11-19**, including:
 - new revision without significant changes



## v 1.2.176
released **2024-11-18**, including:
 - new revision without significant changes



## v 1.2.175
released **2024-11-18**, including:
 - new revision without significant changes



## v 1.2.174
released **2024-11-18**, including:
 - new revision without significant changes



## v 1.2.173
released **2024-11-18**, including:
 - new revision without significant changes



## v 1.2.172
released **2024-11-17**, including:
 - new revision without significant changes



## v 1.2.171
released **2024-11-17**, including:
 - new revision without significant changes



## v 1.2.170
released **2024-11-17**, including:
 - new revision without significant changes



## v 1.2.169
released **2024-11-16**, including:
 - new revision without significant changes



## v 1.2.168
released **2024-11-16**, including:
 - new revision without significant changes



## v 1.2.167
released **2024-11-10**, including:
 - new revision without significant changes



## v 1.2.166
released **2024-11-06**, including:
 - new revision without significant changes



## v 1.2.165
released **2024-11-05**, including:
 - new revision without significant changes



## v 1.2.164
released **2024-11-05**, including:
 - new revision without significant changes



## v 1.2.163
released **2024-11-05**, including:
 - new revision without significant changes



## v 1.2.162
released **2024-11-03**, including:
 - new revision without significant changes



## v 1.2.161
released **2024-11-02**, including:
 - new revision without significant changes



## v 1.2.160
released **2024-11-02**, including:
 - new revision without significant changes



## v 1.2.159
released **2024-11-02**, including:
 - new revision without significant changes



## v 1.2.158
released **2024-11-01**, including:
 - new revision without significant changes



## v 1.2.157
released **2024-11-01**, including:
 - new revision without significant changes



## v 1.2.156
released **2024-11-01**, including:
 - new revision without significant changes



## v 1.2.155
released **2024-11-01**, including:
 - new revision without significant changes



## v 1.2.154
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.153
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.152
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.151
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.150
released **2024-10-31**, including:
 - new revision without significant changes



## v 1.2.149
released **2024-10-30**, including:
 - new revision without significant changes



## v 1.2.148
released **2024-10-30**, including:
 - new revision without significant changes



## v 1.2.147
released **2024-10-30**, including:
 - new revision without significant changes



## v 1.2.146
released **2024-10-30**, including:
 - new revision without significant changes



## v 1.2.145
released **2024-10-29**, including:
 - new revision without significant changes



## v 1.2.144
released **2024-10-29**, including:
 - new revision without significant changes



## v 1.2.143
released **2024-10-28**, including:
 - new revision without significant changes



## v 1.2.142
released **2024-10-28**, including:
 - new revision without significant changes



## v 1.2.141
released **2024-10-27**, including:
 - new revision without significant changes



## v 1.2.140
released **2024-10-27**, including:
 - new revision without significant changes



## v 1.2.139
released **2024-10-27**, including:
 - new revision without significant changes



## v 1.2.138
released **2024-10-27**, including:
 - new revision without significant changes



## v 1.2.137
released **2024-10-26**, including:
 - new revision without significant changes



## v 1.2.136
released **2024-10-26**, including:
 - new revision without significant changes



## v 1.2.135
released **2024-10-25**, including:
 - new revision without significant changes



## v 1.2.134
released **2024-10-25**, including:
 - new revision without significant changes



## v 1.2.133
released **2024-10-25**, including:
 - new revision without significant changes



## v 1.2.132
released **2024-10-25**, including:
 - new revision without significant changes



## v 1.2.131
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.130
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.129
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.128
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.127
released **2024-10-24**, including:
 - new revision without significant changes



## v 1.2.126
released **2024-10-23**, including:
 - new revision without significant changes



## v 1.2.125
released **2024-10-23**, including:
 - new revision without significant changes



## v 1.2.124
released **2024-10-23**, including:
 - new revision without significant changes



## v 1.2.123
released **2024-10-22**, including:
 - new revision without significant changes



## v 1.2.122
released **2024-10-22**, including:
 - new revision without significant changes



## v 1.2.121
released **2024-10-22**, including:
 - new revision without significant changes



## v 1.2.120
released **2024-10-20**, including:
 - new revision without significant changes



## v 1.2.119
released **2024-10-20**, including:
 - new revision without significant changes



## v 1.2.118
released **2024-10-19**, including:
 - new revision without significant changes



## v 1.2.117
released **2024-10-19**, including:
 - new revision without significant changes



## v 1.2.116
released **2024-10-19**, including:
 - new revision without significant changes



## v 1.2.115
released **2024-10-17**, including:
 - new revision without significant changes



## v 1.2.114
released **2024-10-16**, including:
 - new revision without significant changes



## v 1.2.113
released **2024-10-16**, including:
 - new revision without significant changes



## v 1.2.112
released **2024-10-16**, including:
 - new revision without significant changes



## v 1.2.111
released **2024-10-13**, including:
 - new revision without significant changes



## v 1.2.110
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.109
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.108
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.107
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.106
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.105
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.104
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.103
released **2024-10-12**, including:
 - new revision without significant changes



## v 1.2.102
released **2024-10-11**, including:
 - new revision without significant changes



## v 1.2.101
released **2024-10-11**, including:
 - new revision without significant changes



## v 1.2.100
released **2024-10-10**, including:
 - new revision without significant changes



## v 1.2.99
released **2024-10-10**, including:
 - new revision without significant changes



## v 1.2.98
released **2024-10-08**, including:
 - new revision without significant changes



## v 1.2.97
released **2024-10-07**, including:
 - new revision without significant changes



## v 1.2.96
released **2024-10-06**, including:
 - new revision without significant changes



## v 1.2.95
released **2024-10-03**, including:
 - new revision without significant changes



## v 1.2.94
released **2024-10-03**, including:
 - new revision without significant changes



## v 1.2.93
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.92
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.91
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.90
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.89
released **2024-09-30**, including:
 - new revision without significant changes



## v 1.2.88
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.87
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.86
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.85
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.84
released **2024-09-29**, including:
 - new revision without significant changes



## v 1.2.83
released **2024-09-26**, including:
 - new revision without significant changes



## v 1.2.82
released **2024-09-26**, including:
 - new revision without significant changes



## v 1.2.81
released **2024-09-26**, including:
 - new revision without significant changes



## v 1.2.80
released **2024-09-25**, including:
 - new revision without significant changes



## v 1.2.79
released **2024-09-23**, including:
 - new revision without significant changes



## v 1.2.78
released **2024-09-21**, including:
 - new revision without significant changes



## v 1.2.77
released **2024-09-21**, including:
 - new revision without significant changes



## v 1.2.76
released **2024-09-21**, including:
 - new revision without significant changes



## v 1.2.75
released **2024-09-15**, including:
 - new revision without significant changes



## v 1.2.74
released **2024-09-11**, including:
 - new revision without significant changes



## v 1.2.73
released **2024-09-09**, including:
 - new revision without significant changes



## v 1.2.72
released **2024-09-07**, including:
 - new revision without significant changes



## v 1.2.71
released **2024-09-07**, including:
 - new revision without significant changes



## v 1.2.70
released **2024-09-05**, including:
 - new revision without significant changes



## v 1.2.69
released **2024-09-03**, including:
 - new revision without significant changes



## v 1.2.68
released **2024-09-03**, including:
 - new revision without significant changes



## v 1.2.67
released **2024-08-07**, including:
 - new revision without significant changes



## v 1.2.66
released **2024-07-27**, including:
 - new revision without significant changes



## v 1.2.65
released **2024-07-27**, including:
 - new revision without significant changes



## v 1.2.64
released **2024-07-25**, including:
 - new revision without significant changes



## v 1.2.63
released **2024-07-24**, including:
 - new revision without significant changes



## v 1.2.62
released **2024-07-18**, including:
 - new revision without significant changes



## v 1.2.61
released **2024-07-18**, including:
 - new revision without significant changes



## v 1.2.60
released **2024-07-15**, including:
 - new revision without significant changes



## v 1.2.59
released **2024-07-14**, including:
 - new revision without significant changes



## v 1.2.58
released **2024-07-14**, including:
 - new revision without significant changes



## v 1.2.57
released **2024-07-14**, including:
 - new revision without significant changes



## v 1.2.56
released **2024-07-09**, including:
 - new revision without significant changes



## v 1.2.55
released **2024-06-11**, including:
 - new revision without significant changes



## v 1.2.54
released **2024-06-10**, including:
 - new revision without significant changes



## v 1.2.53
released **2024-06-10**, including:
 - new revision without significant changes



## v 1.2.52
released **2024-06-04**, including:
 - new revision without significant changes



## v 1.2.51
released **2024-06-04**, including:
 - new revision without significant changes



## v 1.2.50
released **2024-06-03**, including:
 - new revision without significant changes



## v 1.2.49
released **2024-06-03**, including:
 - new revision without significant changes



## v 1.2.48
released **2024-06-03**, including:
 - new revision without significant changes



## v 1.2.47
released **2024-05-13**, including:
 - new revision without significant changes



## v 1.2.46
released **2024-05-13**, including:
 - new revision without significant changes



## v 1.2.45
released **2024-05-13**, including:
 - new revision without significant changes



## v 1.2.44
released **2024-05-12**, including:
 - new revision without significant changes



## v 1.2.43
released **2024-05-11**, including:
 - new revision without significant changes



## v 1.2.42
released **2024-05-11**, including:
 - new revision without significant changes



## v 1.2.41
released **2024-05-11**, including:
 - new revision without significant changes



## v 1.2.40
released **2024-05-09**, including:
 - new revision without significant changes



## v 1.2.39
released **2024-05-09**, including:
 - new revision without significant changes



## v 1.2.38
released **2024-05-05**, including:
 - new revision without significant changes



## v 1.2.37
released **2024-05-05**, including:
 - new revision without significant changes



## v 1.2.36
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.35
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.34
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.33
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.32
released **2024-05-04**, including:
 - new revision without significant changes



## v 1.2.31
released **2024-05-02**, including:
 - new revision without significant changes



## v 1.2.30
released **2024-05-01**, including:
 - new revision without significant changes



## v 1.2.29
released **2024-04-29**, including:
 - new revision without significant changes



## v 1.2.28
released **2024-04-29**, including:
 - new revision without significant changes



## v 1.2.27
released **2024-04-26**, including:
 - new revision without significant changes



## v 1.2.26
released **2024-04-26**, including:
 - new revision without significant changes



## v 1.2.25
released **2024-04-25**, including:
 - new revision without significant changes



## v 1.2.24
released **2024-04-25**, including:
 - new revision without significant changes



## v 1.2.23
released **2024-04-25**, including:
 - new revision without significant changes



## v 1.2.22
released **2024-04-25**, including:
 - new revision without significant changes



## v 1.2.21
released **2024-04-22**, including:
 - new revision without significant changes



## v 1.2.20
released **2024-04-22**, including:
 - new revision without significant changes



## v 1.2.19
released **2024-04-21**, including:
 - new revision without significant changes



## v 1.2.18
released **2024-04-21**, including:
 - new revision without significant changes



## v 1.2.17
released **2024-04-21**, including:
 - new revision without significant changes



## v 1.2.16
released **2024-04-20**, including:
 - new revision without significant changes



## v 1.2.15
released **2024-04-20**, including:
 - new revision without significant changes



## v 1.2.14
released **2024-04-19**, including:
 - new revision without significant changes



## v 1.2.13
released **2024-04-19**, including:
 - new revision without significant changes



## v 1.2.12
released **2024-04-19**, including:
 - new revision without significant changes



## v 1.2.11
released **2024-04-18**, including:
 - new revision without significant changes



## v 1.2.10
released **2024-04-18**, including:
 - new revision without significant changes



## v 1.2.9
released **2024-04-18**, including:
 - new revision without significant changes



## v 1.2.8
released **2024-04-16**, including:
 - new revision without significant changes



## v 1.2.7
released **2023-12-07**, including:
 - new revision without significant changes



## v 1.2.6
released **2023-11-12**, including:
 - new revision without significant changes



## v 1.2.5
released **2023-10-18**, including:
 - new revision without significant changes



## v 1.2.4
released **2023-10-18**, including:
 - new revision without significant changes



## v 1.2.3
released **2023-10-18**, including:
 - new revision without significant changes



## v 1.2.2
released **2023-10-18**, including:
 - new revision without significant changes



## v 1.2.1
released **2023-10-14**, including:
 - new revision without significant changes



## v 1.2.0
released **2023-10-13**, including:
 - **new Feature**



## v 1.1.22
 - update

## v 1.0.21
 - last version before change log was added



