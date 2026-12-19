import React, { useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { ColorMode, loadShellSettings } from './components/shell-layout/ShellSettings'
import ReactDOM from 'react-dom/client'

/*
 * Global elements (notifications, dialogs) are kept in a module-level store, so elements added
 * before a container was mounted are not lost. The most recently mounted GlobalElementsContainer
 * renders them (as before, where the last registered container received the elements).
 */

type GlobalElementsSnapshot = {
  elements: { [id: string]: React.JSX.Element }
  activeContainerToken: number | null
}

let snapshot: GlobalElementsSnapshot = { elements: {}, activeContainerToken: null }
const listeners = new Set<() => void>()
const mountedContainerTokens: number[] = []
let containerTokenCounter = 0

function emitChange() {
  listeners.forEach((l) => l())
}

function setSnapshot(newSnapshot: GlobalElementsSnapshot) {
  snapshot = newSnapshot
  emitChange()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot(): GlobalElementsSnapshot {
  return snapshot
}

function registerContainer(token: number) {
  mountedContainerTokens.push(token)
  setSnapshot({ ...snapshot, activeContainerToken: token })
}

function unregisterContainer(token: number) {
  const index = mountedContainerTokens.lastIndexOf(token)
  if (index >= 0) mountedContainerTokens.splice(index, 1)
  const active =
    mountedContainerTokens.length > 0
      ? mountedContainerTokens[mountedContainerTokens.length - 1]
      : null
  setSnapshot({ ...snapshot, activeContainerToken: active })
}

let globalElementRoot: ReactDOM.Root | null = null

/** The host element for global elements: an existing '#root2' or a div appended to the body. */
function getOrCreateHostElement(): HTMLElement {
  let host: HTMLElement | null = document.getElementById('root2')
  if (!host) {
    host = document.createElement('div')
    host.id = 'root2'
    document.body.appendChild(host)
  }
  return host
}

function ensureGlobalElementRoot() {
  if (globalElementRoot) return
  globalElementRoot = ReactDOM.createRoot(getOrCreateHostElement())
  globalElementRoot.render(<GlobalElementsContainer></GlobalElementsContainer>)
}

/** Adds an element and makes sure a container exists that renders it. */
export function addGlobalElement2(id: string, element: React.JSX.Element) {
  ensureGlobalElementRoot()
  addGlobalElement(id, element)
}

/** @deprecated use addGlobalElement2 (identical behaviour, the container is created only once) */
export function addGlobalElement3(id: string, element: React.JSX.Element) {
  addGlobalElement2(id, element)
}

/** Adds an element; it is shown by the active GlobalElementsContainer (also one mounted later). */
export function addGlobalElement(id: string, element: React.JSX.Element) {
  if (id in snapshot.elements) return
  setSnapshot({ ...snapshot, elements: { ...snapshot.elements, [id]: element } })
}

export function removeGlobalElement(id: string) {
  if (!(id in snapshot.elements)) return
  const elements = { ...snapshot.elements }
  delete elements[id]
  setSnapshot({ ...snapshot, elements })
}

export function forceGlobalElement(el: React.JSX.Element) {
  const root2 = ReactDOM.createRoot(getOrCreateHostElement())
  root2.render(el)
}

const GlobalElementsContainer: React.FC<{ id?: string; el?: React.JSX.Element }> = ({ id, el }) => {
  const [token] = useState(() => ++containerTokenCounter)
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  useLayoutEffect(() => {
    if (id && el) addGlobalElement(id, el)
    registerContainer(token)
    return () => unregisterContainer(token)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  if (current.activeContainerToken !== token) return null

  const elements = current.elements
  return (
    <div className={loadShellSettings().colorMode == ColorMode.Dark ? 'dark' : ''}>
      {Object.keys(elements).map((gek) => (
        <div key={gek} className='bg-content dark:bg-contentDark dark:text-textonedark'>
          {elements[gek]}
        </div>
      ))}
    </div>
  )
}

export default GlobalElementsContainer
