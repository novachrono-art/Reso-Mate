import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from '../domain/errors.js'

export function authMiddleware(
  request: Request & { userId?: string },
  _response: Response,
  next: NextFunction,
) {
  const match = /^Bearer ([^\s]+)$/.exec(request.headers.authorization ?? '')
  if (!match) return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'))

  try {
    const payload = jwt.verify(match[1], env.JWT_SECRET) as { sub?: string }
    if (!payload.sub) throw new Error('Missing subject')
    request.userId = payload.sub
    next()
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'))
  }
}
