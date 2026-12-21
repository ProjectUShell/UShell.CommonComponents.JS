import React from 'react'
import TreeView, { TreeItem } from '../../../controls/TreeView'
import { GuifadSubEntity } from './guifadModel'
import { AnchorIcon, ReferrerIcon, SubEntityIcon, SubListIcon } from './GuifadIcons'

export const ANCHOR_NODE_ID = 'anchor'

/**
 * GuiFAD entity structure tree (2025): the entity type as header, `⚫ {EntityLabel}` for the current entity,
 * below it `🗀` per 1:N and `🗎` per 1:1 sub entity, and (italic, dashed folder) the entities referring to a
 * lookup entity. It only decides what the side panel shows (`onSelect`);
 * double click / Enter on a sub entity dives (`onDive`). Without a current entity only the header is shown.
 */
const GuifadStructureTree: React.FC<{
  typeLabel: string
  /** label of the current entity; null: no current entity (empty list, nothing or several selected) */
  anchorLabel: string | null
  subEntities: GuifadSubEntity[]
  /** the node shown in the side panel */
  selectedId: string
  onSelect: (id: string) => void
  onDive: (subEntity: GuifadSubEntity) => void
  /** diving is not possible (e.g. unsaved changes) */
  diveDisabledReason?: string | null
}> = ({
  typeLabel,
  anchorLabel,
  subEntities,
  selectedId,
  onSelect,
  onDive,
  diveDisabledReason,
}) => {
  const items: TreeItem[] =
    anchorLabel === null
      ? []
      : [
          {
            id: ANCHOR_NODE_ID,
            label: anchorLabel || '(new)',
            text: anchorLabel || 'new',
            icon: <AnchorIcon />,
            children: subEntities.map((s) => ({
              id: s.id,
              label: s.label,
              text: s.label,
              icon:
                s.kind == 'many' ? (
                  <SubListIcon />
                ) : s.kind == 'one' ? (
                  <SubEntityIcon />
                ) : (
                  <ReferrerIcon />
                ),
              data: s,
            })),
          },
        ]
  return (
    <div className='flex min-h-0 flex-col'>
      <div className='truncate border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-fg-muted'>
        {typeLabel}
      </div>
      {anchorLabel === null ? (
        <p className='m-0 px-3 py-2 text-sm text-fg-muted'>No current {typeLabel}.</p>
      ) : (
        <TreeView
          aria-label={`Structure of ${typeLabel}`}
          items={items}
          size='small'
          className='p-1'
          value={selectedId}
          onSelect={(id) => onSelect(id)}
          expanded={[ANCHOR_NODE_ID]}
          onExpandedChange={() => {}}
          onActivate={(id, item) => {
            if (id == ANCHOR_NODE_ID) return onSelect(id)
            if (diveDisabledReason) return
            onDive(item.data as GuifadSubEntity)
          }}
          renderLabel={(item) => (
            <span
              className={
                (item.data as GuifadSubEntity | undefined)?.kind == 'referrer'
                  ? 'truncate italic'
                  : 'truncate'
              }
              title={
                item.id == ANCHOR_NODE_ID
                  ? 'Show the mini details'
                  : diveDisabledReason
                    ? diveDisabledReason
                    : (item.data as GuifadSubEntity | undefined)?.kind == 'referrer'
                      ? 'Referring records - double click or Enter: dive'
                      : 'Double click or Enter: dive'
              }
            >
              {item.label}
            </span>
          )}
        />
      )}
    </div>
  )
}

export default GuifadStructureTree
