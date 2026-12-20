import React, { useMemo, useState } from 'react'
import { IDataSource } from 'ushell-modulebase'
import { Button, DataSourceTable, MassEditDialog, massUpdateRecords } from '../../../index'
import { useDemoDatabase } from './BindingExamples'

/**
 * The demo database has no mass update (like many backends): the records are saved one by one.
 * `withMassupdate` gives a data source the FUSE-fx mass update for the examples that need it.
 */
function withMassupdate(ds: IDataSource): IDataSource {
  const set = (records: any[], fields: any) =>
    Promise.all(records.map((r) => ds.entityUpdateMethod({ ...r, ...camel(fields) }))).then(() =>
      records.map((r) => r.id),
    )
  // (the demo records have camelCase properties: id, name, active, ...)
  return Object.assign(Object.create(ds), {
    getCapabilities: async () => ({ supportsMassupdate: true }),
    massupdateByKeys: async (keys: any[], fields: any) =>
      set((await allRecords(ds)).filter((r: any) => keys.includes(r.id)), fields),
    massupdate: async (filter: any, fields: any) =>
      set((await ds.getRecords(filter)).page ?? [], fields),
  })
}

function camel(fields: any): any {
  const result: any = {}
  Object.keys(fields).forEach((k) => (result[k.charAt(0).toLowerCase() + k.slice(1)] = fields[k]))
  return result
}

/** all records of a (small) data source */
async function allRecords(ds: IDataSource): Promise<any[]> {
  return (await ds.getRecords(undefined, { pageNumber: 1, pageSize: 1000 })).page ?? []
}

// #region MassEditTable
export function MassEditTable() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Customer')}
      dataSourceManager={dataStore}
      include={['Name', 'City', 'Segment', 'Active']}
      defaultPageSize={6}
      selectionMode='multiple'
      massEdit
    />
  )
}
// #endregion MassEditTable

// #region MassEditFields
export function MassEditFields() {
  const dataStore = useDemoDatabase()
  return (
    <DataSourceTable
      dataSource={dataStore.tryGetDataSource('Customer')}
      dataSourceManager={dataStore}
      include={['Name', 'Segment', 'Active']}
      defaultPageSize={6}
      selectionMode='multiple'
      massEdit
      // only these fields can be set for several records
      massEditFields={['Segment', 'Active']}
    />
  )
}
// #endregion MassEditFields

// #region MassEditBackend
export function MassEditBackend() {
  const dataStore = useDemoDatabase()
  // a FUSE-fx repository reports supportsMassupdate itself (GetCapabilities)
  const customers = useMemo(() => withMassupdate(dataStore.tryGetDataSource('Customer')), [dataStore])
  return (
    <DataSourceTable
      dataSource={customers}
      dataSourceManager={dataStore}
      include={['Name', 'City', 'Segment', 'Active']}
      defaultPageSize={6}
      selectionMode='multiple'
      massEdit
    />
  )
}
// #endregion MassEditBackend

// #region MassEditDialogOwn
export function MassEditDialogOwn() {
  const dataStore = useDemoDatabase()
  const customers: IDataSource = dataStore.tryGetDataSource('Customer')
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState('')
  const [records, setRecords] = useState<any[]>([])
  return (
    <div className='flex flex-col items-start gap-2'>
      <Button
        onClick={async () => {
          setRecords((await allRecords(customers)).slice(0, 3))
          setOpen(true)
        }}
      >Edit the first 3 customers</Button>
      <MassEditDialog
        open={open}
        onClose={() => setOpen(false)}
        dataSource={customers}
        dataSourceManager={dataStore}
        records={records}
        entityLabel='customers'
        onDone={(r) => setResult(`${r.updated} changed, ${r.failed} failed`)}
      />
      <div className='text-xs text-fg-muted'>{result || 'no update yet'}</div>
    </div>
  )
}
// #endregion MassEditDialogOwn

// #region MassEditDialogStates
export function MassEditDialogStates() {
  const dataStore = useDemoDatabase()
  const customers: IDataSource = dataStore.tryGetDataSource('Customer')
  const departments: IDataSource = dataStore.tryGetDataSource('Department')
  const failing = useMemo(
    () =>
      Object.assign(Object.create(customers), {
        entityUpdateMethod: async () => {
          throw new Error('The record is locked')
        },
      }) as IDataSource,
    [customers],
  )
  const [open, setOpen] = useState<'' | 'error' | 'none'>('')
  const [records, setRecords] = useState<any[]>([])
  return (
    <div className='flex flex-wrap gap-2'>
      <Button
        variant='secondary'
        onClick={async () => {
          setRecords((await allRecords(customers)).slice(0, 2))
          setOpen('error')
        }}
      >
        Saving fails
      </Button>
      <Button variant='secondary' onClick={() => setOpen('none')}>
        No field can be set
      </Button>
      <MassEditDialog
        open={open == 'error'}
        onClose={() => setOpen('')}
        dataSource={failing}
        dataSourceManager={dataStore}
        records={records}
        entityLabel='customers'
      />
      <MassEditDialog
        open={open == 'none'}
        onClose={() => setOpen('')}
        dataSource={departments}
        dataSourceManager={dataStore}
        records={[]}
        fields={['Id']}
        entityLabel='departments'
      />
    </div>
  )
}
// #endregion MassEditDialogStates

// #region MassUpdateFunction
export function MassUpdateFunction() {
  const dataStore = useDemoDatabase()
  const customers: IDataSource = dataStore.tryGetDataSource('Customer')
  const [text, setText] = useState('')
  const run = async () => {
    const inactive: any[] = (await allRecords(customers)).filter((c: any) => !c.active)
    // without UI: MassupdateByKeys when the backend supports it, otherwise record by record
    const r = await massUpdateRecords(customers, inactive, { Active: true }, {
      capabilities: await customers.getCapabilities?.(),
      onProgress: (done, total) => setText(`${done} / ${total}`),
    })
    setText(`${r.updated} customers activated`)
  }
  return (
    <div className='flex items-center gap-3'>
      <Button onClick={run}>Activate all inactive customers</Button>
      <span className='text-xs text-fg-muted'>{text}</span>
    </div>
  )
}
// #endregion MassUpdateFunction
