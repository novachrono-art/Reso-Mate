// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocationPrompt } from './LocationPrompt'

describe('LocationPrompt', () => {
  afterEach(cleanup)
  it('shows manual entry after denied permission', () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((_success, error) => error?.({
          code: 1,
          message: 'Denied',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError)),
      },
    })
    render(<LocationPrompt onCoordinates={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(screen.getByText(/Location permission is unavailable/i)).toBeTruthy()
  })

  it('validates manual coordinates beside the fields', () => {
    render(<LocationPrompt onCoordinates={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enter location manually' }))
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '91' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '181' } })
    fireEvent.click(screen.getByRole('button', { name: 'Use this location' }))
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(1)
  })
})
