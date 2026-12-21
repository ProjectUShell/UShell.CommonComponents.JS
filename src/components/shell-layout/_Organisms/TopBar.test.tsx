import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import TopBar from './TopBar'
import { ColorMode, LayoutMode } from '../ShellSettings'
import { initialsOf } from '../_Molecules/UserMenu'

const renderTopBar = (props: Partial<React.ComponentProps<typeof TopBar>> = {}) =>
  render(
    <TopBar
      layoutMode={LayoutMode.Vertical}
      setLayoutMode={() => {}}
      setColorMode={() => {}}
      shellSettings={{ colorMode: ColorMode.Light, layoutMode: LayoutMode.Vertical }}
      toggleSidebarOpen={() => {}}
      title='Shell'
      initialActiveTabIndex={-1}
      {...props}
    />,
  )

describe('TopBar actions', () => {
  it('renders no button inside a button, names every button and runs commands', () => {
    const errorSpy = vi.spyOn(console, 'error')
    const command = vi.fn()
    const { container } = renderTopBar({
      topBarElements: [
        {
          id: 'UsecaseList',
          label: 'Open use cases',
          badge: 2,
          icon: <span>uc-icon</span>,
          dropdown: <button>Customer 1</button>,
        },
        { id: 'cmd', icon: <span>cmd-icon</span>, command },
        {
          id: 'old',
          icon: <button className='align-middle'>old-icon</button>,
          dropdown: <div>old menu</div>,
        },
        { id: 'scope', icon: <button>Tenant: A</button> },
      ],
    })
    expect(screen.getByRole('button', { name: 'Open use cases (2)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tenant: A' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'cmd' }))
    expect(command).toHaveBeenCalled()
    expect(container.querySelectorAll('button button').length).toBe(0)
    expect(errorSpy.mock.calls.some((c) => String(c[0]).includes('validateDOMNesting'))).toBe(false)
  })

  it('switches from one menu to the next with one click and closes after a choice', async () => {
    renderTopBar({
      topBarElements: [
        {
          id: 'list',
          label: 'Open use cases',
          icon: <span>uc</span>,
          dropdown: <button>Customer 1</button>,
        },
      ],
      user: { signedIn: true, name: 'Anna Berg', detail: 'anna@example.com', onSignOut: () => {} },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Open use cases' }))
    expect(await screen.findByText('Customer 1')).toBeInTheDocument()
    const avatar = screen.getByRole('button', { name: /Anna Berg/ })
    fireEvent.pointerDown(avatar)
    fireEvent.mouseDown(avatar)
    fireEvent.click(avatar)
    expect(await screen.findByText('anna@example.com')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Customer 1')).toBeNull())
  })

  it('shows the user, signs out and opens the appearance in a side panel', async () => {
    const signOut = vi.fn()
    const setColorMode = vi.fn()
    renderTopBar({ user: { signedIn: true, name: 'Anna Berg', onSignOut: signOut }, setColorMode })
    const avatar = screen.getByRole('button', { name: /Anna Berg/ })
    expect(avatar).toHaveTextContent('AB')
    fireEvent.click(avatar)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Dark mode' }))
    expect(setColorMode).toHaveBeenCalledWith(ColorMode.Dark)
    fireEvent.click(avatar)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalled()
    fireEvent.click(avatar)
    fireEvent.click(await screen.findByRole('menuitem', { name: /Appearance/ }))
    const panel = await screen.findByRole('dialog', { name: 'Appearance' })
    fireEvent.click(within(panel).getByRole('radio', { name: 'At the top' }))
    expect(within(panel).getByRole('radio', { name: 'Dark' })).toBeInTheDocument()
  })

  it('offers signing in and only settings without a user', async () => {
    const signIn = vi.fn()
    const { unmount } = renderTopBar({ user: { signedIn: false, onSignIn: signIn } })
    fireEvent.click(screen.getByRole('button', { name: /Not signed in/ }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign in' }))
    expect(signIn).toHaveBeenCalled()
    unmount()
    renderTopBar()
    expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument()
  })

  it('makes initials of names, mail addresses and ids', () => {
    expect(initialsOf('Anna Berg')).toBe('AB')
    expect(initialsOf('anna.maria.berg@example.com')).toBe('AB')
    expect(initialsOf('admin')).toBe('AD')
    expect(initialsOf('')).toBe('')
    expect(initialsOf('2100649549919072334')).toBe('')
  })
})
