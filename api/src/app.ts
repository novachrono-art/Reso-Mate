import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { env } from './config/env.js'
import { container } from './container.js'
import { z } from 'zod'
import type { NextFunction, Request, Response } from 'express'
import { authMiddleware } from './middleware/auth.js'
import { errorHandler } from './middleware/errorHandler.js'
import { AppError } from './domain/errors.js'

type AuthedRequest = Request & { userId?: string }

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).refine(
    (value) => Buffer.byteLength(value, 'utf8') <= 72,
    'Password must be 72 bytes or fewer.',
  ),
  display_name: z.string().min(1).max(100),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

function param(request: AuthedRequest, name: string): string {
  const value = request.params[name]
  return Array.isArray(value) ? value[0] : value
}

function publicLoan(loan: Record<string, unknown>) {
  const result = { ...loan }
  delete result.borrower_billing_customer_token
  delete result.borrower_payment_method_id
  return result
}

function asyncRoute(handler: (request: AuthedRequest, response: Response) => Promise<unknown>) {
  return (request: AuthedRequest, response: Response, next: NextFunction) => {
    Promise.resolve(handler(request, response)).catch(next)
  }
}

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  // Render terminates TLS and proxies requests, so trust one proxy for the real client IP.
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({ origin: env.CORS_ORIGIN }))
  app.use(express.json())
  app.use('/auth', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
  }))

  app.get('/health', async (_request, response) => {
    try {
      await container.pool.query('SELECT 1')
      response.status(200).json({ status: 'ok' })
    } catch (error) {
      console.error('Database health check failed', error)
      response.status(503).json({ error: 'Service unavailable' })
    }
  })

  app.post('/auth/register', asyncRoute(async (request, response) => {
    const input = registerSchema.parse(request.body)
    response.status(201).json(await container.auth.register(input))
  }))

  app.post('/auth/login', asyncRoute(async (request, response) => {
    const input = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    }).parse(request.body)
    if (Buffer.byteLength(input.password, 'utf8') > 72) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect')
    }
    response.status(200).json(await container.auth.login(input))
  }))

  app.post('/posts', authMiddleware, asyncRoute(async (request, response) => {
    const input = z.object({
      title: z.string().trim().min(3).max(150),
      description: z.string().max(2000).optional(),
    }).parse(request.body)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    response.status(201).json(await container.posts.create({
      giverId: request.userId,
      ...input,
    }))
  }))

  app.get('/posts/feed', authMiddleware, asyncRoute(async (request, response) => {
    const input = z.object({
      lat: z.coerce.number().min(-90).max(90),
      lon: z.coerce.number().min(-180).max(180),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      offset: z.coerce.number().int().min(0).default(0),
    }).parse(request.query)
    response.status(200).json({
      posts: await container.posts.feed({
        latitude: input.lat,
        longitude: input.lon,
        limit: input.limit,
        offset: input.offset,
      }),
      limit: input.limit,
      offset: input.offset,
    })
  }))

  app.get('/posts/:postId', authMiddleware, asyncRoute(async (request, response) => {
    const post = await container.posts.findById(param(request, 'postId'))
    if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Post not found.')
    response.status(200).json(post)
  }))

  app.post('/posts/:postId/requests', authMiddleware, asyncRoute(async (request, response) => {
    z.object({}).passthrough().optional().parse(request.body)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    const itemRequest = await container.requests.create(param(request, 'postId'), request.userId)
    response.status(201).json(itemRequest)
  }))

  app.patch('/requests/:requestId', authMiddleware, asyncRoute(async (request, response) => {
    const params = z.object({ requestId: z.string().uuid() }).parse(request.params)
    const input = z.object({ action: z.enum(['ACCEPT', 'DECLINE']) }).parse(request.body)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    if (input.action === 'ACCEPT') {
      response.status(200).json(await container.requests.accept(params.requestId, request.userId))
      return
    }
    response.status(200).json(await container.requests.decline(params.requestId, request.userId))
  }))

  app.post('/requests/:id/cancel', authMiddleware, asyncRoute(async (request, response) => {
    const params = z.object({ id: z.string().uuid() }).parse(request.params)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    response.status(200).json(await container.requests.cancel(params.id, request.userId))
  }))

  app.post('/posts/:id/complete', authMiddleware, asyncRoute(async (request, response) => {
    const params = z.object({ id: z.string().uuid() }).parse(request.params)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    response.status(200).json(await container.posts.complete(params.id, request.userId))
  }))

  app.post('/loans/:id/handover', authMiddleware, asyncRoute(async (request, response) => {
    const params = z.object({ id: z.string().uuid() }).parse(request.params)
    const input = z.object({ loanPeriodDays: z.number().int().min(1).max(7).default(3) })
      .parse(request.body)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    const loan = await container.lateFees.handover(
      params.id,
      request.userId,
      input.loanPeriodDays,
    )
    response.status(200).json(publicLoan(loan as unknown as Record<string, unknown>))
  }))

  app.post('/loans/:id/late-fee/charge', authMiddleware, asyncRoute(async (request, response) => {
    const params = z.object({ id: z.string().uuid() }).parse(request.params)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    response.status(200).json(await container.lateFees.charge(params.id, request.userId))
  }))

  app.post('/loans/:id/late-fee/waive', authMiddleware, asyncRoute(async (request, response) => {
    const params = z.object({ id: z.string().uuid() }).parse(request.params)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    const loan = await container.lateFees.waive(params.id, request.userId)
    response.status(200).json(publicLoan(loan as unknown as Record<string, unknown>))
  }))

  app.get('/requests/incoming', authMiddleware, asyncRoute(async (request, response) => {
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    response.status(200).json({
      requests: await container.requests.incoming(request.userId),
    })
  }))

  app.get('/requests/mine', authMiddleware, asyncRoute(async (request, response) => {
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    response.status(200).json({
      requests: await container.requests.mine(request.userId),
    })
  }))

  app.get('/rooms/:roomId/messages', authMiddleware, asyncRoute(async (request, response) => {
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    response.status(200).json({
      messages: await container.chat.history(param(request, 'roomId'), request.userId),
    })
  }))

  app.post('/rooms/:roomId/messages', authMiddleware, asyncRoute(async (request, response) => {
    const input = z.object({ body: z.string().trim().min(1).max(2000) }).parse(request.body)
    if (!request.userId) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required')
    const message = await container.chat.createMessage(param(request, 'roomId'), request.userId, input.body)
    response.status(201).json(message)
  }))

  app.use(errorHandler)

  return app
}
