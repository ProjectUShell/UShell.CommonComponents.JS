import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import TrashIcon from '../_Icons/TrashIcon'
import FunnelIcon from '../_Icons/FunnelIcon'
import { getIcon } from '../utils/IconLib'
import Icon from './Icon'
import { getIconNames, hasIcon, registerIcons, resolveIconName } from './iconRegistry'
import { iconAliases } from './iconAliases'
import { iconSet } from './iconSet'

const svg = (c: HTMLElement) => c.querySelector('svg')!
const drawing = (c: HTMLElement) => svg(c).innerHTML

describe('icon names', () => {
  it('names of other libraries and former names lead to the set', () => {
    const cases: { [name: string]: string | undefined } = {
      user: 'user',
      'fa-user': 'user',
      'fa-solid fa-gear fa-lg': 'settings',
      'fas fa-chart-line': 'chart-line',
      'pi pi-pencil': 'pencil',
      'pi-star-fill': 'star',
      'fa-file-alt': 'file',
      ChartLine: 'chart-line',
      Trash2: 'trash-2',
      Power: 'power',
      DATABASE: 'database',
      moneystack: 'banknote',
      ArrowUturnLeft: 'undo-2',
      'no-such': undefined,
      constructor: undefined,
      '': undefined,
    }
    Object.keys(cases).forEach((n) => expect([n, resolveIconName(n)]).toEqual([n, cases[n]]))
  })
  it('all icon keys of the demo and BFF modules are known', () => {
    const keys =
      'table database chart-line table-columns sitemap palette keyboard comment check chart-bar users shield-halved building-columns user building key'
    keys.split(' ').forEach((k) => expect([k, hasIcon('fa-' + k)]).toEqual([k, true]))
  })
  it('aliases point to existing icons and hide none', () => {
    Object.entries(iconAliases).forEach(([alias, name]) => {
      expect(iconSet[name], alias).toBeTruthy()
      expect(alias in iconSet, alias).toBe(false)
    })
  })
})

describe('Icon', () => {
  it('sizes, label and decoration', () => {
    const { container, rerender } = render(<Icon name='user' />)
    expect(svg(container)).toHaveAttribute('width', '16')
    expect(svg(container)).toHaveAttribute('aria-hidden', 'true')
    rerender(<Icon name='user' size={32} label='Customer' filled />)
    expect(screen.getByRole('img', { name: 'Customer' })).toHaveAttribute('width', '32')
    expect(svg(container)).toHaveAttribute('fill', 'currentColor')
    expect(svg(container)).not.toHaveAttribute('aria-hidden')
  })

  it('unknown names: fallback and one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    render(<Icon name='nope' fallback='?' />)
    render(<Icon name='nope' />)
    render(<Icon name='' />)
    expect(screen.getByText('?')).toBeInTheDocument()
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })

  it('registered icons appear later too; the set cannot be replaced', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { container } = render(<Icon name='Acme-Late' size='large' className='x' />)
    expect(container).toBeEmptyDOMElement()
    act(() =>
      registerIcons({
        'acme-late': <svg data-testid='own' />,
        'acme-comp': (p: any) => <svg {...p} data-testid='comp' />,
        user: () => <b>wrong</b>,
      }),
    )
    expect(screen.getByTestId('own').parentElement).toHaveStyle({ width: '20px' })
    render(<Icon name='acme-comp' />)
    expect(screen.getByTestId('comp')).toHaveAttribute('width', '16')
    expect(getIconNames()).toContain('acme-late')
    expect(render(<Icon name='user' />).container.querySelector('b')).toBeNull()
    warn.mockRestore()
  })

  it('getIcon and the former icon files keep their sizes', () => {
    expect(render(getIcon('')).container).toBeEmptyDOMElement()
    expect(svg(render(getIcon('moneystack')).container).style.width).toBe('1.5rem')
    const trash = render(<TrashIcon size={1} />).container
    expect(svg(trash)).toHaveAttribute('width', '1rem')
    expect(drawing(trash)).toBe(drawing(render(<Icon name='trash-2' />).container))
    // this one took steps of 0.25rem
    expect(svg(render(<FunnelIcon size={4} />).container)).toHaveAttribute('width', '1rem')
  })
})
