import { describe, expect, it } from 'vitest'
import type { Pool } from 'pg'
import { PostgresRequestRepository } from './requestRepository.js'

describe('PostgresRequestRepository.accept', () => {
  it('declines other pending requests in the acceptance transaction', async () => {
    const statements: string[] = []
    const client = {
      query: async (sql: string) => {
        statements.push(sql)
        if (sql.includes("UPDATE item_requests SET status = 'ACCEPTED'")) {
          return { rowCount: 1, rows: [{ id: 'request-1' }] }
        }
        if (sql.includes("UPDATE posts SET status = 'PENDING'")) {
          return { rowCount: 1, rows: [] }
        }
        if (sql.includes('INSERT INTO chat_rooms')) {
          return {
            rowCount: 1,
            rows: [{
              id: 'room-1',
              post_id: 'post-1',
              request_id: 'request-1',
              participant_one_id: 'giver-1',
              participant_two_id: 'requester-1',
              created_at: '2026-12-15',
            }],
          }
        }
        return { rowCount: 1, rows: [] }
      },
      release: () => undefined,
    }
    const pool = {
      connect: async () => client,
    } as unknown as Pool
    const repository = new PostgresRequestRepository(pool)

    await repository.accept('post-1', 'request-1', 'giver-1', 'requester-1')
    expect(statements.some((sql) => sql.includes("SET status = 'DECLINED'"))).toBe(true)
  })
})
