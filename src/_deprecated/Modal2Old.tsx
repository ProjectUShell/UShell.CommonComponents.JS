import React from 'react'
import Dialog from '../controls/Dialog'

/** @deprecated use `Dialog`. Shell with the props (and default position) of the former Modal2Old. */
const Modal2Old: React.FC<{
  title: string
  terminate?: (() => void) | undefined
  children: any
  top?: string | undefined
  bottom?: string | undefined
  left?: string | undefined
  right?: string | undefined
  width?: string | undefined
  height?: string | undefined
}> = ({
  title,
  terminate,
  children,
  top = '20px',
  bottom,
  left = '20%',
  right = '20%',
  width,
  height,
}) => (
  <Dialog
    title={title}
    onClose={terminate}
    closeOnBackdrop={false}
    top={top}
    bottom={bottom}
    left={left}
    right={right}
    width={width}
    height={height}
    bodyClassName='flex min-h-0 grow overflow-auto'
  >
    {children}
  </Dialog>
)

export default Modal2Old
