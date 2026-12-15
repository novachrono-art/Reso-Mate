import { beforeAll, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import type { Express } from 'express'
import jwt from 'jsonwebtoken'

let app: Express

beforeAll(async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@127.0.0.1:5432/postgres')
  vi.stubEnv('JWT_SECRET', 'test-secret-that-is-at-least-32-characters')
  vi.stubEnv('CORS_ORIGIN', 'http://localhost:5173')
  vi.stubEnv('PORT', '4000')
  const module = await import('./app.js')
  app = module.createApp()
})

describe('API skeleton', () => {
  it('returns 400 for invalid registration input', async () => {
    const response = await request(app).post('/auth/register').send({
      email: 'not-an-email',
      password: 'short',
    })
    expect(response.status).toBe(400)
    expect(response.body.code).toBe('INVALID_INPUT')
  })

  it('restricts CORS to the configured origin', async () => {
    const response = await request(app).get('/health')
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173')
  })

  it('returns 401 for a protected route without a bearer token', async () => {
    const response = await request(app).get('/posts/feed?lat=12&lon=77')
    expect(response.status).toBe(401)
  })

  it('returns 503 and keeps the app process alive when the DB is unavailable', async () => {
    const response = await request(app).get('/health')
    expect(response.status).toBe(503)
    expect(response.body).not.toHaveProperty('stack')
  })

  it('returns 400 for invalid feed coordinates', async () => {
    const token = jwt.sign({ sub: '11111111-1111-4111-8111-111111111111' }, 'test-secret-that-is-at-least-32-characters')
    const response = await request(app)
      .get('/posts/feed?lat=91&lon=77')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(400)
  })
})
