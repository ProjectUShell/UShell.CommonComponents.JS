/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'fs'
import { join, relative } from 'path'
import { describe, expect, it } from 'vitest'
import { hasIcon } from './iconRegistry'

/*
 * An unknown name renders no icon at all (an empty button). Every name written in the code has to be
 * known: `<Icon name='x'>`, also in conditions (`name={a ? 'x' : 'y'}`), and `icon: 'x'` of
 * descriptions.
 */

const root: string = join(__dirname, '..')
/** pages that show unknown names on purpose */
const onPurpose = ['demo/docs/examples/IconExamples.tsx']

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path: string = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : []
  })
}

/** icon names a source text writes */
export function iconNamesIn(text: string): string[] {
  const expressions: string[] = [
    ...[...text.matchAll(/<Icon\s+name=\{([^}]*)\}/g)].map((m) => m[1]),
    ...[...text.matchAll(/<Icon\s+name=(["'][^"']+["'])/g)].map((m) => m[1]),
    ...[...text.matchAll(/\bicon(?:Name|Key)?: (["'][a-z0-9-]+["'])/g)].map((m) => m[1]),
  ]
  return expressions.flatMap((e) =>
    [...e.matchAll(/["']([a-z][a-z0-9-]*)["']/g)].map((m) => m[1]),
  )
}

describe('icon names in the code', () => {
  it('finds names, also in conditions', () => {
    expect(iconNamesIn(`<Icon name={dark ? 'sun' : 'moon'} /> <Icon name="x" /> icon: 'table',`)).toEqual([
      'sun',
      'moon',
      'x',
      'table',
    ])
  })

  it('are all known to the icon set', () => {
    const unknown: string[] = []
    sources(root).forEach((path) => {
      const file: string = relative(root, path).split('\\').join('/')
      if (onPurpose.includes(file)) return
      // values compared in conditions (status == 'done' ? ...) are no icons
      const text: string = readFileSync(path, 'utf-8').replace(/[=!]==?\s*["'][^"']*["']/g, '')
      iconNamesIn(text)
        .filter((n) => !hasIcon(n))
        .forEach((n) => unknown.push(`${file}: ${n}`))
    })
    expect(unknown).toEqual([])
  })
})
