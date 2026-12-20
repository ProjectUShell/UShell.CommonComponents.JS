import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, screen } from '@testing-library/react'
import { showNotification } from './Notification'

describe('Notification (C-60)', () => {
  it('stacks notifications in one container with status/alert roles and removes them', () => {
    vi.useFakeTimers()
    try {
      act(() => {
        showNotification('saved', 'Success')
        showNotification('failed', 'Error')
      })
      act(() => {
        vi.advanceTimersByTime(5)
      })
      const stacks = document.querySelectorAll('.UShell_NotificationStack')
      expect(stacks.length).toBe(1)
      expect(stacks[0].textContent).toContain('saved')
      expect(stacks[0].textContent).toContain('failed')
      expect(screen.getByRole('status')).toHaveTextContent('saved')
      expect(screen.getByRole('alert')).toHaveTextContent('failed')
      // stacked notifications are not fixed at the same spot
      expect(screen.getByRole('status').className).not.toMatch(/\bfixed\b/)

      act(() => {
        vi.advanceTimersByTime(8100)
      })
      expect(document.querySelector('.UShell_NotificationStack')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})
