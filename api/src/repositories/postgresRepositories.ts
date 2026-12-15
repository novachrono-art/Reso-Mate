import type { Pool, PoolClient } from 'pg'
import { AppError, RuleViolationError } from '../domain/errors.js'
import type { ChatRoom, ItemRequest, Message, Post, PublicUser } from '../domain/types.js'
import type { MessageRepository, PostRepository, RequestRepository, UserRepository } from './interfaces.js'

function publicUser(row: Record<string, unknown>): PublicUser {
  return {
    id: String(row.id),
    email: String(row.email),
    display_name: String(row.display_name),
    created_at: String(row.created_at),
  }
}

export class PostgresUserRepository implements UserRepository {
  constructor(private readonly pool: Pool) {}

  async findByEmail(email: string): Promise<(PublicUser & { password_hash: string }) | null> {
    const result = await this.pool.query(
      'SELECT id, email, password_hash, display_name, created_at FROM users WHERE email = $1',
      [email.toLowerCase()],
    )
    if (!result.rows[0]) return null
    return { ...publicUser(result.rows[0]), password_hash: String(result.rows[0].password_hash) }
  }

  async findById(id: string): Promise<PublicUser | null> {
    const result = await this.pool.query(
      'SELECT id, email, display_name, created_at FROM users WHERE id = $1',
      [id],
    )
    return result.rows[0] ? publicUser(result.rows[0]) : null
  }

  async getExactCoordinates(id: string): Promise<{ latitude: number; longitude: number } | null> {
    const result = await this.pool.query(
      'SELECT ST_Y(exact_location::geometry) AS latitude, ST_X(exact_location::geometry) AS longitude FROM users WHERE id = $1',
      [id],
    )
    if (!result.rows[0]) return null
    return { latitude: Number(result.rows[0].latitude), longitude: Number(result.rows[0].longitude) }
  }

  async create(input: {
    email: string
    password_hash: string
    display_name: string
    latitude: number
    longitude: number
  }): Promise<PublicUser> {
    const result = await this.pool.query(
      `INSERT INTO users (email, password_hash, display_name, exact_location)
       VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint($5, $4), 4326)::geography)
       RETURNING id, email, display_name, created_at`,
      [input.email.toLowerCase(), input.password_hash, input.display_name, input.latitude, input.longitude],
    )
    return publicUser(result.rows[0])
  }
}
