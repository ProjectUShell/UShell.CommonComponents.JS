import React, { useEffect, useState } from 'react'
import Accordion from './Accordion'
import { onlyUnique } from '../utils/ArrayUtils'
import VerticalMenu from '../components/shell-layout/_Organisms/VerticalMenu'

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
  classNameBgHeader = 'hover:bg-bg8 dark:hover:bg-bg8dark',
  classNameBgHeaderActive = 'bg-bg8 dark:bg-bg8dark',
  classNameBgItems = 'bg-content dark:bg-contentDark',
  classNameBgItemHover = 'hover:bg-contentHover dark:hover:bg-contentHoverDark',
  classNameBgItemSelected = 'bg-contentHover dark:bg-contentHoverDark',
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
            <div className='flex flex-col py-1'>
              {groups[g].items.map((item, i) => (
                <div
                  className={`${!isSelected(item) ? classNameBgItemHover : ''} ${
                    isSelected(item) ? classNameBgItemSelected : ''
                  } cursor-pointer`}
                  key={i}
                  onClick={() => onItemClick(item)}
                >
                  <div className='p-2 '>{item.label}</div>
                </div>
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
