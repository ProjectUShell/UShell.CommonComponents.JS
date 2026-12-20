import React, { useEffect, useState } from 'react'
import Accordion from './Accordion'
import { onlyUnique } from '../utils/ArrayUtils'

const AccordionMenu: React.FC<{
  groups: {
    [name: string]: {
      label?: string | JSX.Element
      items: {
        key: string
        label: string | JSX.Element
        command: () => void
      }[]
    }
  }
  onGroupChanged?: (groupName: string) => void
  initialSelectedItemKey?: string
  classNameBgHeader?: string
  classNameBgHeaderActive?: string
  classNameBgItems?: string
  classNameBgItemHover?: string
  classNameBgItemSelected?: string
}> = ({
  groups,
  onGroupChanged,
  classNameBgHeader,
  classNameBgHeaderActive,
  classNameBgItems = 'bg-surface',
  classNameBgItemHover = 'hover:bg-hover',
  classNameBgItemSelected = 'bg-primary-subtle text-primary-text font-semibold',
  initialSelectedItemKey = '',
}) => {
  // initialized directly so the accordion opens the group of the initial item on first render
  const [selectedItemKey, setSelectedItemKey] = useState<string | null>(initialSelectedItemKey)

  useEffect(() => {
    setSelectedItemKey(initialSelectedItemKey)
  }, [initialSelectedItemKey])

  function isSelected(item: { key: string }) {
    return item.key == selectedItemKey
  }

  function getSelectedGroupIndex(): number {
    let result = 0
    Object.keys(groups).forEach((gk: any, i: number) => {
      if (groups[gk].items.find((item) => isSelected(item))) {
        result = i
      }
    })
    return result
  }

  function onItemClick(item: { key: string; command: () => void }) {
    setSelectedItemKey(item.key)
    item.command()
  }

  return (
    <Accordion
      initialOpenIndex={getSelectedGroupIndex()}
      onItemToggled={(groupName: string, open: boolean) => {
        if (open) {
          onGroupChanged && onGroupChanged(groupName)
        }
      }}
      items={Object.keys(groups).map((g: string) => {
        return {
          id: g,
          label: groups[g].label || g,
          content: (
            <div className='flex flex-col gap-0.5 p-1'>
              {groups[g].items.map((item, i) => (
                <button
                  type='button'
                  aria-current={isSelected(item) ? 'page' : undefined}
                  className={`${!isSelected(item) ? classNameBgItemHover : ''} ${
                    isSelected(item) ? classNameBgItemSelected : ''
                  } w-full rounded-control px-3 py-1.5 text-left text-sm text-fg outline-none focus-visible:ushell-focus`}
                  key={i}
                  onClick={() => onItemClick(item)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ),
        }
      })}
      classNameBgHeader={classNameBgHeader}
      classNameBgHeaderActive={classNameBgHeaderActive}
      classNameBgItems={classNameBgItems}
      classNameBgItemHover={classNameBgItemHover}
      classNameBgItemSelected={classNameBgItemSelected}
    ></Accordion>
  )
}

export default AccordionMenu
