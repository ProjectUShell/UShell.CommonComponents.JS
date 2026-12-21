// @vitest-environment jsdom
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { EntitySchema, SchemaRoot } from 'fusefx-modeldescription'
import { LocalStoreDataSourceManager } from '../data/LocalDataSourceManager'
import DataSourceImport from './DataSourceImport'
import ImportWizard from './ImportWizard'
import {
  AnalyzeOptions,
  ImportSettings,
  analyzeRows,
  columnsOf,
  completeField,
  convertCell,
  detectDateOrder,
  detectDecimalSign,
  errorFileOf,
  guessColumns,
  guessHeaderRow,
  parseDateText,
  parseNumberText,
} from './importModel'
import { parseCsv, readTable } from './tableFile'
import { excelDate, numberStyleOf } from './xlsx'

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
})

/** a ZIP archive with the given texts */
async function zip(files: { [name: string]: string }): Promise<Blob> {
  const parts: Uint8Array<ArrayBuffer>[] = []
  const directory: Uint8Array<ArrayBuffer>[] = []
  const header = (size: number, name: string, write: (v: DataView) => void) => {
    const bytes = new Uint8Array(size + name.length)
    write(new DataView(bytes.buffer))
    bytes.set(new TextEncoder().encode(name), size)
    return bytes
  }
  const sizeOf = (list: Uint8Array[]): number => list.reduce((n, p) => n + p.length, 0)
  for (const name of Object.keys(files)) {
    const plain = new TextEncoder().encode(files[name])
    // both methods are used in practice
    const method: number = parts.length == 0 ? 0 : 8
    const data =
      method == 0
        ? plain
        : new Uint8Array(
            await new Response(
              new Response(plain).body!.pipeThrough(new CompressionStream('deflate-raw')),
            ).arrayBuffer(),
          )
    const offset: number = sizeOf(parts)
    parts.push(
      header(30, name, (v) => {
        v.setUint32(0, 0x04034b50, true)
        v.setUint16(8, method, true)
        v.setUint16(26, name.length, true)
      }),
      data,
    )
    directory.push(
      header(46, name, (v) => {
        v.setUint32(0, 0x02014b50, true)
        v.setUint16(10, method, true)
        v.setUint32(20, data.length, true)
        v.setUint32(24, plain.length, true)
        v.setUint16(28, name.length, true)
        v.setUint32(42, offset, true)
      }),
    )
  }
  const end = header(22, '', (v) => {
    v.setUint32(0, 0x06054b50, true)
    v.setUint16(10, directory.length, true)
    v.setUint32(12, sizeOf(directory), true)
    v.setUint32(16, sizeOf(parts), true)
  })
  return new Blob([...parts, ...directory, end])
}

const relation = (id: string, type: string, target: string) =>
  `<Relationship Id="${id}" Type="http://x/${type}" Target="${target}"/>`
const workbook = (sheet: string) =>
  zip({
    '_rels/.rels': `<Relationships>${relation('r1', 'officeDocument', 'xl/workbook.xml')}</Relationships>`,
    'xl/workbook.xml':
      '<workbook xmlns:r="http://r"><sheets><sheet name="Hidden" state="hidden" r:id="s2"/>' +
      '<sheet name="People" r:id="s1"/><sheet name="Other" r:id="s2"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': `<Relationships>${
      relation('s1', 'worksheet', 'worksheets/sheet1.xml') +
      relation('s2', 'worksheet', '/xl/worksheets/sheet2.xml') +
      relation('s3', 'sharedStrings', 'sharedStrings.xml') +
      relation('s4', 'styles', 'styles.xml')
    }</Relationships>`,
    'xl/sharedStrings.xml':
      '<sst><si><t>Name</t></si><si><r><t>Mü</t></r><r><t>ller</t></r><rPh><t>x</t></rPh></si></sst>',
    'xl/styles.xml':
      '<styleSheet><numFmts><numFmt numFmtId="164" formatCode="00000"/></numFmts>' +
      '<cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="9"/><xf numFmtId="164"/></cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml': `<worksheet><sheetData>${sheet}</sheetData></worksheet>`,
    'xl/worksheets/sheet2.xml':
      '<worksheet><sheetData><row r="1"><c r="A1"><v>7</v></c></row></sheetData></worksheet>',
  })

describe('readTable', () => {
  it('reads CSV with quotes, line breaks and formula protection', () => {
    expect(parseCsv('a;"b ""x"";\r\n2";\'=1\r\n;;\n"";z')).toEqual([
      ['a', 'b "x";\r\n2', '=1'],
      ['', '', ''],
      ['', 'z'],
    ])
  })

  it('recognizes separator and encoding', async () => {
    const ansi = new Uint8Array([0x4d, 0xfc, 0x6c, 0x6c, 0x2c, 0x31, 0x0a, 0x78, 0x2c, 0x32])
    expect(await readTable(new Blob([ansi]))).toMatchObject({
      encoding: 'windows-1252',
      separator: ',',
      rows: [
        ['Müll', '1'],
        ['x', '2'],
      ],
    })
    // commas in the texts do not matter
    const text = '\ufeffName;City\nA, B;C, D, E\nF;G\n'
    expect(await readTable(new Blob([text]))).toMatchObject({ encoding: 'utf-8', separator: ';' })
    expect((await readTable('sep=|\r\na|b')).rows).toEqual([['a', 'b']])
    expect((await readTable('a\tb\n1\t')).rows).toEqual([
      ['a', 'b'],
      ['1', null],
    ])
  })

  it('reads the values of an Excel workbook', async () => {
    const file = await workbook(
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>Start</t></is></c></row>' +
        '<row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3" s="1"><v>46388</v></c><c r="D3" s="2"><v>0.19</v></c>' +
        '<c r="E3" s="3"><v>42</v></c><c r="F3" t="b"><v>1</v></c><c r="G3"><f>1/3</f><v>0.5</v></c>' +
        '<c r="H3" t="e"><v>#N/A</v></c></row>',
    )
    const table = await readTable(file)
    expect(table.sheets).toEqual(['People', 'Other'])
    expect(table.rows).toEqual([
      ['Name', null, 'Start'],
      [],
      ['Müller', null, '2027-01-01', '19%', '00042', true, 0.5, '#N/A'],
    ])
    expect((await readTable(file, { sheet: 'Other' })).rows).toEqual([[7]])
  })

  it('explains files it cannot read', async () => {
    await expect(readTable(new Blob([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0])]))).rejects.toThrow(
      /password/,
    )
    await expect(readTable(new Blob([new Uint8Array([0x50, 0x4b, 1, 2, 3])]))).rejects.toThrow(
      /damaged/,
    )
    await expect(readTable(new Blob([new Uint8Array([1, 0, 0, 2])]))).rejects.toThrow(/no table/)
  })

  it('knows dates of Excel', () => {
    expect([1, 59, 61, 46387.75, 0.5].map((n) => excelDate(n))).toEqual([
      '1900-01-01',
      '1900-02-28',
      '1900-03-01',
      '2026-12-31T18:00:00',
      '12:00',
    ])
    expect(excelDate(0.5 + 44926, true)).toBe('2027-01-01T12:00:00')
    expect(numberStyleOf(170, '[$-407]d. mmm yyyy;@')).toBe('date')
    expect(numberStyleOf(170, '#,##0.00 "Days"')).toBe(null)
    expect(numberStyleOf(170, '[h]:mm')).toBe('duration')
    expect(numberStyleOf(170, '[Red]0.0%')).toBe('percent')
  })
})

const fields = [
  { name: 'Name', label: 'Name', required: true, aliases: ['Surname'], maxLength: 10 },
  { name: 'Email', label: 'E-Mail' },
  { name: 'Birthday', label: 'Date of birth', kind: 'date' as const },
  { name: 'Salary', label: 'Salary', kind: 'number' as const },
  { name: 'Active', label: 'Active', kind: 'boolean' as const },
].map(completeField)

describe('importModel', () => {
  it('finds headings and columns', () => {
    const rows = [
      ['Report 2026'],
      [],
      ['Surname', 'E-Mail address', 'Active', 'X'],
      ['a', 'b', 1, 2],
    ]
    expect(guessHeaderRow(rows)).toBe(2)
    expect(guessHeaderRow([['a', 1]])).toBe(-1)
    expect(guessColumns(columnsOf(rows, 2), fields)).toEqual({ Name: 0, Email: 1, Active: 2 })
    // two columns fit: the user decides
    expect(guessColumns(columnsOf([['Salary old', 'Salary new']], 0), fields)).toEqual({})
    expect(columnsOf([Array(28).fill(1)], -1)[27].title).toBe('Column AB')
  })

  it('never guesses numbers', () => {
    expect(parseNumberText('1.234,56 €', ',')).toBe(1234.56)
    expect(parseNumberText('EUR 1,234.56', '.')).toBe(1234.56)
    expect(parseNumberText('1.234,5-', ',')).toBe(-1234.5)
    expect(parseNumberText('1.5', ',')).toBeNaN()
    expect(parseNumberText('1.234.5', ',')).toBeNaN()
    expect(parseNumberText('abc', '.')).toBeNaN()
    expect(detectDecimalSign(['1.234', '5,5'])).toBe(',')
    expect(detectDecimalSign(['1.234', '7'])).toBe('unclear')
    expect(detectDecimalSign(['1,5', '1.5'])).toBe('unclear')
    expect(detectDecimalSign(['7', 'x'])).toBe(null)
  })

  it('never guesses dates', () => {
    expect(parseDateText('1.2.26', 'mdy')).toBe('2026-02-01')
    expect(parseDateText('01/02/1955', 'mdy')).toBe('1955-01-02')
    expect(parseDateText('01.02.55', 'dmy')).toBe('1955-02-01')
    expect(parseDateText('31.02.2026', 'dmy')).toBe(null)
    expect(parseDateText('2026-12-31 18:05', 'dmy')).toBe('2026-12-31T18:05:00')
    expect(parseDateText('12/31/2026 6:05 PM', 'mdy')).toBe('2026-12-31T18:05:00')
    expect(detectDateOrder(['01/02/2026', '31/12/2026'])).toBe('dmy')
    expect(detectDateOrder(['01/02/2026'])).toBe('unclear')
    expect(detectDateOrder(['01.02.2026', '2026-02-01', '05/05/2026'])).toBe(null)
  })

  it('converts cells', () => {
    const formats = { decimalSign: ',' as const, dateOrder: 'dmy' as const }
    const value = (cell: any, f: object) =>
      convertCell(cell, completeField({ name: 'x', label: 'x', ...f }), formats)
    expect(value(' a ', {}).value).toBe('a')
    expect(value(42, {}).value).toBe('42')
    expect(value('Ja', { kind: 'boolean' }).value).toBe(true)
    expect(value('maybe', { kind: 'boolean' }).error).toBeTruthy()
    expect(value('19%', { kind: 'number' }).value).toBe(0.19)
    expect(value('19%', { kind: 'number', valueFormat: 'percent' }).value).toBe(19)
    expect(value('de89 3704', { valueFormat: 'iban' }).value).toBe('DE893704')
    const choices = [{ value: 1, label: 'Größe L' }]
    expect(value('groesse l', { kind: 'choice', choices }).value).toBe(1)
    expect(value('XL', { kind: 'choice', choices }).error).toBe('Possible: Größe L')
    expect(value('#WERT!', {}).error).toMatch(/Excel/)
    expect(value('2026-01-01T12:00:00', { kind: 'date' }).error).toBeTruthy()
  })

  const settings: ImportSettings = {
    columns: { Name: 0, Email: 1, Salary: 2 },
    constants: {},
    decimalSign: ',',
    dateOrder: 'dmy',
    keyFields: ['Email'],
    existing: 'skip',
  }
  const rows = [
    ['Name', 'Email', 'Salary'],
    ['Anna', 'a@x', '1,5'],
    ['', 'b@x', 'much'],
    ['Anna', 'A@X', '1,5'],
    [null],
    ['Ben', 'c@x', null],
    ['Carl', 'c@x', '3'],
  ]
  const analyze = (options: Partial<AnalyzeOptions> = {}) =>
    analyzeRows({ rows, headerRow: 0, fields, settings, ...options })
  const brief = (list: Awaited<ReturnType<typeof analyze>>) =>
    list.map((r) => `${r.row} ${r.status} ${r.message ?? Object.keys(r.errors).join()}`.trim())

  it('finds errors, repeated and existing rows', async () => {
    expect(brief(await analyze())).toEqual([
      '2 new',
      '3 error Salary,Name',
      '4 error Row 2 has the same E-Mail',
      '6 new',
      '7 error Row 6 has the same E-Mail',
    ])
    const findExisting = vi.fn(async (keys: any[]) =>
      keys.map((k) => (k.Email == 'c@x' ? [{ name: 'Old', salary: 9 }] : [])),
    )
    expect(brief(await analyze({ findExisting }))[3]).toBe('6 skip Exists already')
    const updated = await analyze({
      findExisting,
      settings: { ...settings, existing: 'update', constants: { Active: true } },
    })
    // the empty cell and the fixed value do not touch the existing record
    expect(updated[3]).toMatchObject({ status: 'update', values: { Name: 'Ben', Email: 'c@x' } })
    expect(Object.keys(updated[3].values)).toEqual(['Name', 'Email'])
    expect(updated[0].values.Active).toBe(true)
    // nothing to store; rules get the whole record
    const validate = vi.fn(() => null)
    const same = await analyze({
      findExisting: async (keys) =>
        keys.map(() => [{ Name: 'Anna', Email: 'a@x', Salary: 1.5, Active: true }]),
      settings: { ...settings, existing: 'update' },
      rows: rows.slice(0, 2),
      validate,
    })
    expect(brief(same)).toEqual(['2 skip No changes'])
    expect(validate).toHaveBeenCalledWith(expect.objectContaining({ Active: true }), false)
  })

  it('uses corrections, answers of the server and what is done', async () => {
    const result = await analyze({
      corrections: { 3: { Name: 'Bea', Salary: 5 } },
      skipped: [4],
      done: [6],
      failures: { 2: { errors: { Name: 'Not allowed' } } },
    })
    expect(brief(result)).toEqual([
      '2 error Name',
      '3 new',
      '4 skip Skipped by you',
      '6 done',
      '7 error Row 6 has the same E-Mail',
    ])
  })

  it('writes rows with errors so that they can be imported again', async () => {
    const [row] = await analyze({ rows: [['N'], ['=1+1', '-5,00', '+49 1']] })
    const text: string = errorFileOf(columnsOf([['N', 'M', 'T']], 0), [{ row, reason: 'x;y' }], ',')
    expect(text).toContain("'=1+1;-5,00;")
    expect((await readTable(text)).rows[1]).toEqual(['=1+1', '-5,00', '+49 1', 'x;y'])
  })
})

const csv = (text: string) => new File([text], 'people.csv', { type: 'text/csv' })
const choose = (file: File) =>
  fireEvent.change(screen.getByTestId('file-input'), { target: { files: [file] } })
const click = (name: string | RegExp, inside: HTMLElement = document.body) =>
  fireEvent.click(within(inside).getByRole('button', { name }))

describe('ImportWizard', () => {
  const simple = [
    { name: 'name', label: 'Name', required: true },
    { name: 'age', label: 'Age', kind: 'integer' as const },
  ]

  it('imports, corrects and tries again what failed', async () => {
    const saveRow = vi.fn(async (row: any) => {
      if (row.values.name == 'Ben' && row.values.age == 5) throw new Error('Too young')
    })
    const onImported = vi.fn()
    render(<ImportWizard fields={simple} saveRow={saveRow} onImported={onImported} />)
    choose(csv('Name;Age\nAnna;30\nBen;5\nCarl;x\nDora;x\n'))
    await screen.findByText('4 rows, 2 columns')
    click('Next')
    await screen.findByLabelText('Column for Name')
    click('Next')
    expect(await screen.findByRole('button', { name: 'Errors (2)' })).toBeTruthy()

    // one correction for both rows with "x"
    click('Correct errors')
    let dialog = await screen.findByRole('dialog', { name: 'Correct row 4' })
    fireEvent.change(within(dialog).getByLabelText('Age'), { target: { value: '40' } })
    fireEvent.click(within(dialog).getByLabelText('Also in 1 other row with "x"'))
    click('Apply', dialog)
    await waitFor(() => expect(screen.queryByRole('button', { name: /Errors/ })).toBeNull())
    click('Next')
    await screen.findByRole('button', { name: 'Import 4 rows' })
    click('Import 4 rows')
    expect(await screen.findByText('1 row could not be stored')).toBeTruthy()
    expect(screen.getByText('Row 3: Too young')).toBeTruthy()
    expect(onImported).toHaveBeenLastCalledWith({ created: 3, updated: 0, skipped: 0, failed: 1 })

    // only the failed row is stored again
    click('Show')
    click('Correct errors')
    dialog = await screen.findByRole('dialog', { name: 'Correct row 3' })
    fireEvent.change(within(dialog).getByLabelText('Age'), { target: { value: '50' } })
    click('Apply', dialog)
    await waitFor(() => expect(screen.queryByRole('button', { name: /Errors/ })).toBeNull())
    click('Next')
    click(await screen.findByRole('button', { name: 'Import 1 row' }).then(() => 'Import 1 row'))
    expect(await screen.findByText('4 rows imported')).toBeTruthy()
    expect(saveRow.mock.calls.map(([r]) => r.values)).toEqual([
      { name: 'Anna', age: 30 },
      { name: 'Ben', age: 5 },
      { name: 'Carl', age: 40 },
      { name: 'Dora', age: 40 },
      { name: 'Ben', age: 50 },
    ])
  })

  it('asks for the format, required columns and takes copied cells', async () => {
    render(
      <ImportWizard
        fields={[...simple, { name: 'pay', label: 'Pay', kind: 'number' }]}
        saveRow={async () => undefined}
      />,
    )
    fireEvent.paste(document.body, {
      clipboardData: { getData: () => 'Who\tPay\nAnna\t1.234\n', files: [] },
    })
    await screen.findByText('1 row, 2 columns')
    click('Next')
    await screen.findByLabelText('Column for Name')
    click('Next')
    expect(await screen.findByText('Required')).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Column for Name' }), {
      key: 'ArrowDown',
    })
    fireEvent.click(await screen.findByRole('option', { name: /Who/ }))
    click('Next')
    expect(await screen.findByText('Choose how the numbers are written.')).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('combobox', { name: /Numbers/ }), { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: /German/ }))
    click('Next')
    expect(await screen.findByRole('button', { name: 'New (1)' })).toBeTruthy()
    expect(screen.getByText(/^1[.,\s]?234$/)).toBeTruthy()
  })

  it('can be cancelled between two rows and goes on later', async () => {
    let go: () => void = () => undefined
    const saveRow = vi.fn(() => new Promise<void>((r) => (go = r)))
    render(<ImportWizard fields={simple} saveRow={saveRow} />)
    choose(csv('Name\nA\nB\nA\n'))
    await screen.findByText('3 rows, 1 column')
    click('Next')
    await screen.findByLabelText('Column for Name')
    click('Next')
    await screen.findByText('Row 4 has the same content as another one.')
    click('Skip it')
    await screen.findByRole('button', { name: 'New (2)' })
    click('Next')
    await screen.findByRole('button', { name: 'Import 2 rows' })
    click('Import 2 rows')
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel the import' }))
    go()
    expect(await screen.findByText(/1 row stored, 1 row still to do/)).toBeTruthy()
    expect(saveRow).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Import 1 row' })).toBeTruthy()
  })
})

describe('DataSourceImport', () => {
  const entity = (name: string, list: object[], extra: object[] = []) =>
    Object.assign(new EntitySchema(), {
      name,
      namePlural: name + 's',
      primaryKeyIndexName: 'Id',
      indices: [{ name: 'Id', unique: true, memberFieldNames: ['Id'] }, ...extra],
      fields: [{ name: 'Id', type: 'Int32', required: true, dbGeneratedIdentity: true }, ...list],
    })
  const root = Object.assign(new SchemaRoot(), {
    entities: [
      entity('Bank', [
        { name: 'Title', type: 'String', required: true, identityLabel: true },
        { name: 'Bic', type: 'String', required: false, filterable: 2 },
      ]),
      entity(
        'Person',
        [
          { name: 'Email', type: 'String', required: true },
          { name: 'City', type: 'String', required: false },
          { name: 'BankId', type: 'Int32', required: false },
        ],
        [
          { name: 'Email', unique: true, memberFieldNames: ['Email'] },
          { name: 'BankId', unique: false, memberFieldNames: ['BankId'] },
        ],
      ),
    ],
    relations: [
      {
        name: 'Bank',
        primaryEntityName: 'Bank',
        foreignEntityName: 'Person',
        foreignKeyIndexName: 'BankId',
        isLookupRelation: true,
      },
    ],
  }) as SchemaRoot

  it('resolves references and changes existing records', async () => {
    localStorage.clear()
    const manager = new LocalStoreDataSourceManager(root, 'import-test')
    const banks = manager.tryGetDataSource('Bank')!
    const persons = manager.tryGetDataSource('Person')!
    await banks.entityInsertMethod({ Id: 1, Title: 'Bank XY', Bic: 'XYZ' } as any)
    await banks.entityInsertMethod({ Id: 2, Title: 'Other', Bic: 'OTH' } as any)
    await persons.entityInsertMethod({ Id: 7, Email: 'a@x', City: 'Bonn', BankId: 2 } as any)
    render(<DataSourceImport dataSource={persons} dataSourceManager={manager} allowUpdate />)
    choose(csv('EMail;City;Bank\na@x;;bank xy\nb@x;Köln;OTH\nc@x;Ulm;Nobody\n'))
    await screen.findByText('3 rows, 3 columns')
    click('Next')
    fireEvent.click(await screen.findByRole('radio', { name: /Change/ }))
    click('Next')
    expect(await screen.findByText('"Nobody" was not found')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Changes (1)' })).toBeTruthy()
    click('Next')
    await screen.findByRole('button', { name: 'Import 2 rows' })
    click('Import 2 rows')
    expect(await screen.findByText('2 rows imported')).toBeTruthy()
    const { page } = await persons.getRecords()
    expect(page.length).toBe(2)
    expect(page.find((p: any) => p.Id == 7)).toMatchObject({ City: 'Bonn', BankId: 1 })
    expect(page.find((p: any) => p.Id != 7)).toMatchObject({
      Email: 'b@x',
      City: 'Köln',
      BankId: 2,
    })
  })
})
