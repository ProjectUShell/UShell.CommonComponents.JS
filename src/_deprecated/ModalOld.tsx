import React from 'react'
import Dialog from '../controls/Dialog'

/** @deprecated use `Dialog`. Shell with the props of the former ModalOld (margins are ignored). */
const ModalOld: React.FC<{
  title: string
  terminate?: (() => void) | undefined
  children: any
  marginY?: number
  marginX?: number
}> = ({ title, terminate, children }) => (
  <Dialog
    title={title}
    onClose={terminate}
    closeOnBackdrop={false}
    size='auto'
    bodyClassName='flex min-h-0 grow overflow-auto'
  >
    {children}
  </Dialog>
)

export default ModalOld
