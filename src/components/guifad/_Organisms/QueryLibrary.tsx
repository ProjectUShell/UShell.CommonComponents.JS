import { LogicalExpression } from 'fusefx-repositorycontract'
import React, { useEffect, useState } from 'react'
import Tooltip from '../../../_Atoms/Tooltip'
import BookmarkSquareIcon from '../../../_Icons/BookmarkSquareIcon'
import DropdownButton from '../../../_Atoms/DropdownButton'
import TrashIcon from '../../../_Icons/TrashIcon'

function loadQueryLib(entityName: string): { [queryName: string]: LogicalExpression[] } {
  try {
    const queryLibString: string | null = localStorage.getItem('QueryLib_' + entityName)
    if (!queryLibString) return {}
    const parsed: any = JSON.parse(queryLibString)
    return parsed && typeof parsed == 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch (error) {
    console.warn('Invalid saved queries for', entityName, error)
    return {}
  }
}

const QueryLibrary: React.FC<{
  entityName: string
  expressions: LogicalExpression[]
  applySavedQuery: (query: LogicalExpression[]) => void
}> = ({ entityName, expressions, applySavedQuery }) => {
  const [currentName, setCurrentName] = useState('')
  const [queryLib, setQueryLib] = useState<{ [queryName: string]: LogicalExpression[] }>(() =>
    loadQueryLib(entityName),
  )
  const [open, setOpen] = useState({ o: false })

  // the saved queries belong to the entity: reload them when the table shows another entity
  useEffect(() => {
    setQueryLib(loadQueryLib(entityName))
  }, [entityName])

  function saveCurrentQuery() {
    const localStoreId: string = 'QueryLib_' + entityName
    setQueryLib((ql: any) => {
      const newQl: any = { ...ql }
      newQl[currentName] = expressions
      localStorage.setItem(localStoreId, JSON.stringify(newQl))
      return newQl
    })
    setCurrentName('')
  }

  function deleteQuery(queryName: string) {
    const localStoreId: string = 'QueryLib_' + entityName
    setQueryLib((ql: any) => {
      const newQl: any = { ...ql }
      delete newQl[queryName]
      localStorage.setItem(localStoreId, JSON.stringify(newQl))
      return newQl
    })
  }

  return (
    <DropdownButton
      rightOffset={1}
      topOffset={1}
      initialOpen={open}
      buttonContent={
        <BookmarkSquareIcon
          size={6}
          className='hover:bg-tableHover dark:hover:bg-tableHoverDark rounded-sm p-0.5'
        ></BookmarkSquareIcon>
      }
    >
      <div className='border dark:border-bg3dark flex flex-col'>
        <div className='bg-bg2 dark:bg-backgroundonedark p-2 z-50'>
          Use a saved query
          <div className='w-full border my-1 border-bg6 dark:border-backgroundthreedark'></div>
        </div>

        <div className='bg-bg2  dark:bg-backgroundonedark pb-1'>
          <div className=' flex flex-col'>
            {Object.keys(queryLib).map((queryName: string) => (
              <div
                key={queryName}
                className='hover:bg-hoverItem dark:hover:bg-backgroundthreedark
                w-full p-1 flex justify-between align-middle items-center cursor-pointer'
                onClick={() => {
                  applySavedQuery(queryLib[queryName])
                  setOpen({ o: false })
                }}
              >
                {queryName}
                <button
                  className='hover:text-red-300'
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    deleteQuery(queryName)
                  }}
                >
                  <TrashIcon></TrashIcon>
                </button>
              </div>
            ))}
          </div>
          <div className='w-full border my-1 border-bg6 dark:border-bg3dark'></div>
          <div className='flex items-center align-middle gap-1 px-1'>
            <input
              className='p-1 outline-none bg-bg1 dark:bg-backgroundfourdark'
              placeholder='Save current Query'
              value={currentName}
              onChange={(e: any) => setCurrentName(e.target.value)}
            ></input>
            <button
              disabled={currentName == '' || expressions.length == 0}
              className='enabled:hover:bg-hoverItem enabled:dark:hover:bg-backgroundthreedark p-1 rounded-sm'
              onClick={() => saveCurrentQuery()}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </DropdownButton>
  )

  return (
    <button
      id='SaveQueryButton'
      className={`hover:bg-backgroundthree hover:dark:bg-backgroundthreedark p-1 rounded-md ${
        expressions.length > 0 ? 'text-blue-600 dark:text-blue-400' : ''
      }`}
      onClick={() => saveCurrentQuery()}
    >
      <Tooltip targetId='SaveQueryButton'>
        <div className='text-textone dark:text-textonedark'>Save Current Query</div>
      </Tooltip>
    </button>
  )
}

export default QueryLibrary
