// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { axe } from 'jest-axe'
import App from './App'

describe('Reso-Mate accessibility', () => {
  it('has no automatically detectable axe violations on landing', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )
    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })
})
