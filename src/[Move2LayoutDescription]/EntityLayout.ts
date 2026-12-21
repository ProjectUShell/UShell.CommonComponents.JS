import { ControlPreference } from './ControlPreference'
import { FieldLayout } from './FieldLayout'

export class LayoutPartition {
  public name?: string = ''
  public type?: 'group' | 'column' = 'group'
  public children?: LayoutPartition[] = []
  public fields: string[] = []
}

export class EntityLayout {
  constructor(
    entityName: string,
    fieldLayouts?: FieldLayout[],
    displayLabel?: string,
    displayLabelPlural?: string,
    identityLabelPattern?: string,
    isBlEntrypoint?: boolean,
    controlPreference?: ControlPreference,
    partitions?: LayoutPartition[],
    dislpayRemainingFields?: boolean,
  ) {
    this.entityName = entityName || ''
    this.displayLabel = displayLabel || ''
    this.displayLabelPlural = displayLabelPlural || ''
    this.identityLabelPattern = identityLabelPattern || ''
    this.isBlEntrypoint = isBlEntrypoint || false
    this.fieldLayouts = fieldLayouts || []
    this.controlPreference = controlPreference
    this.partitions = partitions || []
    this.dislpayRemainingFields = dislpayRemainingFields || true
  }
  public entityName: string = ''

  /** a non-technical NAME which only represents the entity class (no identity): for expample 'Person' */
  public displayLabel: string = ''
  public displayLabelPlural: string = ''

  /** a placeholder-pattern, representing the identity of one concrete record: for expample '{firstname} {lastname}' */
  public identityLabelPattern: string = ''
  public isBlEntrypoint: boolean = false
  public fieldLayouts: FieldLayout[] = []
  public controlPreference?: ControlPreference
  public partitions: LayoutPartition[] = []
  public tableFields?: string[] = []
  public dislpayRemainingFields: boolean = true
  /**
   * GuiFAD: 1:1 / 1:0..1 sub entities shown embedded in the details (with a checkbox: exists / not) instead of
   * as a 🗎 node in the structure tree - by navigation name or entity name of the sub entity. Only for leaf
   * entities (a sub entity with own sub entities stays a node).
   */
  public embeddedRelations?: string[] = []
  /** GuiFAD: lookups with more entries get a [...] search dialog (default 50) */
  public lookupDialogThreshold?: number
}
