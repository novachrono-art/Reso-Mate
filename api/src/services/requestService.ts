import { AppError, RuleViolationError } from '../domain/errors.js'
import type { ChatRoom, ItemRequest } from '../domain/types.js'
import type { PostRepository, RequestRepository } from '../repositories/interfaces.js'
import { assertRequestTransition } from '../domain/stateMachine.js'

export class RequestService {
  constructor(
    private readonly requests: RequestRepository,
    private readonly posts: PostRepository,
  ) {}

  async create(postId: string, requesterId: string): Promise<ItemRequest> {
    const post = await this.posts.findById(postId)
    if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Post not found.')
    if (post.giver_id === requesterId) throw new RuleViolationError('You cannot request your own post.')
    if (post.status !== 'AVAILABLE') throw new RuleViolationError('This post is not available.')
    return this.requests.create(postId, requesterId)
  }

  async accept(requestId: string, giverId: string): Promise<{ request: ItemRequest; room: ChatRoom }> {
    const request = await this.requests.findById(requestId)
    if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.')
    const post = await this.posts.findById(request.post_id)
    if (!post || post.giver_id !== giverId) throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.')
    if (request.status !== 'PENDING' || post.status !== 'AVAILABLE') {
      throw new RuleViolationError('This request cannot be accepted.')
    }
    assertRequestTransition(request.status, 'ACCEPTED')
    const room = await this.requests.accept(post.id, request.id, giverId, request.requester_id)
    return { request: { ...request, status: 'ACCEPTED' }, room }
  }

  async decline(requestId: string, giverId: string): Promise<ItemRequest> {
    const request = await this.requests.findById(requestId)
    if (!request) throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.')
    const post = await this.posts.findById(request.post_id)
    if (!post || post.giver_id !== giverId) {
      throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.')
    }
    assertRequestTransition(request.status, 'DECLINED')
    return this.requests.decline(requestId, giverId)
  }

  async cancel(requestId: string, requesterId: string): Promise<ItemRequest> {
    const request = await this.requests.findById(requestId)
    if (!request || request.requester_id !== requesterId) {
      throw new AppError(404, 'REQUEST_NOT_FOUND', 'Request not found.')
    }
    assertRequestTransition(request.status, 'CANCELED')
    return this.requests.cancel(requestId, requesterId)
  }

  incoming(giverId: string): Promise<ItemRequest[]> {
    return this.requests.findIncoming(giverId)
  }

  mine(requesterId: string): Promise<ItemRequest[]> {
    return this.requests.findMine(requesterId)
  }
}
