import React from 'react'

import Guifad from './components/guifad/_Templates/Guifad'
import GuifadFuse from './components/guifad/_Templates/GuifadFuse'
import Table from './components/guifad/_Organisms/Table'
import { TableColumn } from './components/guifad/_Organisms/Table'
import MultiSelectFilter from './_Molecules/MultiSelectFilter'
import ShellLayout from './components/shell-layout/_Templates/ShellLayout'
import { ShellMenu } from './components/shell-layout/ShellMenu'
import { FuseDataStore } from './data/FuseDataStore'
import { FuseDataSourceBody } from './data/FuseDataSourceBody'
import { FuseDataSourceRoute } from './data/FuseDataSourceRoute'
import { ReportManager1, ReportManager } from './components/report/_Templates/ReportManager'
import ReportEditor from './components/report/_Organisms/ReportEditor'
import ReportExplorer from './components/report/_Organisms/ReportExplorer'
import ReportResultViewer from './components/report/_Organisms/ReportResultViewer'
import ReportChart from './components/report/_Molecules/ReportChart'
import ReportTable from './components/report/_Molecules/ReportTable'
import ReportChartEditor from './components/report/_Molecules/ReportChartEditor'
import TabControl from './_Organisms/TabControl'
import AccordionMenu from './_Molecules/AccordionMenu'
import UForm from './components/guifad/_Molecules/UForm'
import UForm1 from './components/guifad/_Molecules/UForm1'
import EntityForm from './components/guifad/_Organisms/EntityForm'
import EntityTable from './components/guifad/_Organisms/EntityTable'
import GlobalElementsContainer from './GlobalElementsContainer'
import { getIcon } from './utils/IconLib'
import { applyFilter, applyPaging, applySorting } from './utils/LogicUtils'
import MultiButton from './_Atoms/MultiButton'
import { createServiceProxy } from './data/ServiceFactory'

export { ShellMenu }
export { Guifad }
export { GuifadFuse }
export { Table }
export { MultiSelectFilter }
export { ShellLayout }
export { FuseDataStore }
export {
  FuseRequestError,
  SchemaRootLoadError,
  normalizeFilterForBackend,
} from './data/FuseDataStore'
export { FieldOperators } from './data/FieldOperators'
export { FuseDataSourceBody }
export { FuseDataSourceRoute }
export { ReportManager }
export { ReportManager1 }
export { ReportEditor, ReportExplorer, ReportResultViewer, ReportChartEditor }
export { ReportChart }
export { ReportTable }
export { TabControl }
export { AccordionMenu }
export { UForm }
export { UForm1 }
export { EntityForm }
export { EntityTable }
export { getIcon }
export { MultiButton }
export { applyFilter, applyPaging, applySorting }
export { createServiceProxy }

export * from './components/shell-layout/_Templates/ShellLayout'

// ---- building blocks for module UIs (import from the package root, never from dist/esm|cjs) ----
// inputs & selection
export { default as InputField } from './components/guifad/_Atoms/InputField'
export { default as DropdownSelect } from './_Atoms/DropdownSelect'
export { default as DropdownMultiSelect } from './_Atoms/DropdownMultiSelect'
export type { DropdownMultiSelectHandle } from './_Atoms/DropdownMultiSelect'
export { default as MultiSelect } from './_Atoms/MultiSelect'
export type { Option } from './_Atoms/MultiSelect'
export { default as DropdownButton } from './_Atoms/DropdownButton'
export { default as SearchBar } from './_Molecules/SearchBar'
// navigation & layout
export { TabControl1, TabItem } from './_Organisms/TabControl'
export { default as Menu, Menu1, MenuItem } from './_Molecules/Menu'
export type { MenuItemType } from './_Molecules/Menu'
export { TreeView1 } from './_Molecules/TreeView'
export type { TreeNode, TreeNodeRenderData, ExpandTrigger } from './_Molecules/TreeView'
export { default as MultiPanelLayout, PanelItem } from './_Organisms/MultiPanelLayout'
export * from './icons'
export * from './boards'
export * from './wizard'
export * from './files'
export * from './import'
export * from './calendar'
export * from './modules'
export * from './frame'
// overlays & feedback
/** @deprecated use Dialog (same component family, new props: open, onClose, footer, size) */
export { default as Modal } from './_Atoms/Modal3'
/** @deprecated legacy dialog helpers - use <Dialog> or confirmDialog() */
export { showDialog, showDialog2 } from './_Molecules/Dialog'
/** @deprecated use showToast */
export {
  default as Notification,
  showNotification,
  showNotification1,
} from './_Molecules/Notification'
export type { NotificationLevel } from './_Molecules/Notification'
/** @deprecated use Dialog */
export { default as ModalOld } from './_deprecated/ModalOld'
/** @deprecated use Dialog */
export { default as Modal2Old } from './_deprecated/Modal2Old'
export { AnchoredToast } from './_Atoms/AnchoredToast'
export { default as LoadingScreen } from './_Molecules/LoadingScreen'
export { default as ErrorScreen } from './_Molecules/ErrorScreen'
// data
export type { TableColumn, TableColors } from './components/guifad/_Organisms/Table'
export { default as EntitySelection } from './_Organisms/EntitySelection'
export { LocalStoreDataSourceManager } from './data/LocalDataSourceManager'

// shell building blocks (used by the U-Shell itself; no deep imports into dist/esm or dist/cjs)
export {
  MenuItem as ShellMenuItem,
  findMenuItem,
  findParentItem,
  getCommandItems,
} from './components/shell-layout/ShellMenu'
export type {
  MenuItemType as ShellMenuItemType,
  TopBarItem,
  ShellUser,
} from './components/shell-layout/ShellMenu'
export {
  ShellMenuState,
  loadShellMenuStates,
  saveShellMenuState,
  loadActiveShellMenuState,
  setActiveShellMenuState,
} from './components/shell-layout/ShellMenuState'
export type { MenuItemState } from './components/shell-layout/ShellMenuState'
export {
  ColorMode,
  LayoutMode,
  loadShellSettings,
  saveShellSettings,
  hasStoredShellSettings,
} from './components/shell-layout/ShellSettings'
export type { ShellSettings } from './components/shell-layout/ShellSettings'
export { default as GuifadModule } from './components/guifad/_Templates/GuifadModule'
export { EntityTable1 } from './components/guifad/_Organisms/EntityTable'
// GuiFAD navigation parts (anatomy 2025) - the Guifad engine is built from them
export { default as GuifadBreadcrumbs } from './components/guifad/navigation/GuifadBreadcrumbs'
export type { GuifadLevel } from './components/guifad/navigation/GuifadBreadcrumbs'
export { default as GuifadStructureTree } from './components/guifad/navigation/GuifadStructureTree'
export { default as GuifadStack } from './components/guifad/navigation/GuifadStack'
export type { GuifadStackEntry } from './components/guifad/navigation/GuifadStack'
export { default as GuifadMiniDetails } from './components/guifad/navigation/GuifadMiniDetails'
export { default as GuifadSubItemsList } from './components/guifad/navigation/GuifadSubItemsList'
export {
  subEntitiesOf,
  embeddedSubEntitiesOf,
  typeLabelOf,
  recordLabelOf,
} from './components/guifad/navigation/guifadModel'
export { default as GuifadEmbeddedSubEntity } from './components/guifad/navigation/GuifadEmbeddedSubEntity'
export type { GuifadSubEntity } from './components/guifad/navigation/guifadModel'
export { getParentFilter, getParentKey, setParentId } from './data/DataSourceService'
export { LocalStoreDataSource } from './data/LocalStoreDataSource'
export { default as ChevronDownIcon } from './_Icons/ChevrodnDownIcon'
export { default as CogWheelIcon } from './components/shell-layout/_Icons/CogWheelIcon'

// ---- step 6.0: complete public surface (components and contracts used by modules via deep imports) ----
// data sources & schema
export { EntitySchemaService } from './data/EntitySchemaService'
export type { IDataSourceManagerWidget } from './components/guifad/_Templates/IDataSourceManagerWidget'
export { ObjectGraphDataSource } from './data/ObjectGraphDataSource'
export { ObjectGraphDataSourceManager } from './data/ObjectGraphDataSourceManager'
export { default as EntityTableModule } from './components/guifad/_Templates/EntityTableModule'
// reports
export type { IReportRepository } from './components/report/IReportRepository'
export type { IReportService, ReportResult } from './components/report/IReportService'
export { ReportDefinition, ReportChartDefinition } from './components/report/ReportDefinition'
export type { ChartType } from './components/report/ReportDefinition'
export { ReportServiceConnector } from './components/report/ReportServiceConnector'
export { DataSourceReportService } from './components/report/DataSourceReportService'
export type { DataSourceReportServiceOptions } from './components/report/DataSourceReportService'
export { evaluateReport, reportRowFilter } from './components/report/reportEvaluation'
export { describeReportKey } from './components/report/ReportUtils'
export { useReportFavorites } from './components/report/reportFavorites'
export { LocalStorageReportRepository } from './components/report/LocalStorageReportRepository'
export { default as ReportDonutChart } from './components/report/_Molecules/ReportDonutChart'
export { getReportColor } from './components/report/ReportColors'

// ---- step 6.1: theming (look presets, primary color, density, color mode; see styles/theme.css) ----
export {
  applyUShellTheme,
  getAppliedUShellTheme,
  resolveUShellTheme,
  isUShellLook,
  isValidCssColor,
  ushellLooks,
  ushellPrimaryColors,
  defaultUShellPrimaryColor,
} from './theming/UShellTheme'
export type {
  UShellLook,
  UShellDensity,
  UShellColorMode,
  UShellThemeOptions,
  UShellCiDescription,
} from './theming/UShellTheme'

// ---- controls (design system building blocks)
export * from './controls'
export * from './charts'
export * from './binding'
export { default as Popover } from './controls/Popover'
export type { PopoverProps } from './controls/Popover'
export { default as MenuButton, MenuList } from './controls/MenuButton'
export type { MenuButtonProps, MenuItem as MenuButtonItem } from './controls/MenuButton'
export { default as SplitButton } from './controls/SplitButton'
export type { SplitButtonProps } from './controls/SplitButton'
