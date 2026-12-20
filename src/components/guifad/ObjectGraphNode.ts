import { IDataSource } from 'ushell-modulebase'

export interface ObjectGraphNode {
  dataSource: IDataSource
  record: any | null
  parent: ObjectGraphNode | null
  /** how the node was reached from its parent: 1:N ('many') or 1:1 / 1:0..1 ('one') */
  relationKind?: 'many' | 'one'
}
