import React from 'react'

/** @deprecated not used any more; KanbanBoard has `renderCard` */
const BoardCard: React.FC<{ card: any; titleField: string; priorityField?: string }> = ({
  card,
  titleField,
  priorityField = 'priority',
}) => {
  return (
    <div
      style={{
        padding: '10px',
        margin: '0 0 0px 0',
        borderRadius: '4px',
      }}
      className='flex flex-col gap-1 bg-menu dark:bg-menuDark 
        border border-menuBorder dark:border-menuBorderDark'
    >
      <div>{card[titleField]}</div>
      <div>{card[priorityField]}</div>
    </div>
  )
}

export default BoardCard
