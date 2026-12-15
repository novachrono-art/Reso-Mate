import { describe, expect, it } from 'vitest'
import { mergeMessages } from './mergeMessages'

describe('mergeMessages', () => {
  it('keeps a live message once when it is also in history', () => {
    const message = { id: 'm1', created_at: '2026-12-15T10:00:00Z' }
    const merged = mergeMessages([message], [message])
    expect(merged).toEqual([message])
  })
})
