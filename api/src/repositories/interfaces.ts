import type { ChatRoom, ItemRequest, Loan, Message, Post, PublicUser } from '../domain/types.js'

export interface UserRepository {
  findByEmail(email: string): Promise<(PublicUser & { password_hash: string }) | null>
  findById(id: string): Promise<PublicUser | null>
  getExactCoordinates(id: string): Promise<{ latitude: number; longitude: number } | null>
  create(input: {
    email: string
    password_hash: string
    display_name: string
    latitude: number
    longitude: number
  }): Promise<PublicUser>
}

export interface PostRepository {
  create(input: { giver_id: string; title: string; description?: string; latitude: number; longitude: number }): Promise<Post>
  feed(input: { latitude: number; longitude: number; limit: number; offset: number }): Promise<Post[]>
  findById(id: string): Promise<Post | null>
  complete(postId: string, ownerId: string): Promise<Post>
}

export interface RequestRepository {
  create(postId: string, requesterId: string): Promise<ItemRequest>
  findById(id: string): Promise<ItemRequest | null>
  findIncoming(giverId: string): Promise<ItemRequest[]>
  findMine(requesterId: string): Promise<ItemRequest[]>
  accept(postId: string, requestId: string, giverId: string, requesterId: string): Promise<ChatRoom>
  decline(requestId: string, giverId: string): Promise<ItemRequest>
  cancel(requestId: string, requesterId: string): Promise<ItemRequest>
}

export interface MessageRepository {
  findRoom(roomId: string, userId: string): Promise<ChatRoom | null>
  history(roomId: string): Promise<Message[]>
  create(roomId: string, senderId: string, body: string): Promise<Message>
}

export interface LoanRepository {
  create(input: {
    postId: string
    requestId: string
    lenderId: string
    borrowerId: string
  }): Promise<Loan>
  findById(id: string): Promise<Loan | null>
  handover(id: string, lenderId: string, dueAt: Date): Promise<Loan>
  claim(id: string, lenderId: string, amountCents: number): Promise<Loan | 'ZERO_ROWS'>
  markCharged(id: string, chargeId: string): Promise<Loan>
  markFailed(id: string, failureCode: string): Promise<Loan>
  leaveCharging(id: string): Promise<void>
  waive(id: string, lenderId: string): Promise<Loan>
}
