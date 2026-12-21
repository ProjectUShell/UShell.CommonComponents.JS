import React from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import GuifadFuse from './GuifadFuse'

afterEach(() => vi.unstubAllGlobals())

it('shows the message when the backend cannot be reached', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))
  render(<GuifadFuse rootEntityName='Nation' routePattern='body' fuseUrl='http://localhost:1/' />)
  expect(await screen.findByText(/Failed to fetch/)).toBeInTheDocument()
})
