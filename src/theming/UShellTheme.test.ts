import { afterEach, describe, expect, it } from 'vitest'
import {
  applyUShellTheme,
  defaultUShellPrimaryColor,
  getAppliedUShellTheme,
  resolveUShellTheme,
  ushellLooks,
} from './UShellTheme'

afterEach(() => {
  const html = document.documentElement
  html.removeAttribute('data-ushell-look')
  html.removeAttribute('data-ushell-density')
  html.style.removeProperty('--ushell-primary')
  html.classList.remove('dark')
})

describe('applyUShellTheme', () => {
  it('sets look, density, primary color and dark mode on <html>', () => {
    applyUShellTheme({
      look: 'dense',
      density: 'compact',
      primaryColor: '#ff0000',
      colorMode: 'dark',
    })
    const html = document.documentElement
    expect(html.getAttribute('data-ushell-look')).toBe('dense')
    expect(html.getAttribute('data-ushell-density')).toBe('compact')
    expect(html.style.getPropertyValue('--ushell-primary')).toBe('#ff0000')
    expect(html.classList.contains('dark')).toBe(true)
    expect(getAppliedUShellTheme()).toEqual({
      look: 'dense',
      density: 'compact',
      primaryColor: '#ff0000',
      colorMode: 'dark',
    })
  })

  it('leaves undefined options unchanged and falls back for unknown looks', () => {
    applyUShellTheme({ look: 'soft' })
    applyUShellTheme({ density: 'normal' })
    expect(document.documentElement.getAttribute('data-ushell-look')).toBe('soft')
    applyUShellTheme({ look: 'neon' as any })
    expect(document.documentElement.getAttribute('data-ushell-look')).toBe('business')
  })

  it('applies to a nested scope element', () => {
    const div = document.createElement('div')
    applyUShellTheme({ look: 'minimal' }, div)
    expect(div.getAttribute('data-ushell-look')).toBe('minimal')
    expect(document.documentElement.getAttribute('data-ushell-look')).toBeNull()
  })
})

describe('resolveUShellTheme', () => {
  it('uses defaults without CI and user values', () => {
    expect(resolveUShellTheme(null, null)).toEqual({
      look: 'business',
      primaryColor: defaultUShellPrimaryColor,
      density: 'normal',
      colorMode: 'light',
    })
  })

  it('user values win over CI values, invalid values are ignored', () => {
    const t = resolveUShellTheme(
      { look: 'dense', primaryColor: '#123456', density: 'compact' },
      { look: 'soft', primaryColor: '' },
    )
    expect(t.look).toBe('soft')
    expect(t.primaryColor).toBe('#123456')
    expect(t.density).toBe('compact')
  })

  it('CI can forbid customizing (color mode stays the user choice)', () => {
    const t = resolveUShellTheme(
      { look: 'dense', primaryColor: '#123456', allowUserCustomizing: false },
      { look: 'soft', primaryColor: '#ff0000', colorMode: 'dark' },
    )
    expect(t.look).toBe('dense')
    expect(t.primaryColor).toBe('#123456')
    expect(t.colorMode).toBe('dark')
  })
})

describe('looks.css', () => {
  // a look that misses a value would inherit it from the look around it (nested scopes)
  it('defines every value in every look', async () => {
    // read like the docs tests do (the type check does not know node)
    const { readFileSync } = await import('node:fs' as string)
    const css: string = readFileSync('src/styles/looks.css', 'utf8')
    const block = (look: string): string => {
      const start: number = css.indexOf(`[data-ushell-look='${look}'] {`)
      expect(start, look).toBeGreaterThan(-1)
      return css.slice(start, css.indexOf('}', start))
    }
    const names = (text: string): string[] =>
      Array.from(text.matchAll(/^\s*(--us[ld]?-[a-z0-9-]+):/gm))
        .map((m) => m[1])
        .filter((n) => !n.endsWith('-region'))
        .sort()
    const expected: string[] = names(block('business'))
    expect(expected).toContain('--us-look-heading-font')
    ushellLooks.forEach((l) => expect(names(block(l.id)), l.id).toEqual(expected))
  })
})
