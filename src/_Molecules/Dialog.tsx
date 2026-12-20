import React from 'react'
import { addGlobalElement2, removeGlobalElement } from '../GlobalElementsContainer'
import Dialog from '../controls/Dialog'
import type { DialogResult } from '../controls/Dialog'
import { newGuid } from '../utils/Guid'

export type { DialogResult }

/*
 * Legacy dialog API. The component itself is the new `Dialog` (controls/Dialog), which still accepts
 * the former props `buttons` / `onResult` and the positions. Escape now answers 'Cancel' when the
 * dialog has a Cancel button. For new code: `<Dialog footer=...>` or `confirmDialog()`.
 */

/** @deprecated render `<Dialog open onClose footer>` instead */
export function showDialog(
  title: string,
  buttons: DialogResult[],
  onClose: (result: DialogResult) => void,
  children: any,
  top?: string,
  bottom?: string,
  left?: string,
  right?: string,
  height?: string,
  width?: string,
): React.JSX.Element {
  return (
    <Dialog
      buttons={buttons}
      onResult={onClose}
      title={title}
      closeOnBackdrop={false}
      top={top}
      bottom={bottom}
      left={left}
      right={right}
      height={height}
      width={width}
    >
      {children}
    </Dialog>
  )
}

/** @deprecated use `confirmDialog({ title, message, confirmLabel })` (returns a Promise) */
export function showDialog2(
  title: string,
  buttons: DialogResult[],
  children: any,
  onResult: (dr: DialogResult) => void,
  top?: string,
  bottom?: string,
  left?: string,
  right?: string,
  height?: string,
  width?: string,
) {
  const id = newGuid()
  addGlobalElement2(
    id,
    <Dialog
      buttons={buttons}
      onResult={(r) => {
        removeGlobalElement(id)
        onResult(r)
      }}
      title={title}
      closeOnBackdrop={false}
      top={top}
      bottom={bottom}
      left={left}
      right={right}
      height={height}
      width={width}
    >
      {children}
    </Dialog>,
  )
}

/** @deprecated the same component as `Dialog` from the package index */
export default Dialog
