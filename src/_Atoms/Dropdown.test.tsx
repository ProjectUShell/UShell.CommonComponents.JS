import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import Dropdown from './Dropdown'

describe('Dropdown (C-65)', () => {
  it('registers the Escape listener once and removes it from document on unmount', () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    const keydownAdds = () => add.mock.calls.filter((c) => c[0] === 'keydown').length
    const keydownRemoves = () => remove.mock.calls.filter((c) => c[0] === 'keydown').length

    const setIsOpen1 = vi.fn()
    const { rerender, unmount } = render(
      <Dropdown refId='x' setIsOpen={(o) => setIsOpen1(o)}>
        content
      </Dropdown>,
    )
    expect(keydownAdds()).toBe(1)

    // re-render with a new inline callback: listener stays registered once, the new callback is used
    const setIsOpen2 = vi.fn()
    rerender(
      <Dropdown refId='x' setIsOpen={(o) => setIsOpen2(o)}>
        content
      </Dropdown>,
    )
    expect(keydownAdds()).toBe(1)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(setIsOpen1).not.toHaveBeenCalled()
    expect(setIsOpen2).toHaveBeenCalledWith(false)

    unmount()
    expect(keydownRemoves()).toBe(1)
    const handler = add.mock.calls.find((c) => c[0] === 'keydown')![1]
    expect(remove.mock.calls.find((c) => c[0] === 'keydown')![1]).toBe(handler)

    setIsOpen2.mockClear()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(setIsOpen2).not.toHaveBeenCalled()
  })
})
