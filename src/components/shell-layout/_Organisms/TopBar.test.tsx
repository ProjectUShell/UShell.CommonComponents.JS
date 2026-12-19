import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import TopBar from './TopBar'
import { ColorMode, LayoutMode } from '../ShellSettings'

describe('TopBar (nested buttons)', () => {
  it('renders no button inside a button and opens settings and dropdowns', () => {
    const errorSpy = vi.spyOn(console, 'error')
    const command = vi.fn()
    const { container } = render(
      <TopBar
        layoutMode={LayoutMode.Vertical}
        setLayoutMode={() => {}}
        setColorMode={() => {}}
        shellSettings={{ colorMode: ColorMode.Light, layoutMode: LayoutMode.Vertical }}
        toggleSidebarOpen={() => {}}
        title='Shell'
        initialActiveTabIndex={-1}
        topBarElements={[
          { id: 'user', icon: <span>user-icon</span>, dropdown: <button>Logout</button> },
          { id: 'cmd', icon: <span>cmd-icon</span>, command },
        ]}
      />,
    )
    fireEvent.click(screen.getByText('user-icon'))
    expect(screen.getByText('Logout')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Settings'))
    expect(screen.getByText('Layout Mode')).toBeInTheDocument()

    expect(container.querySelectorAll('button button').length).toBe(0)
    expect(errorSpy.mock.calls.some((c) => String(c[0]).includes('validateDOMNesting'))).toBe(false)

    fireEvent.click(screen.getByText('cmd-icon'))
    expect(command).toHaveBeenCalled()
  })
})
