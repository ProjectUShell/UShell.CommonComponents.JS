import React, { useEffect, useRef, useState } from 'react'
import Dropdown from './Dropdown'

const showDelayMs = 500

const Tooltip: React.FC<{ targetId: string; children: any }> = ({ targetId, children }) => {
  const [show, setShow] = useState(false)
  const showTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const target: HTMLElement | null = document.getElementById(targetId)
    if (!target) return
    const targetElement: HTMLElement = target

    const cancelPendingShow = () => {
      if (showTimeout.current) {
        clearTimeout(showTimeout.current)
        showTimeout.current = null
      }
    }
    const showTooltip = () => {
      // mouseover bubbles from child elements: do not restart a pending timer
      if (showTimeout.current) return
      showTimeout.current = setTimeout(() => {
        showTimeout.current = null
        setShow(true)
      }, showDelayMs)
    }
    const hideTooltip = (e: MouseEvent) => {
      // mouseout also fires when moving onto a child element of the target
      const related = e.relatedTarget as Node | null
      if (related && targetElement.contains(related)) return
      cancelPendingShow()
      setShow(false)
    }

    targetElement.addEventListener('mouseover', showTooltip)
    targetElement.addEventListener('mouseout', hideTooltip)

    return () => {
      targetElement.removeEventListener('mouseover', showTooltip)
      targetElement.removeEventListener('mouseout', hideTooltip)
      cancelPendingShow()
    }
  }, [targetId])

  return (
    <>
      {show && (
        <Dropdown refId={targetId} topOffset={10} leftOffset={10}>
          <div
            role='tooltip'
            className='flex z-40 rounded-md p-1 select-none
              bg-bg1 dark:bg-bg1dark shadow-md border dark:border-bg3dark'
          >
            {children}
          </div>
        </Dropdown>
      )}
    </>
  )
}

export default Tooltip
