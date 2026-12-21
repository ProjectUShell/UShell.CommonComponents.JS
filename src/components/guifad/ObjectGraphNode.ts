import { IDataSource } from 'ushell-modulebase'

export interface ObjectGraphNode {
  dataSource: IDataSource
  record: any | null
  parent: ObjectGraphNode | null
  /** how the node was reached from its parent: 1:N ('many'), 1:1 / 1:0..1 ('one'), lookup referrers ('referrer') */
  relationKind?: 'many' | 'one' | 'referrer'
}
