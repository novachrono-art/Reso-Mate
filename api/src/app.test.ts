import { beforeAll, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import type { Express } from 'express'
import jwt from 'jsonwebtoken'

let app: Express
let registerSchema: typeof import('./app.js').registerSchema

beforeAll(async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@127.0.0.1:5432/postgres')
  vi.stubEnv('JWT_SECRET', 'test-secret-that-is-at-least-32-characters')
  vi.stubEnv('CORS_ORIGIN', 'http://localhost:5173')
  vi.stubEnv('PORT', '4000')
  const module = await import('./app.js')
  app = module.createApp()
  registerSchema = module.registerSchema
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

  it('rejects a 73-byte password and accepts a 72-byte password', () => {
    const base = {
      email: 'member@example.com',
      display_name: 'Member',
      latitude: 12,
      longitude: 77,
    }
    expect(registerSchema.safeParse({
      ...base,
      password: 'a'.repeat(73),
    }).success).toBe(false)
    expect(registerSchema.safeParse({
      ...base,
      password: 'a'.repeat(72),
    }).success).toBe(true)
  })

  it('returns 400 for a 73-byte password on registration', async () => {
    const response = await request(app).post('/auth/register').send({
      email: 'member@example.com',
      password: 'a'.repeat(73),
      display_name: 'Member',
      latitude: 12,
      longitude: 77,
    })
    expect(response.status).toBe(400)
    expect(response.body.error).toBe('Password must be 72 bytes or fewer.')
  })

  it('does not rate-limit 11 requests using different forwarded IPs', async () => {
    for (let index = 0; index < 11; index += 1) {
      const response = await request(app)
        .post('/auth/login')
        .set('X-Forwarded-For', `10.0.0.${index + 1}`)
        .send({ email: 'nobody@example.com', password: 'password123' })
      expect(response.status).not.toBe(429)
    }
  })

  it('returns the generic 401 for a login password over 72 bytes', async () => {
    const response = await request(app).post('/auth/login').send({
      email: 'member@example.com',
      password: 'a'.repeat(73),
    })
    expect(response.status).toBe(401)
    expect(response.body.error).toBe('Email or password is incorrect')
  })

  it('validates loan route UUID parameters', async () => {
    const token = jwt.sign({ sub: '11111111-1111-4111-8111-111111111111' }, 'test-secret-that-is-at-least-32-characters')
    const response = await request(app)
      .post('/loans/not-a-uuid/late-fee/charge')
      .set('Authorization', `Bearer ${token}`)
    expect(response.status).toBe(400)
  })
})
