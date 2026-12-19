import React from 'react'
import { describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import GlobalElementsContainer, {
  addGlobalElement,
  addGlobalElement2,
  removeGlobalElement,
} from './GlobalElementsContainer'

describe('GlobalElementsContainer (C-66)', () => {
  it('keeps elements added before a container is mounted', () => {
    addGlobalElement('early', <div>early element</div>)
    const { unmount } = render(<GlobalElementsContainer />)
    expect(screen.getByText('early element')).toBeInTheDocument()
    act(() => removeGlobalElement('early'))
    expect(screen.queryByText('early element')).not.toBeInTheDocument()
    unmount()
  })

  it('creates its host element when #root2 does not exist', () => {
    expect(document.getElementById('root2')).toBeNull()
    act(() => {
      addGlobalElement2('lazy', <div>lazy element</div>)
    })
    const host = document.getElementById('root2')
    expect(host).not.toBeNull()
    expect(host!.textContent).toContain('lazy element')

    // a second element uses the same root
    act(() => {
      addGlobalElement2('lazy2', <div>second element</div>)
    })
    expect(document.querySelectorAll('#root2').length).toBe(1)
    expect(host!.textContent).toContain('second element')

    act(() => {
      removeGlobalElement('lazy')
      removeGlobalElement('lazy2')
    })
    expect(host!.textContent).not.toContain('lazy element')
  })
})
