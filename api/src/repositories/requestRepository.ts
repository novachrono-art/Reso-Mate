import type { Pool } from 'pg'
import { AppError, RuleViolationError } from '../domain/errors.js'
import type { ChatRoom, ItemRequest } from '../domain/types.js'
import type { RequestRepository } from './interfaces.js'

export class PostgresRequestRepository implements RequestRepository {
  constructor(private readonly pool: Pool) {}

  async create(postId: string, requesterId: string): Promise<ItemRequest> {
    try {
      const result = await this.pool.query(
        `INSERT INTO item_requests (post_id, requester_id)
         VALUES ($1, $2)
         RETURNING id, post_id, requester_id, status, created_at`,
        [postId, requesterId],
      )
      return result.rows[0] as ItemRequest
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new AppError(409, 'DUPLICATE_REQUEST', 'You already requested this post.')
      }
      throw error
    }
  }

  async findById(id: string): Promise<ItemRequest | null> {
    const result = await this.pool.query(
      `SELECT id, post_id, requester_id, status, created_at
       FROM item_requests WHERE id = $1`,
      [id],
    )
    return (result.rows[0] as ItemRequest) ?? null
  }

  async findIncoming(giverId: string): Promise<ItemRequest[]> {
    const result = await this.pool.query(
      `SELECT r.id, r.post_id, r.requester_id, r.status, r.created_at
       FROM item_requests r
       JOIN posts p ON p.id = r.post_id
       WHERE p.giver_id = $1
       ORDER BY r.created_at DESC`,
      [giverId],
    )
    return result.rows as ItemRequest[]
  }

  async findMine(requesterId: string): Promise<ItemRequest[]> {
    const result = await this.pool.query(
      `SELECT r.id, r.post_id, r.requester_id, r.status, r.created_at, c.id AS room_id
       FROM item_requests r
       LEFT JOIN chat_rooms c ON c.request_id = r.id
       WHERE r.requester_id = $1
       ORDER BY r.created_at DESC`,
      [requesterId],
    )
    return result.rows as ItemRequest[]
  }

  async accept(
    postId: string,
    requestId: string,
    giverId: string,
    requesterId: string,
  ): Promise<ChatRoom> {
    const client = await this.pool.connect()
    try {
      await client.query('BEGIN')
      const requestUpdate = await client.query(
        `UPDATE item_requests SET status = 'ACCEPTED'
         WHERE id = $1 AND post_id = $2 AND status = 'PENDING'
         RETURNING id`,
        [requestId, postId],
      )
      if (requestUpdate.rowCount !== 1) {
        throw new RuleViolationError('This request cannot be accepted.')
      }
      await client.query(
        `UPDATE item_requests SET status = 'DECLINED'
         WHERE post_id = $1
           AND id <> $2
           AND status = 'PENDING'`,
        [postId, requestId],
      )
      const postUpdate = await client.query(
        `UPDATE posts SET status = 'PENDING'
         WHERE id = $1 AND giver_id = $2 AND status = 'AVAILABLE'`,
        [postId, giverId],
      )
      if (postUpdate.rowCount !== 1) {
        throw new RuleViolationError('This post cannot be accepted.')
      }
      const room = await client.query(
        `INSERT INTO chat_rooms
         (post_id, request_id, participant_one_id, participant_two_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, post_id, request_id, participant_one_id, participant_two_id, created_at`,
        [postId, requestId, giverId, requesterId],
      )
      await client.query(
        `INSERT INTO loans (post_id, request_id, lender_id, borrower_id)
         SELECT p.id, $2, $3, $4
         FROM posts p
         WHERE p.id = $1 AND p.type = 'LOAN'
         ON CONFLICT (post_id) DO NOTHING`,
        [postId, requestId, giverId, requesterId],
      )
      await client.query('COMMIT')
      return room.rows[0] as ChatRoom
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  async decline(requestId: string, giverId: string): Promise<ItemRequest> {
    const result = await this.pool.query(
      `UPDATE item_requests
       SET status = 'DECLINED'
       WHERE id = $1
         AND status = 'PENDING'
         AND post_id IN (SELECT id FROM posts WHERE giver_id = $2)
       RETURNING id, post_id, requester_id, status, created_at`,
      [requestId, giverId],
    )
    if (!result.rows[0]) throw new RuleViolationError('This request cannot be declined.')
    return result.rows[0] as ItemRequest
  }

  async cancel(requestId: string, requesterId: string): Promise<ItemRequest> {
    const result = await this.pool.query(
      `UPDATE item_requests
       SET status = 'CANCELED'
       WHERE id = $1
         AND requester_id = $2
         AND status = 'PENDING'
       RETURNING id, post_id, requester_id, status, created_at`,
      [requestId, requesterId],
    )
    if (!result.rows[0]) {
      throw new RuleViolationError('This request cannot be canceled.')
    }
    return result.rows[0] as ItemRequest
  }
}
