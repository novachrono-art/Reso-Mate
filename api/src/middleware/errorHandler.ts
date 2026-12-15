import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../domain/errors.js'
import { ZodError } from 'zod'

export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction,
) {
  if (error instanceof ZodError) {
    response.status(400).json({
      code: 'INVALID_INPUT',
      error: error.issues[0]?.message ?? 'Please check the submitted fields.',
      fields: error.issues.map((issue) => issue.path.join('.')),
    })
    return
  }
  if (error instanceof AppError) {
    response.status(error.status).json({ code: error.code, error: error.message })
    return
  }
  console.error('Unexpected API error', error)
  response.status(500).json({ code: 'INTERNAL_ERROR', error: 'Something went wrong.' })
}
