import React, { useState } from 'react'
import { CardData } from '../CardData'
import BoardCard from '../_Molecules/BoardCard'

const KanbanBoard: React.FC<{
  cards: any[]
  columnField: string
  titleField: string
  priorityField: string
  columnValues: any[]
  columnColors?: any
  updateCard: (card: any) => void
  /**
   * Optional: receives all changed cards of a drop at once (the moved card and the cards whose
   * priority was shifted). Without it updateCard is called for each changed card (moved card last).
   */
  updateCards?: (cards: any[]) => void
}> = ({
  cards,
  columnField,
  titleField,
  priorityField,
  columnValues,
  columnColors = {},
  updateCard,
  updateCards,
}) => {
  const [draggedCard, setDraggedCard] = useState<any>(null)
  const [draggedOverCard, setDraggedOverCard] = useState<any>(null)

  const onDragStart = (card: any) => {
    setDraggedCard(card)
  }

  const onDragOver = (card: any) => {
    if (draggedOverCard !== card) setDraggedOverCard(card)
  }

  const resetDrag = () => {
    setDraggedCard(null)
    setDraggedOverCard(null)
  }

  // the cards of the caller are never mutated: changed cards are copies reported via updateCard(s)
  const onDrop = (columnValue: any) => {
    if (!draggedCard) return
    const updatedCard = { ...draggedCard, [columnField]: columnValue }
    const changedCards: any[] = []
    if (draggedOverCard && draggedOverCard.id !== draggedCard.id) {
      const targetPriority = draggedOverCard[priorityField]
      updatedCard[priorityField] = targetPriority
      // make room: the cards of the target column from the target position on move one down
      cards
        .filter(
          (card) =>
            card.id !== draggedCard.id &&
            card[columnField] === columnValue &&
            card[priorityField] >= targetPriority,
        )
        .forEach((card) => changedCards.push({ ...card, [priorityField]: card[priorityField] + 1 }))
    }
    changedCards.push(updatedCard)
    if (updateCards) {
      updateCards(changedCards)
    } else {
      changedCards.forEach((card) => updateCard(card))
    }
    resetDrag()
  }

  return (
    <div className='flex h-full'>
      {columnValues.map((columnValue) => (
        <div
          key={columnValue}
          onDragOver={(e) => {
            e.preventDefault()
            // over the column itself (not over a card): no card is the drop target
            if (draggedOverCard) setDraggedOverCard(null)
          }}
          onDrop={(e) => {
            e.preventDefault()
            onDrop(columnValue)
          }}
          style={{
            margin: '0 10px',
            minWidth: '200px',
            backgroundColor: columnColors[columnValue],
          }}
          className='UShell_kanban-column bg-content dark:bg-contentDark rounded-md
            p-4 flex flex-col gap-2 items-stretch'
        >
          <h2 className='text-2xl mb-4 self-center'>{columnValue}</h2>
          {cards
            .filter((card) => card[columnField] === columnValue)
            .sort((a, b) => a[priorityField] - b[priorityField])
            .map((card) => (
              <div
                key={card.id}
                draggable
                onDragStart={() => onDragStart(card)}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  onDragOver(card)
                }}
                onDragEnd={() => resetDrag()}
              >
                <BoardCard
                  card={card}
                  titleField={titleField}
                  priorityField={priorityField}
                ></BoardCard>
              </div>
            ))}
        </div>
      ))}
    </div>
  )
}

export default KanbanBoard
