import React, { useState } from 'react'
import { IWidget } from 'ushell-modulebase'
import IconButton from '../controls/IconButton'
import { cx } from '../controls/controlStyles'
import Spinner from '../controls/Spinner'
import Icon from '../icons/Icon'
import { titleParameter } from './commonParameters'
import { fillAddress, moduleUrl } from './moduleAddress'
import { ModuleProblem, StandardModule } from './moduleDescription'
import { ModuleArea, ModuleProblems, moduleProblems } from './ModuleFrame'
import { useModuleContext } from './moduleRuntime'

type Permission =
  | 'scripts'
  | 'forms'
  | 'popups'
  | 'downloads'
  | 'ownData'
  | 'dialogs'
  | 'fullscreen'
  | 'clipboard'
  | 'camera'
  | 'microphone'
  | 'location'

interface WebPageModuleParameters {
  title?: string
  url: string
  permissions: Permission[]
  showToolbar: boolean
}

const sandbox: { [p in Permission]?: string } = {
  scripts: 'allow-scripts',
  forms: 'allow-forms',
  // a page opened by the page is an ordinary one
  popups: 'allow-popups allow-popups-to-escape-sandbox',
  downloads: 'allow-downloads',
  ownData: 'allow-same-origin',
  dialogs: 'allow-modals',
}
const features: { [p in Permission]?: string } = {
  fullscreen: 'fullscreen',
  clipboard: 'clipboard-read; clipboard-write',
  camera: 'camera',
  microphone: 'microphone',
  location: 'geolocation',
}

/**
 * The application is already shown in a frame with this address: many servers answer unknown addresses
 * with the application itself, it would open itself again and again.
 */
function showsItself(url: string): boolean {
  try {
    return (window.frameElement as HTMLIFrameElement | null)?.src === url
  } catch {
    return false
  }
}

const WebPageModule: React.FC<{ widget: IWidget }> = ({ widget }) => {
  const { parameters: p } = useModuleContext<WebPageModuleParameters>(
    widget,
    webPageModule.parameters,
  )
  const [version, setVersion] = useState(0)
  const [ready, setReady] = useState('')
  const problems: ModuleProblem[] = moduleProblems(
    widget,
    webPageModule.parameters,
    null,
    undefined,
  )
  let url: string | null = null
  if (problems.length == 0) {
    const address = fillAddress(p.url, widget.state.unitOfWork)
    url = moduleUrl(widget, address.url)
    address.missing.forEach((name) =>
      problems.push({
        parameter: 'url',
        message: `'url': there is no value for {${name}} in the unit of work. A command has to pass it on.`,
      }),
    )
    if (!url) problems.push({ parameter: 'url', message: `'url': '${p.url}' is no web address.` })
    else if (showsItself(url))
      problems.push({
        parameter: 'url',
        message: `'url': '${url}' leads to this application itself. The server probably does not know the address.`,
      })
  }
  if (problems.length > 0 || !url)
    return <ModuleProblems problems={problems} usecaseKey={widget.state.usecaseKey} />

  const key = `${version}|${url}`
  const valuesOf = (map: { [p in Permission]?: string }): string[] =>
    p.permissions.flatMap((name) => map[name] ?? [])
  return (
    <ModuleArea title={p.title}>
      <div className='flex min-h-48 flex-1 flex-col overflow-hidden rounded-panel border border-border'>
        {p.showToolbar && (
          <div className='flex items-center gap-1 border-0 border-b border-solid border-border bg-surface-sunken px-2 py-1'>
            <span className='min-w-0 flex-1 truncate text-xs text-fg-muted'>{url}</span>
            <IconButton
              label='Load again'
              size='small'
              icon={<Icon name='refresh-cw' />}
              onClick={() => setVersion((v) => v + 1)}
            />
            <IconButton
              label='Open in a new browser tab'
              size='small'
              icon={<Icon name='external-link' />}
              onClick={() => window.open(url!, '_blank', 'noopener,noreferrer')}
            />
          </div>
        )}
        <div className='relative min-h-0 flex-1'>
          {ready != key && (
            <div className='absolute inset-0 flex items-center justify-center'>
              <Spinner label='Loading the page' />
            </div>
          )}
          <iframe
            key={key}
            src={url}
            title={p.title ?? widget.state.title ?? url}
            sandbox={valuesOf(sandbox).join(' ')}
            allow={valuesOf(features).join('; ')}
            onLoad={() => setReady(key)}
            // pages without own background expect a white one
            className={cx('h-full w-full border-0 bg-white', ready != key && 'invisible')}
          />
        </div>
      </div>
    </ModuleArea>
  )
}

export const webPageModule: StandardModule = {
  widgetClass: 'web-page',
  aliases: ['iframe'],
  title: 'Web page',
  description:
    'Shows another web application or page in a frame. The other side has to allow it (X-Frame-Options, frame-ancestors), otherwise the frame stays empty.',
  category: 'Content',
  icon: 'globe',
  component: WebPageModule,
  parameters: [
    {
      name: 'url',
      title: 'Address',
      type: 'url',
      required: true,
      group: 'Data',
      description:
        'http or https; relative addresses start at the folder of the module.json, with / at the beginning at the server. {name} is replaced by the value of the unit of work, for example https://crm.example.com/customers/{recordKey}. No token is passed on.',
    },
    titleParameter,
    {
      name: 'showToolbar',
      title: 'Toolbar',
      type: 'boolean',
      default: false,
      group: 'Display',
      description: 'Shows the address with "Load again" and "Open in a new browser tab".',
    },
    {
      name: 'permissions',
      title: 'What the page may do',
      type: 'choices',
      default: ['scripts', 'forms', 'popups', 'downloads', 'ownData', 'fullscreen'],
      choices: [
        { value: 'scripts', label: 'Run scripts' },
        { value: 'forms', label: 'Send forms' },
        { value: 'popups', label: 'Open windows and tabs' },
        { value: 'downloads', label: 'Download files' },
        { value: 'ownData', label: 'Use its cookies and stored data' },
        { value: 'dialogs', label: 'Show message boxes' },
        { value: 'fullscreen', label: 'Fill the whole screen' },
        { value: 'clipboard', label: 'Use the clipboard' },
        { value: 'camera', label: 'Use the camera' },
        { value: 'microphone', label: 'Use the microphone' },
        { value: 'location', label: 'Know the location' },
      ],
      group: 'Behavior',
      description:
        'The page can never leave its frame. A page of the own server with scripts and ownData can do everything the application can.',
    },
  ],
  events: [],
  outputs: [],
}

export default WebPageModule
