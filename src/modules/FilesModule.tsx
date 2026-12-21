import React from 'react'
import { IWidget } from 'ushell-modulebase'
import AfsExplorer from '../files/AfsExplorer'
import { readOnlyParameter, titleParameter } from './commonParameters'
import {
  FileParameters,
  fileRuleParameters,
  fileServiceParameter,
  fileViewParameters,
  maxBytes,
  useFileStore,
} from './fileModules'
import { StandardModule } from './moduleDescription'
import { ModuleArea, ModuleProblems, moduleProblems } from './ModuleFrame'
import { updateUnitOfWork, useModuleContext, useViewState } from './moduleRuntime'

interface FilesModuleParameters extends FileParameters {
  title?: string
  directory?: string
  rootLabel: string
  folder?: string
}

interface FilesViewState {
  path: string
  view: 'list' | 'tiles'
}

const FilesModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const {
    parameters: p,
    manager,
    widget: latest,
  } = useModuleContext<FilesModuleParameters>(widget, filesModule.parameters)
  const { store, problems: serviceProblems } = useFileStore(manager, p.fileService, false)
  const { initial, save } = useViewState<FilesViewState>(latest)
  const state = React.useRef<FilesViewState>({
    path: initial.path ?? p.folder ?? '',
    view: initial.view ?? p.view,
  })
  const [start] = React.useState(state.current)
  const problems = [
    ...moduleProblems(widget, filesModule.parameters, null, undefined),
    ...serviceProblems,
  ]
  if (problems.length > 0 || !store)
    return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />

  const remember = (changes: Partial<FilesViewState>) => {
    state.current = { ...state.current, ...changes }
    save(state.current)
  }
  return (
    <ModuleArea title={p.title}>
      <div className='min-h-72 flex-1'>
        <AfsExplorer
          // another folder: everything starts over
          key={p.directory ?? ''}
          aria-label={p.title ?? p.rootLabel}
          store={store}
          directory={p.directory}
          rootLabel={p.rootLabel}
          defaultPath={start.path}
          onPathChange={(path) => remember({ path })}
          defaultView={start.view}
          onViewChange={(view) => remember({ view })}
          onSelectionChange={(items) => {
            const files: string[] = items.flatMap((i) =>
              i.kind == 'file' && i.document.key ? [i.document.key] : [],
            )
            const known: string[] = latest.current.state.unitOfWork?.selectedFiles ?? []
            if (JSON.stringify(known) != JSON.stringify(files))
              updateUnitOfWork(latest.current, { selectedFiles: files })
          }}
          preview={p.preview}
          showSearch={p.showSearch}
          showViewSwitch={p.showViewSwitch}
          accept={p.accept}
          maxSize={maxBytes(p)}
          readOnly={p.readOnly}
          height='100%'
        />
      </div>
    </ModuleArea>
  )
}

export const filesModule: StandardModule = {
  widgetClass: 'files',
  aliases: ['file-explorer'],
  title: 'File explorer',
  description:
    'Folders and files of a service: upload, preview, download, move, copy, rename, delete. For the documents of a record use documents.',
  category: 'Documents',
  icon: 'folder',
  component: FilesModule,
  parameters: [
    fileServiceParameter,
    {
      name: 'directory',
      title: 'Root folder',
      type: 'text',
      group: 'Data',
      description:
        'The user cannot leave this folder. That is no protection: the server decides who may read what. Default: the root of the service.',
    },
    {
      name: 'folder',
      title: 'Folder at the start',
      type: 'text',
      group: 'Data',
      perInstance: true,
      description: 'Path below the root folder, for example /2026/invoices.',
    },
    titleParameter,
    {
      name: 'rootLabel',
      title: 'Name of the root folder',
      type: 'text',
      default: 'Files',
      group: 'Display',
      description: 'Shown instead of the path of the root folder.',
    },
    ...fileViewParameters,
    ...fileRuleParameters,
    { ...readOnlyParameter, description: 'Only show and download.' },
  ],
  events: [],
  outputs: [
    {
      name: 'selectedFiles',
      title: 'Selected files',
      description: 'List of the keys of the selected files; the first one is selectedFiles.0.',
    },
  ],
}

export default FilesModule
