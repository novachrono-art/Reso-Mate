import { describe, expect, it } from 'vitest'

function publicUser(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    email: String(row.email),
    display_name: String(row.display_name),
    created_at: String(row.created_at),
  }
}

describe('DTO privacy', () => {
  it('never exposes exact_location or password_hash from a public user', () => {
    const result = publicUser({
      id: '1',
      email: 'member@example.com',
      display_name: 'Member',
      created_at: '2026-01-01',
      password_hash: 'secret',
      exact_location: 'POINT(77 12)',
    })
    const json = JSON.stringify(result)
    expect(json).not.toContain('password_hash')
    expect(json).not.toContain('exact_location')
  })
})
