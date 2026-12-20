import React from 'react'
import Dialog from '../controls/Dialog'

/**
 * @deprecated use `Dialog` (open, onClose, title, footer, size). Thin shell with the props of the
 * former Modal3 (also exported as `Modal`): shown while rendered, closable when `terminate` is set
 * (close button, Escape - not by a click on the backdrop), positions/sizes as before.
 */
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
}> = ({ title, terminate, children, top, bottom, left, right, width, height, classNameBg }) => (
  <Dialog
    title={title}
    onClose={terminate}
    closeOnBackdrop={false}
    size='auto'
    top={top}
    bottom={bottom}
    left={left}
    right={right}
    width={width}
    height={height}
    className={classNameBg}
    bodyClassName='flex min-h-0 grow overflow-auto break-words'
  >
    {children}
  </Dialog>
)

export default Modal3
