import { describe, expect, it, vi } from 'vitest'
import { PostService } from './postService.js'
import { RequestService } from './requestService.js'
import type { PostRepository, RequestRepository, UserRepository } from '../repositories/interfaces.js'

const post = {
  id: 'post-1',
  giver_id: 'giver-1',
  type: 'GIVE' as const,
  title: 'Desk',
  description: null,
  status: 'PENDING' as const,
  created_at: '2026-12-15',
}

describe('state transitions', () => {
  it('allows requester cancel on PENDING and rejects non-PENDING', async () => {
    const requests = {
      findById: vi.fn(async () => ({
        id: 'request-1',
        post_id: 'post-1',
        requester_id: 'requester-1',
        status: 'PENDING',
        created_at: '2026-12-15',
      })),
      cancel: vi.fn(async () => ({
        id: 'request-1',
        post_id: 'post-1',
        requester_id: 'requester-1',
        status: 'CANCELED',
        created_at: '2026-12-15',
      })),
    } as unknown as RequestRepository
    const service = new RequestService(requests, {} as PostRepository)
    await expect(service.cancel('request-1', 'requester-1')).resolves.toMatchObject({
      status: 'CANCELED',
    })

    vi.mocked(requests.findById).mockResolvedValueOnce({
      id: 'request-1',
      post_id: 'post-1',
      requester_id: 'requester-1',
      status: 'ACCEPTED',
      created_at: '2026-12-15',
    })
    await expect(service.cancel('request-1', 'requester-1')).rejects.toMatchObject({
      status: 422,
    })
  })

  it('returns 404 for a non-requester cancel', async () => {
    const requests = {
      findById: vi.fn(async () => ({
        id: 'request-1',
        post_id: 'post-1',
        requester_id: 'requester-1',
        status: 'PENDING',
        created_at: '2026-12-15',
      })),
    } as unknown as RequestRepository
    const service = new RequestService(requests, {} as PostRepository)
    await expect(service.cancel('request-1', 'other-user')).rejects.toMatchObject({
      status: 404,
    })
  })

  it('allows owner complete on PENDING and rejects AVAILABLE', async () => {
    const posts = {
      findById: vi.fn(async () => post),
      complete: vi.fn(async () => ({ ...post, status: 'COMPLETED' })),
    } as unknown as PostRepository
    const users = {} as UserRepository
    const service = new PostService(posts, users, {
      fuzz: (latitude, longitude) => ({ latitude, longitude }),
    })
    await expect(service.complete('post-1', 'giver-1')).resolves.toMatchObject({
      status: 'COMPLETED',
    })

    vi.mocked(posts.findById).mockResolvedValueOnce({ ...post, status: 'AVAILABLE' })
    await expect(service.complete('post-1', 'giver-1')).rejects.toMatchObject({
      status: 422,
    })
  })

  it('returns 404 for non-owner complete', async () => {
    const posts = {
      findById: vi.fn(async () => post),
      complete: vi.fn(),
    } as unknown as PostRepository
    const service = new PostService(posts, {} as UserRepository, {
      fuzz: (latitude, longitude) => ({ latitude, longitude }),
    })
    await expect(service.complete('post-1', 'other-user')).rejects.toMatchObject({
      status: 404,
    })
  })
})
