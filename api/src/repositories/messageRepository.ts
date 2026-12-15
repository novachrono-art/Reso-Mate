import type { Pool } from 'pg'
import type { ChatRoom, Message } from '../domain/types.js'
import type { MessageRepository } from './interfaces.js'

export class PostgresMessageRepository implements MessageRepository {
  constructor(private readonly pool: Pool) {}

  async findRoom(roomId: string, userId: string): Promise<ChatRoom | null> {
    const result = await this.pool.query(
      `SELECT id, post_id, request_id, participant_one_id, participant_two_id, created_at
       FROM chat_rooms
       WHERE id = $1
         AND (participant_one_id = $2 OR participant_two_id = $2)`,
      [roomId, userId],
    )
    return (result.rows[0] as ChatRoom) ?? null
  }

  async history(roomId: string): Promise<Message[]> {
    const result = await this.pool.query(
      `SELECT id, room_id, sender_id, body, created_at
       FROM messages WHERE room_id = $1
       ORDER BY created_at ASC`,
      [roomId],
    )
    return result.rows as Message[]
  }

  async create(roomId: string, senderId: string, body: string): Promise<Message> {
    const result = await this.pool.query(
      `INSERT INTO messages (room_id, sender_id, body)
       VALUES ($1, $2, $3)
       RETURNING id, room_id, sender_id, body, created_at`,
      [roomId, senderId, body],
    )
    return result.rows[0] as Message
  }
}
