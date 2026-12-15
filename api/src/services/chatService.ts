import { AppError } from '../domain/errors.js'
import type { ChatRoom, Message } from '../domain/types.js'
import type { MessageRepository } from '../repositories/interfaces.js'

export interface ChatBroadcaster {
  broadcast(roomId: string, message: Message): Promise<void>
}

export class SupabaseChatBroadcaster implements ChatBroadcaster {
  constructor(private readonly broadcastMessage: (roomId: string, message: Message) => Promise<void>) {}

  broadcast(roomId: string, message: Message): Promise<void> {
    return this.broadcastMessage(roomId, message)
  }
}

export class InMemoryChatBroadcaster implements ChatBroadcaster {
  readonly broadcasts: Array<{ roomId: string; message: Message }> = []
  async broadcast(roomId: string, message: Message) {
    this.broadcasts.push({ roomId, message })
  }
}

export class ChatService {
  constructor(
    private readonly messages: MessageRepository,
    private readonly broadcaster: ChatBroadcaster,
  ) {}

  async history(roomId: string, userId: string): Promise<Message[]> {
    const room = await this.messages.findRoom(roomId, userId)
    if (!room) throw new AppError(404, 'ROOM_NOT_FOUND', 'Chat room not found.')
    return this.messages.history(roomId)
  }

  async createMessage(roomId: string, userId: string, body: string): Promise<Message> {
    const room = await this.messages.findRoom(roomId, userId)
    if (!room) throw new AppError(404, 'ROOM_NOT_FOUND', 'Chat room not found.')
    const message = await this.messages.create(roomId, userId, body)
    try {
      await this.broadcaster.broadcast(roomId, message)
    } catch (error) {
      console.error('Realtime broadcast failed', error)
    }
    return message
  }
}
