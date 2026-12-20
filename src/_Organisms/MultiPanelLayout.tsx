import React, { useState, useRef, useEffect } from 'react'
import { loadJson, saveJson } from '../_Utilities/SafeStorage'
import ArrowUpIcon2 from '../_Icons/ArrowUpIcon2'
import Bars3Icon from '../_Icons/Bars3Icon'
import IconButton from '../controls/IconButton'
import { cx } from '../controls/controlStyles'

export class PanelItem {
  icon: React.ReactNode
  content: React.ReactNode
  title: string = ''
}

class PanelItemInfo {
  title: string = ''
  container: 'left' | 'right' = 'left'
  icon: React.ReactNode
}

const defaultStorageKey = 'multiPanelLayout'

function loadStoredLayout(storageKey: string): { left: string[]; right: string[] } {
  const stored: any = loadJson<any>(storageKey, null)
  const toStringArray = (v: any): string[] =>
    Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  if (!stored || typeof stored !== 'object') return { left: [], right: [] }
  return { left: toStringArray(stored.left), right: toStringArray(stored.right) }
}

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0
  if (!Number.isFinite(index) || index < 0) return 0
  return Math.min(index, length - 1)
}

const MultiPanelLayout: React.FC<{
  topPanelContent?: React.ReactNode
  initialLeftPanelContent?: React.ReactNode | PanelItem[]
  setLeftPanelContent?: (value: React.ReactNode | PanelItem[]) => void
  bottomPanelContent?: React.ReactNode
  initialRightPanelContent?: React.ReactNode | PanelItem[]
  setRightPanelContent?: (value: React.ReactNode | PanelItem[]) => void
  leftCollapsable?: boolean
  rightCollapsable?: boolean
  leftCollapsedMode?: 'arrow' | 'smallBar' | 'smallTabs' | 'none'
  rightCollapsedMode?: 'arrow' | 'smallBar' | 'smallTabs' | 'none'
  mainContent: React.ReactNode
  classNameButtons?: string
  classNameSplitter?: string
  classNameBorder?: string
  leftVisible?: boolean
  rightVisible?: boolean
  topVisible?: boolean
  bottomVisible?: boolean
  setLeftVisible?: (value: boolean) => void
  setRightVisible?: (value: boolean) => void
  setTopVisible?: (value: boolean) => void
  setBottomVisible?: (value: boolean) => void
  /**
   * localStorage key under which the assignment of the panel items to the left/right panel is stored.
   * Set a distinct key when several MultiPanelLayouts are used (default 'multiPanelLayout').
   */
  storageKey?: string
}> = ({
  topPanelContent,
  initialLeftPanelContent,
  bottomPanelContent,
  initialRightPanelContent,
  mainContent,
  classNameButtons,
  classNameBorder = 'border-border',
  classNameSplitter,
  leftCollapsable = true,
  rightCollapsable = true,
  leftCollapsedMode = 'arrow',
  rightCollapsedMode = 'arrow',
  leftVisible = true,
  rightVisible = true,
  topVisible = true,
  bottomVisible = true,
  setLeftVisible,
  setRightVisible,
  setTopVisible,
  setBottomVisible,
  storageKey = defaultStorageKey,
}) => {
  const [isTopPanelVisible, setTopPanelVisible] = useState(true)
  const [isLeftPanelVisible1, setLeftPanelVisible1] = useState(true)
  const [isBottomPanelVisible, setBottomPanelVisible] = useState(true)
  const [isRightPanelVisible1, setRightPanelVisible1] = useState(true)

  const [resizing, setResizing] = useState(false)

  const [leftPanelIndex, setLeftPanelIndex] = useState(0)
  const [rightPanelIndex, setRightPanelIndex] = useState(0)

  const [topPanelHeight, setTopPanelHeight] = useState('20%')
  const [leftPanelWidth, setLeftPanelWidth] = useState('20%')
  const [bottomPanelHeight, setBottomPanelHeight] = useState('20%')
  const [rightPanelWidth, setRightPanelWidth] = useState('20%')

  const topPanelRef = useRef<HTMLDivElement>(null)
  const leftPanelRef = useRef<HTMLDivElement>(null)
  const bottomPanelRef = useRef<HTMLDivElement>(null)
  const rightPanelRef = useRef<HTMLDivElement>(null)

  const [leftPanelContent, setLeftPanelContent] = useState<React.ReactNode | PanelItemInfo[]>(
    getInitialLeftPanelContent(),
  )
  const [rightPanelContent, setRightPanelContent] = useState<React.ReactNode | PanelItemInfo[]>(
    getInitialRightPanelContent(),
  )

  const [contextMenu, setContextMenu] = useState<{
    visible: boolean
    x: number
    y: number
    panel: 'left' | 'right'
    index: number
  }>({ visible: false, x: 0, y: 0, panel: 'left', index: -1 })

  const contextMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!Array.isArray(leftPanelContent)) return
    if (!Array.isArray(rightPanelContent)) return
    saveJson(storageKey, {
      left: leftPanelContent.map((x) => x.title),
      right: rightPanelContent.map((x) => x.title),
    })
  }, [leftPanelContent, rightPanelContent, storageKey])

  // the context menu closes on outside click and Escape (not only on mouse leave)
  useEffect(() => {
    if (!contextMenu.visible) return
    const onMouseDown = (e: MouseEvent) => {
      if (contextMenuRef.current && contextMenuRef.current.contains(e.target as Node)) return
      handleCloseContextMenu()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc') handleCloseContextMenu()
    }
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [contextMenu.visible])

  // useEffect(() => {
  //   setR((x) => x + 1)
  // }, [initialLeftPanelContent, initialRightPanelContent])

  /** keyboard resizing of a splitter (arrows by 16px, Shift 64px) */
  const handleSplitterKey = (
    e: React.KeyboardEvent,
    direction: 'top' | 'left' | 'bottom' | 'right',
  ) => {
    const step: number = e.shiftKey ? 64 : 16
    const horizontal: boolean = direction == 'left' || direction == 'right'
    const grow: string =
      direction == 'left'
        ? 'ArrowRight'
        : direction == 'right'
          ? 'ArrowLeft'
          : direction == 'top'
            ? 'ArrowDown'
            : 'ArrowUp'
    const shrink: string =
      direction == 'left'
        ? 'ArrowLeft'
        : direction == 'right'
          ? 'ArrowRight'
          : direction == 'top'
            ? 'ArrowUp'
            : 'ArrowDown'
    if (e.key != grow && e.key != shrink) return
    e.preventDefault()
    const ref = {
      top: topPanelRef,
      left: leftPanelRef,
      bottom: bottomPanelRef,
      right: rightPanelRef,
    }[direction]
    // start from the set size (the panel animates, its measured size lags behind quick key presses)
    const set: string = {
      top: topPanelHeight,
      left: leftPanelWidth,
      bottom: bottomPanelHeight,
      right: rightPanelWidth,
    }[direction]
    const current: number = set.endsWith('px')
      ? parseFloat(set)
      : (horizontal ? ref.current?.offsetWidth : ref.current?.offsetHeight) || 0
    const next: string = Math.max(0, current + (e.key == grow ? step : -step)) + 'px'
    if (direction == 'top') setTopPanelHeight(next)
    else if (direction == 'left') setLeftPanelWidth(next)
    else if (direction == 'bottom') setBottomPanelHeight(next)
    else setRightPanelWidth(next)
  }

  /** props of a splitter: mouse and keyboard resizing, announced as separator */
  const splitterProps = (direction: 'top' | 'left' | 'bottom' | 'right') => ({
    role: 'separator',
    tabIndex: 0,
    'aria-orientation': (direction == 'left' || direction == 'right'
      ? 'vertical'
      : 'horizontal') as 'vertical' | 'horizontal',
    'aria-label': `Resize ${direction} panel`,
    onMouseDown: (e: React.MouseEvent) => handleMouseDown(e, direction),
    onKeyDown: (e: React.KeyboardEvent) => handleSplitterKey(e, direction),
  })

  const handleMouseDown = (e: React.MouseEvent, direction: string) => {
    const startX = e.clientX
    const startY = e.clientY
    const startHeightTop = topPanelRef.current?.offsetHeight || 0
    const startHeightBottom = bottomPanelRef.current?.offsetHeight || 0
    const startWidthLeft = leftPanelRef.current?.offsetWidth || 0
    const startWidthRight = rightPanelRef.current?.offsetWidth || 0

    const handleMouseMove = (e: MouseEvent) => {
      // console.log('handleMouseMove', e.clientX, e.clientY)
      e.preventDefault()
      e.stopPropagation()
      setResizing(true)
      if (direction === 'top') {
        const newHeight = startHeightTop + (e.clientY - startY)
        setTopPanelHeight(`${newHeight}px`)
      } else if (direction === 'left') {
        const newWidth = startWidthLeft + (e.clientX - startX)
        setLeftPanelWidth(`${newWidth}px`)
      } else if (direction === 'bottom') {
        const newHeight = startHeightBottom - (e.clientY - startY)
        setBottomPanelHeight(`${newHeight}px`)
      } else if (direction === 'right') {
        const newWidth = startWidthRight - (e.clientX - startX)
        setRightPanelWidth(`${newWidth}px`)
      }
    }

    const handleMouseUp = () => {
      setResizing(false)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  function getInitialLeftPanelContent(): React.ReactNode | PanelItemInfo[] {
    // null instead of <></>: a fragment is truthy and an empty panel would be rendered
    if (!initialLeftPanelContent) return null
    if (!Array.isArray(initialLeftPanelContent)) return initialLeftPanelContent
    const multiPanelLayout: { left: string[]; right: string[] } = loadStoredLayout(storageKey)
    const result: PanelItemInfo[] = []
    initialLeftPanelContent.forEach((item, index) => {
      if (!multiPanelLayout.right.includes(item.title)) {
        result.push({
          title: item.title,
          container: 'left',
          icon: item.icon,
        })
      }
    })
    multiPanelLayout.left.forEach((item) => {
      if (result.map((x) => x.title).includes(item)) return
      const foundItem = initialLeftPanelContent.find((x) => x.title === item)
      if (foundItem) {
        result.push({
          title: foundItem.title,
          container: 'left',
          icon: foundItem.icon,
        })
      }
      if (!initialRightPanelContent) return
      if (!Array.isArray(initialRightPanelContent)) return
      const foundItemR = initialRightPanelContent.find((x) => x.title === item)
      if (foundItemR) {
        result.push({
          title: foundItemR.title,
          container: 'right',
          icon: foundItemR.icon,
        })
      }
    })

    return result
  }

  function getInitialRightPanelContent(): React.ReactNode | PanelItemInfo[] {
    if (!initialRightPanelContent) return null
    if (!Array.isArray(initialRightPanelContent)) return initialRightPanelContent
    const multiPanelLayout: { left: string[]; right: string[] } = loadStoredLayout(storageKey)
    const result: PanelItemInfo[] = []
    initialRightPanelContent.forEach((item, index) => {
      if (!multiPanelLayout.left.includes(item.title)) {
        result.push({ title: item.title, container: 'right', icon: item.icon })
      }
    })
    multiPanelLayout.right.forEach((item) => {
      if (result.map((x) => x.title).includes(item)) return
      const foundItem = initialRightPanelContent.find((x) => x.title === item)
      if (foundItem) {
        result.push({
          title: foundItem.title,
          container: 'right',
          icon: foundItem.icon,
        })
      }
      if (!initialLeftPanelContent) return
      if (!Array.isArray(initialLeftPanelContent)) return
      const foundItemR = initialLeftPanelContent.find((x) => x.title === item)
      if (foundItemR) {
        result.push({ title: foundItemR.title, container: 'left', icon: foundItemR.icon })
      }
    })
    return result
  }

  const handleContextMenu = (e: React.MouseEvent, panel: 'left' | 'right', index: number) => {
    e.preventDefault()
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY, panel, index })
  }

  /**
   * Moves a panel item to the other panel (immutable updates, the state arrays are never mutated).
   * Returns false when nothing was moved (invalid index, panel content is no item list).
   */
  function moveItemToOtherPanel(sourcePanel: 'left' | 'right', index: number): boolean {
    if (!Array.isArray(leftPanelContent) || !Array.isArray(rightPanelContent)) return false
    const source: PanelItemInfo[] = sourcePanel === 'left' ? leftPanelContent : rightPanelContent
    const target: PanelItemInfo[] = sourcePanel === 'left' ? rightPanelContent : leftPanelContent
    if (!Number.isInteger(index) || index < 0 || index >= source.length) return false
    const item: PanelItemInfo | undefined = source[index]
    if (!item) return false

    const newSource: PanelItemInfo[] = source.filter((_, i) => i !== index)
    const newTarget: PanelItemInfo[] = [...target, item]
    const sourceActiveIndex: number = sourcePanel === 'left' ? leftPanelIndex : rightPanelIndex
    // keep the active item of the source panel active (it shifts when an earlier item was removed)
    const newSourceIndex: number = clampIndex(
      index < sourceActiveIndex ? sourceActiveIndex - 1 : sourceActiveIndex,
      newSource.length,
    )
    // the moved item becomes the active item of the target panel
    const newTargetIndex: number = newTarget.length - 1

    if (sourcePanel === 'left') {
      setLeftPanelContent(newSource)
      setRightPanelContent(newTarget)
      setLeftPanelIndex(newSourceIndex)
      setRightPanelIndex(newTargetIndex)
    } else {
      setRightPanelContent(newSource)
      setLeftPanelContent(newTarget)
      setRightPanelIndex(newSourceIndex)
      setLeftPanelIndex(newTargetIndex)
    }
    return true
  }

  const handleMoveToOtherPanel = () => {
    const { panel, index } = contextMenu
    moveItemToOtherPanel(panel, index)
    setContextMenu({ visible: false, x: 0, y: 0, panel: 'left', index: -1 })
  }

  const handleCloseContextMenu = () => {
    setContextMenu({ visible: false, x: 0, y: 0, panel: 'left', index: -1 })
  }

  const isLeftPanelVisible: boolean =
    leftCollapsedMode == 'none' ? leftVisible : isLeftPanelVisible1
  const isRightPanelVisible: boolean =
    rightCollapsedMode == 'none' ? rightVisible : isRightPanelVisible1

  const setLeftPanelVisible = (value: boolean) => {
    if (leftCollapsedMode == 'none') {
      setLeftVisible && setLeftVisible(value)
    } else {
      setLeftPanelVisible1(value)
    }
  }

  function getLeftPanelContent(): React.ReactNode {
    if (Array.isArray(leftPanelContent)) {
      const activeItem: PanelItemInfo | undefined =
        leftPanelContent[clampIndex(leftPanelIndex, leftPanelContent.length)]
      if (!activeItem) return null
      return (
        <div className='flex flex-col h-full'>
          <div className='h-full'>
            <div className='flex flex-col items-center h-full  border-0'>
              <div className='self-start flex justify-start pt-2 pb-1 pl-4 text-xs font-semibold uppercase tracking-wide text-fg-muted'>
                {activeItem.title}
              </div>
              {findPanelItem(activeItem)?.content}
            </div>
          </div>
        </div>
      )
    } else {
      return leftPanelContent
    }
  }

  /** finds the original PanelItem (with its content) of a (possibly moved) panel item */
  function findPanelItem(item: PanelItemInfo): PanelItem | undefined {
    const items = item.container == 'left' ? initialLeftPanelContent : initialRightPanelContent
    if (!Array.isArray(items)) return undefined
    return (items as PanelItem[]).find((x) => x.title == item.title)
  }

  function getLeftTabs(): React.ReactNode[] {
    if (Array.isArray(leftPanelContent) && leftPanelContent.length == 0) {
      return [
        <button
          type='button'
          key='dummy'
          id={'leftPanelTabDummy'}
          aria-label={'Toggle left panel'}
          title={'Toggle left panel'}
          className='flex items-center rounded-control p-1 text-fg-muted outline-none hover:bg-hover hover:text-fg focus-visible:ushell-focus'
          onClick={() => {
            setLeftPanelVisible(!isLeftPanelVisible)
          }}
        >
          <Bars3Icon></Bars3Icon>
        </button>,
      ]
    }
    if (!Array.isArray(leftPanelContent)) return []
    const activeLeftIndex: number = clampIndex(leftPanelIndex, leftPanelContent.length)
    return leftPanelContent.map((item, index) => {
      return (
        <button
          type='button'
          key={item.title}
          id={'leftPanelTab' + index}
          aria-label={item.title}
          title={item.title}
          aria-pressed={index == activeLeftIndex && isLeftPanelVisible}
          className={cx(
            'flex items-center rounded-control p-1 outline-none hover:bg-hover hover:text-fg focus-visible:ushell-focus',
            index == activeLeftIndex
              ? isLeftPanelVisible
                ? 'border-l-2 rounded-none border-primary text-fg'
                : 'pl-1.5 text-fg'
              : 'pl-1.5 text-fg-muted',
          )}
          draggable
          onDragStart={(e) => handleDragStart(e, 'left', index)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.stopPropagation()
            handleDrop(e, 'left')
          }}
          onContextMenu={(e) => handleContextMenu(e, 'left', index)}
          onClick={() => {
            if (activeLeftIndex == index) {
              setLeftPanelVisible(!isLeftPanelVisible)
            }
            if (!isLeftPanelVisible) setLeftPanelVisible(true)
            setLeftPanelIndex(index)
          }}
        >
          {item.icon}
        </button>
      )
    })
  }

  const setRightPanelVisible = (value: boolean) => {
    if (rightCollapsedMode == 'none') {
      setRightVisible && setRightVisible(value)
    } else {
      setRightPanelVisible1(value)
    }
  }

  function getRightPanelContent(): React.ReactNode {
    if (Array.isArray(rightPanelContent)) {
      const activeRightIndex: number = clampIndex(rightPanelIndex, rightPanelContent.length)
      return (
        <div>
          {rightPanelContent.map((item, index) => {
            return (
              <div key={item.title}>
                {index == activeRightIndex && (
                  <div className='flex flex-col items-center'>
                    <div className='self-start flex justify-start pt-2 pb-1 pl-4 text-xs font-semibold uppercase tracking-wide text-fg-muted'>
                      {item.title}
                    </div>
                    {findPanelItem(item)?.content}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )
    } else {
      return rightPanelContent
    }
  }

  function getRightTabs(): React.ReactNode[] {
    if (Array.isArray(rightPanelContent) && rightPanelContent.length == 0) {
      return [
        <button
          type='button'
          key='dummy'
          id={'rightPanelTabDummy'}
          aria-label={'Toggle right panel'}
          title={'Toggle right panel'}
          className='flex items-center rounded-control p-1 text-fg-muted outline-none hover:bg-hover hover:text-fg focus-visible:ushell-focus'
          onClick={() => {
            setRightPanelVisible(!isRightPanelVisible)
          }}
        >
          <Bars3Icon></Bars3Icon>
        </button>,
      ]
    }
    if (!Array.isArray(rightPanelContent)) return []
    const activeRightIndex: number = clampIndex(rightPanelIndex, rightPanelContent.length)
    return rightPanelContent.map((item, index) => {
      return (
        <button
          type='button'
          key={item.title}
          id={'rightPanelTab' + index}
          aria-label={item.title}
          title={item.title}
          aria-pressed={index == activeRightIndex && isRightPanelVisible}
          className={cx(
            'flex items-center rounded-control p-1 outline-none hover:bg-hover hover:text-fg focus-visible:ushell-focus',
            index == activeRightIndex
              ? isRightPanelVisible
                ? 'border-r-2 rounded-none border-primary text-fg'
                : 'pr-1.5 text-fg'
              : 'pr-1.5 text-fg-muted',
          )}
          draggable
          onDragStart={(e) => handleDragStart(e, 'right', index)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.stopPropagation()
            handleDrop(e, 'right')
          }}
          onContextMenu={(e) => handleContextMenu(e, 'right', index)}
          onClick={() => {
            if (activeRightIndex == index) {
              setRightPanelVisible(!isRightPanelVisible)
            }
            if (!isRightPanelVisible) setRightPanelVisible(true)
            setRightPanelIndex(index)
          }}
        >
          {item.icon}
        </button>
      )
    })
  }

  const handleDragStart = (e: React.DragEvent, panel: string, index: number) => {
    e.dataTransfer.setData('panel', panel)
    e.dataTransfer.setData('index', index.toString())
  }

  const handleDrop = (e: React.DragEvent, targetPanel: string) => {
    e.preventDefault()
    const sourcePanel = e.dataTransfer?.getData('panel')
    const index = parseInt(e.dataTransfer?.getData('index') ?? '', 10)

    if (sourcePanel !== 'left' && sourcePanel !== 'right') return
    if (sourcePanel === targetPanel) return
    if (!moveItemToOtherPanel(sourcePanel, index)) return

    setLeftPanelVisible(true)
    setRightPanelVisible(true)
  }

  return (
    <div className='relative flex flex-col h-full w-full text-fg'>
      {topPanelContent && isTopPanelVisible && (
        <div
          ref={topPanelRef}
          className={`border-b p-2 overflow-auto relative ${classNameBorder}`}
          style={{ height: topPanelHeight }}
        >
          <button
            type='button'
            aria-label='Hide top panel'
            title='Hide top panel'
            className={`absolute top-0 left-1/2 transform -translate-x-1/2 z-40 ${classNameButtons ?? ''} flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
            onClick={() => setTopPanelVisible(false)}
          >
            <ArrowUpIcon2 size={0.9} rotate={180}></ArrowUpIcon2>
          </button>
          {topPanelContent}
          <div
            style={{ cursor: 'row-resize' }}
            className={`absolute bottom-0 left-0 w-full h-2 z-30 outline-none hover:bg-primary/30 focus-visible:bg-primary/40 ${classNameSplitter ?? ''}`}
            {...splitterProps('top')}
          ></div>
        </div>
      )}
      {topPanelContent && !isTopPanelVisible && (
        <button
          type='button'
          aria-label='Show top panel'
          title='Show top panel'
          className={`absolute top-0 left-1/2 transform -translate-x-1/2 p-1 z-40 ${classNameButtons ?? ''} flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
          onClick={() => setTopPanelVisible(true)}
        >
          <ArrowUpIcon2 size={0.9} rotate={180}></ArrowUpIcon2>
        </button>
      )}
      <div className='flex flex-1 h-full'>
        {leftPanelContent && leftCollapsedMode == 'smallTabs' && (
          <div
            role='toolbar'
            aria-orientation='vertical'
            aria-label='Left panels'
            className={`UShell_MultiPanelLayout_LeftTabBar border-r h-full flex flex-col gap-1 p-1 py-2 bg-surface-sunken
            ${classNameBorder}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, 'left')}
          >
            {getLeftTabs()}
          </div>
        )}
        {leftPanelContent && (
          <div
            ref={leftPanelRef}
            className={`p-0 overflow-auto relative  ${isLeftPanelVisible ? classNameBorder : ''} ${
              isLeftPanelVisible ? 'border-r ' : ' overflow-hidden '
            } ${!resizing ? 'transition-all' : ''} `}
            style={{
              width: isLeftPanelVisible ? leftPanelWidth : 0,
              // transitionProperty: 'width',
              // transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
              // transitionDuration: '150ms',
            }}
          >
            {leftCollapsable &&
              (leftCollapsedMode == 'arrow' || leftCollapsedMode == 'smallBar') && (
                <button
                  type='button'
                  aria-label='Hide left panel'
                  title='Hide left panel'
                  className={`absolute top-5 right-1 transform -translate-y-1/2 z-40 ${classNameButtons ?? ''} flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
                  onClick={() => setLeftPanelVisible(false)}
                >
                  <ArrowUpIcon2 size={0.9} rotate={270}></ArrowUpIcon2>
                </button>
              )}
            {getLeftPanelContent()}
            <div
              style={{ cursor: 'col-resize' }}
              className={`absolute top-0 right-0 w-2 h-full z-30 outline-none hover:bg-primary/30 focus-visible:bg-primary/40 ${classNameSplitter ?? ''}`}
              {...splitterProps('left')}
            ></div>
          </div>
        )}
        {leftPanelContent && !isLeftPanelVisible && leftCollapsedMode == 'arrow' && (
          <button
            type='button'
            aria-label='Show left panel'
            title='Show left panel'
            className={`absolute top-1/2 left-0 transform -translate-y-1/2 p-1 z-40 ${classNameButtons ?? ''} flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
            onClick={() => setLeftPanelVisible(true)}
          >
            <ArrowUpIcon2 size={0.9} rotate={90}></ArrowUpIcon2>
          </button>
        )}
        {leftPanelContent && !isLeftPanelVisible && leftCollapsedMode == 'smallBar' && (
          <button
            type='button'
            aria-label='Show left panel'
            title='Show left panel'
            className={`static top-0 left-0 h-full w-6 transform p-0 z-40 border-r ${classNameBorder} bg-surface-sunken hover:bg-hover flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
            onClick={() => setLeftPanelVisible(true)}
          >
            <ArrowUpIcon2 size={0.9} rotate={90}></ArrowUpIcon2>
          </button>
        )}
        <div className={`flex-1 border-0 p-0 overflow-auto relative ${classNameBorder}`}>
          {mainContent}
          {isRightPanelVisible && (
            <div
              style={{ cursor: 'col-resize' }}
              ref={rightPanelRef}
              className={`absolute top-0 right-0 w-2 h-full z-30 outline-none hover:bg-primary/30 focus-visible:bg-primary/40 ${classNameSplitter ?? ''}`}
              {...splitterProps('right')}
            ></div>
          )}
        </div>

        {rightPanelContent &&
          (!Array.isArray(rightPanelContent) || rightPanelContent.length > 0) && (
            <div
              ref={rightPanelRef}
              className={`p-0 overflow-auto relative ${isRightPanelVisible ? classNameBorder : ''} ${
                isRightPanelVisible ? 'border-l' : ' overflow-hidden'
              } ${!resizing ? 'transition-all' : ''} `}
              style={{
                width: isRightPanelVisible ? rightPanelWidth : 0,
                // transitionProperty: 'width',
                // transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
                // transitionDuration: '150ms',
              }}
            >
              {rightCollapsable && rightCollapsedMode == 'arrow' && (
                <button
                  type='button'
                  aria-label='Hide right panel'
                  title='Hide right panel'
                  className={`absolute top-5 right-1 transform -translate-y-1/2 z-40 ${classNameButtons ?? ''} flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
                  onClick={() => setRightPanelVisible(false)}
                >
                  <ArrowUpIcon2 size={0.9} rotate={90}></ArrowUpIcon2>
                </button>
              )}
              {getRightPanelContent()}
            </div>
          )}
        {rightPanelContent &&
          rightCollapsedMode == 'smallTabs' &&
          (!Array.isArray(rightPanelContent) || rightPanelContent.length > 0) && (
            <div
              role='toolbar'
              aria-orientation='vertical'
              aria-label='Right panels'
              className={`UShell_MultiPanelLayout_RightTabBar border-l h-full flex flex-col gap-1 p-1 py-2 bg-surface-sunken
            ${classNameBorder}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, 'right')}
            >
              {getRightTabs()}
            </div>
          )}
        {rightPanelContent && !isRightPanelVisible && rightCollapsedMode == 'arrow' && (
          <button
            type='button'
            aria-label='Show right panel'
            title='Show right panel'
            className={`absolute top-1/2 right-0 transform -translate-y-1/2 p-1 z-40 ${classNameButtons ?? ''} flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
            onClick={() => setRightPanelVisible(true)}
          >
            <ArrowUpIcon2 size={0.9} rotate={270}></ArrowUpIcon2>
          </button>
        )}
        {rightPanelContent && !isRightPanelVisible && rightCollapsedMode == 'smallBar' && (
          <button
            type='button'
            aria-label='Show right panel'
            title='Show right panel'
            className={`static top-0 h-full w-6 right-0 transform z-40 border-l ${classNameBorder} bg-surface-sunken hover:bg-hover flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
            onClick={() => setRightPanelVisible(true)}
          >
            <ArrowUpIcon2 size={0.9} rotate={270}></ArrowUpIcon2>
          </button>
        )}
      </div>
      {bottomPanelContent && isBottomPanelVisible && (
        <div
          ref={bottomPanelRef}
          className={`border-t p-2 overflow-auto relative ${classNameBorder}`}
          style={{ height: bottomPanelHeight }}
        >
          <button
            type='button'
            aria-label='Hide bottom panel'
            title='Hide bottom panel'
            className={`absolute top-0 left-1/2 transform -translate-x-1/2 z-40 ${classNameButtons ?? ''} flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
            onClick={() => setBottomPanelVisible(false)}
          >
            <ArrowUpIcon2 size={0.9} rotate={0}></ArrowUpIcon2>
          </button>
          {bottomPanelContent}
          <div
            style={{ cursor: 'row-resize' }}
            className={`absolute top-0 left-0 w-full h-2 z-30 outline-none hover:bg-primary/30 focus-visible:bg-primary/40 ${classNameSplitter ?? ''}`}
            {...splitterProps('bottom')}
          ></div>
        </div>
      )}
      {bottomPanelContent && !isBottomPanelVisible && (
        <button
          type='button'
          aria-label='Show bottom panel'
          title='Show bottom panel'
          className={`absolute bottom-0 left-1/2 transform -translate-x-1/2 p-1 z-40 ${classNameButtons ?? ''} flex items-center justify-center rounded-control text-fg-muted outline-none hover:text-fg focus-visible:ushell-focus`}
          onClick={() => setBottomPanelVisible(true)}
        >
          <ArrowUpIcon2 size={0.9} rotate={0}></ArrowUpIcon2>
        </button>
      )}
      {contextMenu.visible && (
        <div
          ref={contextMenuRef}
          role='menu'
          className='fixed z-50 rounded-control border border-border bg-surface-raised p-1 text-sm text-fg shadow-overlay'
          style={{
            top: contextMenu.y,
            left: contextMenu.panel === 'left' ? contextMenu.x : undefined,
            right: contextMenu.panel === 'right' ? window.innerWidth - contextMenu.x : undefined,
          }}
          onMouseLeave={handleCloseContextMenu}
        >
          <button
            role='menuitem'
            className='block w-full rounded-control px-2 py-1 text-left outline-none hover:bg-hover focus-visible:bg-hover'
            onClick={handleMoveToOtherPanel}
          >
            Move to {contextMenu.panel === 'left' ? 'Right' : 'Left'} Panel
          </button>
        </div>
      )}
    </div>
  )
}

export default MultiPanelLayout
