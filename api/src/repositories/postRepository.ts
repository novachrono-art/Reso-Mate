import type { Pool } from 'pg'
import type { Post } from '../domain/types.js'
import { RuleViolationError } from '../domain/errors.js'
import type { PostRepository } from './interfaces.js'

export class PostgresPostRepository implements PostRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: {
    giver_id: string
    title: string
    description?: string
    latitude: number
    longitude: number
  }): Promise<Post> {
    const result = await this.pool.query(
      `INSERT INTO posts (giver_id, type, title, description, fuzzy_location)
       VALUES ($1, 'GIVE', $2, $3,
       ST_SetSRID(ST_MakePoint($5, $4), 4326)::geography)
       RETURNING id, giver_id, type, title, description, status, created_at`,
      [input.giver_id, input.title, input.description ?? null, input.latitude, input.longitude],
    )
    return result.rows[0] as Post
  }

  async feed(input: {
    latitude: number
    longitude: number
    limit: number
    offset: number
  }): Promise<Post[]> {
    const result = await this.pool.query(
      `SELECT id, giver_id, type, title, description, status, created_at,
              ROUND(ST_Distance(fuzzy_location,
                ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography))::integer AS distance_m
       FROM posts
       WHERE status = 'AVAILABLE'
         AND ST_DWithin(fuzzy_location,
           ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography, 5000)
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [input.latitude, input.longitude, input.limit, input.offset],
    )
    return result.rows as Post[]
  }

  async findById(id: string): Promise<Post | null> {
    const result = await this.pool.query(
      `SELECT id, giver_id, type, title, description, status, created_at
       FROM posts WHERE id = $1`,
      [id],
    )
    return (result.rows[0] as Post) ?? null
  }

  async complete(postId: string, ownerId: string): Promise<Post> {
    const result = await this.pool.query(
      `UPDATE posts SET status = 'COMPLETED'
       WHERE id = $1 AND giver_id = $2 AND status = 'PENDING'
       RETURNING id, giver_id, type, title, description, status, created_at`,
      [postId, ownerId],
    )
    if (!result.rows[0]) {
      throw new RuleViolationError('This post cannot be completed.')
    }
    return result.rows[0] as Post
  }
}
