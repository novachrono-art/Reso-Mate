import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { AppError } from '../domain/errors.js'
import type { PublicUser } from '../domain/types.js'
import type { UserRepository } from '../repositories/interfaces.js'
import { env } from '../config/env.js'

const BCRYPT_ROUNDS = 12
export const DUMMY_HASH = bcrypt.hashSync(
  'resomate-dummy-password',
  BCRYPT_ROUNDS,
)

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: {
    email: string
    password: string
    display_name: string
    latitude: number
    longitude: number
  }): Promise<{ token: string; user: PublicUser }> {
    if (await this.users.findByEmail(input.email)) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account already exists for this email.')
    }
    const password_hash = await bcrypt.hash(input.password, BCRYPT_ROUNDS)
    const user = await this.users.create({ ...input, password_hash })
    return { token: this.sign(user.id), user }
  }

  async login(input: { email: string; password: string }): Promise<{ token: string; user: PublicUser }> {
    const user = await this.users.findByEmail(input.email)
    if (Buffer.byteLength(input.password, 'utf8') > 72) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect')
    }
    if (!user) {
      await bcrypt.compare(input.password, DUMMY_HASH)
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect')
    }
    if (!(await bcrypt.compare(input.password, user.password_hash))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect')
    }
    return { token: this.sign(user.id), user }
  }

  private sign(userId: string): string {
    return jwt.sign({ sub: userId }, env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    })
  }
}
