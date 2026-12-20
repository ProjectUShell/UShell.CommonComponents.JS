import React from 'react'
import SplitButton from '../controls/SplitButton'

/**
 * @deprecated use `SplitButton` (main action + related actions in a menu). Kept as compatible
 * shell: the first button is the main action, the others go into the menu. The class name props
 * are still applied as overrides.
 */
const MultiButton: React.FC<{
  buttons: { label: string; onClick: () => void }[]
  classNameButton?: string
  classNameBg?: string
  /** @deprecated ignored (hover comes from the theme) */
  classNameHoverBorder?: string
  /** @deprecated ignored */
  classNameDropdownBorder?: string
}> = ({ buttons, classNameButton, classNameBg }) => {
  if (buttons.length == 0) return <></>
  return (
    <SplitButton
      label={buttons[0].label}
      onClick={() => buttons[0].onClick()}
      items={buttons.slice(1).map((b) => ({ label: b.label, onClick: b.onClick }))}
      className={[classNameBg, classNameButton].filter(Boolean).join(' ') || undefined}
    ></SplitButton>
  )
}

export default MultiButton
