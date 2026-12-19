import { describe, expect, it, vi } from 'vitest'
import { IDataSource } from 'ushell-modulebase'
import { EntitySchema } from 'fusefx-modeldescription'
import {
  escapeSvValue,
  exportTableToCsv,
  exportToCsv,
  exportToTsv,
  readAllRecords,
} from './IoUtils'

const schema = {
  name: 'Customer',
  fields: [
    { name: 'Id', type: 'int32' },
    { name: 'Name', type: 'string' },
    { name: 'Address', type: 'object' },
  ],
  indices: [],
} as unknown as EntitySchema

function createDataSource(records: any[], total: number = records.length): IDataSource {
  return {
    entitySchema: schema,
    getRecords: vi.fn().mockImplementation((filter: any, paging: any) => {
      const start = (paging.pageNumber - 1) * paging.pageSize
      return Promise.resolve({ page: records.slice(start, start + paging.pageSize), total })
    }),
  } as unknown as IDataSource
}

function readBlob(b: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.readAsText(b)
  })
}

describe('readAllRecords', () => {
  it('stops after a short page', async () => {
    const ds = createDataSource([1, 2, 3, 4, 5].map((id) => ({ id })))
    const all = await readAllRecords(ds, {} as any, [], 2)
    expect(all).toHaveLength(5)
    expect(ds.getRecords).toHaveBeenCalledTimes(3)
  })

  it('stops when total records are read (no empty page request)', async () => {
    const ds = createDataSource([1, 2, 3, 4].map((id) => ({ id })))
    await readAllRecords(ds, {} as any, [], 2)
    expect(ds.getRecords).toHaveBeenCalledTimes(2)
  })

  it('reads only one page for an empty result', async () => {
    const ds = createDataSource([])
    expect(await readAllRecords(ds, {} as any, [])).toEqual([])
    expect(ds.getRecords).toHaveBeenCalledTimes(1)
  })
})

describe('escapeSvValue', () => {
  it('quotes separators, quotes and line breaks', () => {
    expect(escapeSvValue('a;b', ';')).toBe('"a;b"')
    expect(escapeSvValue('say "hi"', ';')).toBe('"say ""hi"""')
    expect(escapeSvValue('l1\nl2', '\t')).toBe('"l1\nl2"')
    expect(escapeSvValue('a\tb', '\t')).toBe('"a\tb"')
    expect(escapeSvValue(null, ';')).toBe('')
  })

  it('neutralizes formulas but not negative numbers', () => {
    expect(escapeSvValue('=HYPERLINK("x")', ';')).toBe('"\'=HYPERLINK(""x"")"')
    expect(escapeSvValue('+1', ';')).toBe("'+1")
    expect(escapeSvValue('@SUM(A1)', ';')).toBe("'@SUM(A1)")
    expect(escapeSvValue(-5, ';')).toBe('-5')
  })

  it('writes objects as JSON', () => {
    expect(escapeSvValue({ city: 'X' }, '\t')).toBe('"{""city"":""X""}"')
  })
})

describe('exportToCsv / exportToTsv', () => {
  const records = [
    { name: 'Smith; John', id: 1, extra: 'ignored', address: { city: 'Berlin' } },
    { id: 2, name: '=cmd' },
  ]

  it('writes header and rows in schema field order', async () => {
    const blob = await exportToCsv(createDataSource(records), {} as any, [])
    expect(await readBlob(blob)).toBe(
      'Id;Name;Address\r\n' + '1;"Smith; John";"{""city"":""Berlin""}"\r\n' + "2;'=cmd;\r\n",
    )
    expect((blob as File).name).toBe('Customer.csv')
  })

  it('names the tsv file after the entity', async () => {
    const blob = await exportToTsv(createDataSource(records), {} as any, [])
    expect((blob as File).name).toBe('Customer.tsv')
    expect((await readBlob(blob)).split('\r\n')[0]).toBe('Id\tName\tAddress')
  })

  it('exports table columns with rendered values', async () => {
    const blob = await exportTableToCsv(createDataSource(records), {} as any, [], [
      { label: 'Name', fieldName: 'Name', fieldType: 'string', key: 'n' },
      {
        label: 'No.',
        fieldName: 'id',
        fieldType: 'int32',
        key: 'i',
        onRenderCell: (v: any) => `#${v}`,
      },
    ] as any)
    expect(await readBlob(blob)).toBe('Name;No.\r\n"Smith; John";#1\r\n\'=cmd;#2\r\n')
  })
})
