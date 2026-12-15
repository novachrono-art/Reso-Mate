import { AppError, RuleViolationError } from '../domain/errors.js'
import type { Post } from '../domain/types.js'
import type { PostRepository, UserRepository } from '../repositories/interfaces.js'
import type { LocationFuzzer } from './locationFuzzer.js'
import { assertPostTransition } from '../domain/stateMachine.js'

export class PostService {
  constructor(
    private readonly posts: PostRepository,
    private readonly users: UserRepository,
    private readonly fuzzer: LocationFuzzer,
  ) {}

  async create(input: { giverId: string; title: string; description?: string }): Promise<Post> {
    const exact = await this.users.getExactCoordinates(input.giverId)
    if (!exact) throw new AppError(404, 'USER_NOT_FOUND', 'User location was not found.')
    const fuzzy = this.fuzzer.fuzz(exact.latitude, exact.longitude)
    return this.posts.create({
      giver_id: input.giverId,
      title: input.title,
      description: input.description,
      ...fuzzy,
    })
  }

  findById(id: string): Promise<Post | null> {
    return this.posts.findById(id)
  }

  feed(input: { latitude: number; longitude: number; limit: number; offset: number }): Promise<Post[]> {
    return this.posts.feed(input)
  }

  async complete(postId: string, ownerId: string): Promise<Post> {
    const post = await this.posts.findById(postId)
    if (!post || post.giver_id !== ownerId) {
      throw new AppError(404, 'POST_NOT_FOUND', 'Post not found.')
    }
    assertPostTransition(post.status, 'COMPLETED')
    return this.posts.complete(postId, ownerId)
  }
}
