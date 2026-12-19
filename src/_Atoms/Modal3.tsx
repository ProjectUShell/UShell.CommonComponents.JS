import React, { useEffect, useMemo, useRef, useState } from 'react'
import XMark from '../components/shell-layout/_Icons/XMark'
import { newGuid } from '../utils/Guid'

type CalculatedSizes = { w: number; h: number; l: number; t: number }

function isSet(value: string | undefined): value is string {
  return value !== undefined && value !== null && value !== ''
}

const Modal3: React.FC<{
  title: string
  terminate?: (() => void) | undefined
  children: any
  top?: string | undefined
  bottom?: string | undefined
  left?: string | undefined
  right?: string | undefined
  width?: string | undefined
  height?: string | undefined
  classNameBg?: string
}> = ({ title, terminate, children, top, bottom, left, right, width, height, classNameBg }) => {
  const [full, setFull] = useState(false)

  const [sizes, setSizes] = useState<CalculatedSizes | null>(null)
  const [beginTransition, setBeginTransition] = useState(false)

  // stable for the lifetime of the modal (a new id on every render broke the size measuring)
  const sizeRefId: string = useMemo(() => newGuid(), [])
  const titleId: string = sizeRefId + '_title'

  const terminateRef = useRef(terminate)
  terminateRef.current = terminate
  const canTerminate: boolean = !!terminate

  useEffect(() => {
    if (!sizes) return
    const t1 = setTimeout(() => {
      setBeginTransition(true)
    }, 10)
    const t2 = setTimeout(() => {
      setFull(true)
    }, 20)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [sizes])

  // Escape closes the modal (only when it can be closed)
  useEffect(() => {
    if (!canTerminate) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (e.key === 'Escape' || e.key === 'Esc') {
        terminateRef.current?.()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [canTerminate])

  /**
   * Explicit size props (top/bottom/left/right/width/height) are applied; every dimension that is
   * not given is calculated from the content (centered, as before).
   */
  function getPositionStyle(): React.CSSProperties {
    if (!sizes) {
      return { top: '0', left: '0', width: '100%', height: '100%' }
    }
    const result: React.CSSProperties = {}
    // horizontal
    if (isSet(width)) {
      result.width = width
    } else if (!(isSet(left) && isSet(right))) {
      result.width = sizes.w
    }
    if (isSet(left)) result.left = left
    if (isSet(right)) result.right = right
    if (!isSet(left) && !isSet(right)) {
      result.left = isSet(width) ? `calc((100vw - ${width}) / 2)` : sizes.l
    }
    // vertical
    if (isSet(height)) {
      result.height = height
    } else if (!(isSet(top) && isSet(bottom))) {
      result.height = sizes.h
    }
    if (isSet(top)) result.top = top
    if (isSet(bottom)) result.bottom = bottom
    if (!isSet(top) && !isSet(bottom)) {
      result.top = isSet(height) ? `calc((100vh - ${height}) / 2)` : sizes.t
    }
    return result
  }

  return (
    <div
      style={{ backgroundColor: 'rgb(0 0 0 / 0.5)' }}
      className='UShell_Modal fixed top-0 left-0 right-0 bottom-0
        z-40 w-full h-full bg-black bg-opacity-50 border-0 border-red-400 justify-center items-center whitespace-normal'
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        style={{
          ...getPositionStyle(),
          maxHeight: '90%',
          maxWidth: '100vw',
          scale: full || !sizes ? undefined : '50%',
        }}
        className={`UShell_Modal_Inn1er ${!sizes ? 'invisible' : ''} fixed flex flex-col
           ${classNameBg || ' bg-content dark:bg-contentDark '} dark:text-textonedark ${
             beginTransition ? 'transition-all duration-300 ' : ''
           }  border-0 border-green-400 rounded-md`}
      >
        <div className='h-full flex flex-col overflow-hidden grow border-0  border-blue-400 p-1 px-0'>
          <div className='w-full flex whitespace-nowrap border-b dark:border-toolbarBorderDark p-3'>
            <div id={titleId} className='align-middle font-medium p-0 text-lg'>
              {title}
            </div>
            {terminate && (
              <div className='bg-opacity-0 w-full bg-red-400 py-0 flex justify-end'>
                <button
                  type='button'
                  aria-label='Close'
                  className='bg-opacity-100 text-opacity-100
                   bg-bg1 text-black dark:bg-bg1dark
                    hover:text-black dark:hover:text-black hover:bg-bg4 dark:hover:bg-bg4dark rounded-full'
                  onClick={() => {
                    setSizes(null)
                    terminate()
                  }}
                >
                  <XMark></XMark>
                </button>
              </div>
            )}
          </div>
          <div
            id={sizeRefId}
            className={`${
              sizes
                ? 'flex fle1x-col overflow-auto min-h-0 grow border-0 border-orange-400 wrap-break-word'
                : 'fixed flex overflow-hidden grow invisible border-4 border-green-400'
            }`}
            style={{ wordBreak: 'break-word' }} // <-- Fallback for word breaking
          >
            {children}
          </div>
          {!sizes && (
            <SizeCalculator
              onSizesCalculated={(w, h, l, t) => {
                setSizes({ w: w, h: h, l: l, t: t })
              }}
              sizeRefId={sizeRefId}
            ></SizeCalculator>
          )}
        </div>
      </div>
    </div>
  )
}

/** Measures the (invisible) content once after it was rendered and reports a centered size. */
const SizeCalculator: React.FC<{
  sizeRefId: string
  onSizesCalculated: (width: number, height: number, left: number, top: number) => void
}> = ({ onSizesCalculated, sizeRefId }) => {
  const onSizesCalculatedRef = useRef(onSizesCalculated)
  onSizesCalculatedRef.current = onSizesCalculated

  useEffect(() => {
    const timer = setTimeout(() => {
      const sizeRefEl: HTMLElement | null = document.getElementById(sizeRefId)
      const sizeRect = sizeRefEl?.getBoundingClientRect()
      const width1 = (sizeRect?.width ?? 0) + 10
      const height1 = (sizeRect?.height ?? 0) + 100
      const left1 = (window.innerWidth - width1) / 2
      const height2 = height1 > window.innerHeight * 0.9 ? window.innerHeight * 0.9 : height1
      const top1 = (window.innerHeight - height2) / 2
      onSizesCalculatedRef.current(width1, height2, left1, top1)
    }, 1)
    return () => clearTimeout(timer)
  }, [sizeRefId])

  return null
}

export default Modal3
