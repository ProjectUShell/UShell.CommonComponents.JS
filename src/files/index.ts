/* Files: select, upload, list, preview - for records of a data source or folders of an AFS repository. */
export { default as FileDropZone } from './FileDropZone'
export type { FileDropZoneProps } from './FileDropZone'
export { default as FileInput } from './FileInput'
export type { FileInputProps } from './FileInput'
export { default as FileUpload, FileUploadList } from './FileUpload'
export type { FileUploadProps, FileUploadListProps } from './FileUpload'
export { useFileUpload } from './useFileUpload'
export type {
  FileUploadController,
  FileUploadItem,
  FileUploadState,
  FileUploadTask,
  UseFileUploadOptions,
} from './useFileUpload'
export { default as FilePreview, FilePreviewContent, downloadDocument } from './FilePreview'
export type { FilePreviewProps, FilePreviewContentProps, LoadFileContent } from './FilePreview'
export { default as DocumentList } from './DocumentList'
export type { DocumentListProps, DocumentListView } from './DocumentList'
export { default as DataSourceDocuments } from './DataSourceDocuments'
export type { DataSourceDocumentsProps } from './DataSourceDocuments'
export { default as AfsDocuments } from './AfsDocuments'
export type { AfsDocumentsProps } from './AfsDocuments'
export { default as AfsExplorer } from './AfsExplorer'
export type { AfsExplorerProps } from './AfsExplorer'
export type { AfsItem } from './explorer/afsOperations'
export { deleteDocument, documentFieldsOf, saveDocument, saveDocuments } from './documentRecords'
export type {
  DocumentFields,
  DocumentParent,
  DocumentTarget,
  SaveDocumentsResult,
} from './documentRecords'
export { createHttpFileStore, createMemoryFileStore } from './fileStore'
export type {
  FileStore,
  FileTransferOptions,
  FileUploadOptions,
  HttpFileStoreOptions,
} from './fileStore'
export { createAfsFileStore } from './afsFileStore'
export type {
  AfsAttributes,
  AfsCapabilities,
  AfsFileStore,
  AfsFileStoreOptions,
  AfsFolders,
} from './afsFileStore'
export {
  checkFile,
  contentTypeOf,
  describeAccept,
  describeRules,
  fileExtension,
  fileIconOf,
  fileKindOf,
  fileNameError,
  formatFileSize,
  matchesAccept,
  saveBlobAs,
  uniqueFileName,
} from './fileModel'
export type { DocumentInfo, FileKind, FileRules } from './fileModel'
