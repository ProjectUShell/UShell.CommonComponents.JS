import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadJson, safeGetItem, safeJsonParse, saveJson } from './SafeStorage'
import {
  ColorMode,
  LayoutMode,
  loadShellSettings,
  saveShellSettings,
} from '../components/shell-layout/ShellSettings'
import {
  loadActiveShellMenuState,
  loadShellMenuStates,
  saveShellMenuState,
  ShellMenuState,
} from '../components/shell-layout/ShellMenuState'
import { LocalStorageReportRepository } from '../components/report/LocalStorageReportRepository'
import { ReportDefinition } from '../components/report/ReportDefinition'

describe('SafeStorage (C-63)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('returns the fallback for missing or corrupt JSON', () => {
    expect(safeJsonParse(null, 1)).toBe(1)
    expect(safeJsonParse('{broken', 2)).toBe(2)
    expect(safeJsonParse('null', 3)).toBe(3)
    expect(loadJson('missing', { a: 1 })).toEqual({ a: 1 })
  })

  it('does not throw when the storage is not accessible (privacy mode)', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    expect(safeGetItem('x')).toBeNull()
    expect(saveJson('x', { a: 1 })).toBe(false)
    expect(loadShellSettings()).toEqual({
      colorMode: ColorMode.Light,
      layoutMode: LayoutMode.Vertical,
    })
    expect(() =>
      saveShellSettings({ colorMode: ColorMode.Dark, layoutMode: LayoutMode.Horizontal }),
    ).not.toThrow()
    expect(loadShellMenuStates()).toEqual([])
    expect(loadActiveShellMenuState()).toBe('')
  })

  it('loadShellSettings falls back to defaults for corrupt values', () => {
    localStorage.setItem('ShellSettings', '{corrupt')
    expect(loadShellSettings()).toEqual({
      colorMode: ColorMode.Light,
      layoutMode: LayoutMode.Vertical,
    })
    saveShellSettings({ colorMode: ColorMode.Dark, layoutMode: LayoutMode.Horizontal })
    expect(loadShellSettings()).toEqual({
      colorMode: ColorMode.Dark,
      layoutMode: LayoutMode.Horizontal,
    })
  })

  it('loadShellMenuStates ignores corrupt values and entries', () => {
    localStorage.setItem('ShellMenuStates', '{corrupt')
    expect(loadShellMenuStates()).toEqual([])
    localStorage.setItem('ShellMenuStates', JSON.stringify([null, { id: 'a' }, 5]))
    const states = loadShellMenuStates()
    expect(states.length).toBe(1)
    expect(states[0].id).toBe('a')
    expect(states[0].menuItemStateById).toEqual({})

    const s = new ShellMenuState()
    s.id = 'b'
    saveShellMenuState(s, true)
    expect(loadShellMenuStates().map((x) => x.id)).toEqual(['a', 'b'])
    expect(loadActiveShellMenuState()).toBe('b')
  })
})

describe('LocalStorageReportRepository (C-63/C-64)', () => {
  beforeEach(() => localStorage.clear())

  function report(name: string, limit = 20): ReportDefinition {
    return { ...new ReportDefinition(), name, folder: 'My', limit }
  }

  it('updates a report without deleting the following reports', async () => {
    const repo = new LocalStorageReportRepository()
    await repo.addOrUpdateReport(report('a'))
    await repo.addOrUpdateReport(report('b'))
    await repo.addOrUpdateReport(report('c'))
    await repo.addOrUpdateReport(report('a', 99))
    const reports = await repo.getReports()
    expect(reports.map((r) => r.name).sort()).toEqual(['a', 'b', 'c'])
    expect(reports.find((r) => r.name == 'a')!.limit).toBe(99)
  })

  it('returns no reports for corrupt storage instead of throwing', async () => {
    localStorage.setItem('LocalStorageReportRepository', '{corrupt')
    await expect(new LocalStorageReportRepository().getReports()).resolves.toEqual([])
  })
})
