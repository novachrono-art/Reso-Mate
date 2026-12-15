import { describe, expect, it, vi } from 'vitest'
import bcrypt from 'bcrypt'
import type { UserRepository } from '../repositories/interfaces.js'

describe('AuthService timing protection', () => {
  it('runs bcrypt.compare for an unknown email and returns the generic error', async () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@127.0.0.1:5432/postgres')
    vi.stubEnv('JWT_SECRET', 'test-secret-that-is-at-least-32-characters')
    vi.stubEnv('CORS_ORIGIN', 'http://localhost:5173')
    vi.stubEnv('JWT_EXPIRES_IN', '1h')
    const users: UserRepository = {
      findByEmail: vi.fn(async () => null),
      findById: vi.fn(async () => null),
      getExactCoordinates: vi.fn(async () => null),
      create: vi.fn(),
    }
    const compare = vi.spyOn(bcrypt, 'compare')
    const { AuthService } = await import('./authService.js')
    const service = new AuthService(users)

    await expect(service.login({
      email: 'unknown@example.com',
      password: 'password123',
    })).rejects.toMatchObject({
      status: 401,
      message: 'Email or password is incorrect',
    })
    expect(compare).toHaveBeenCalled()
    compare.mockRestore()
  })
})
