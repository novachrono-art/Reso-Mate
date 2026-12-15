import { describe, expect, it } from 'vitest'
import type { ChatRoom, Message } from '../domain/types.js'
import type { MessageRepository } from '../repositories/interfaces.js'
import { ChatService, InMemoryChatBroadcaster } from './chatService.js'

const room: ChatRoom = {
  id: 'room-1',
  post_id: 'post-1',
  request_id: 'request-1',
  participant_one_id: 'giver-1',
  participant_two_id: 'requester-1',
  created_at: '2026-01-01',
}

const message: Message = {
  id: 'message-1',
  room_id: room.id,
  sender_id: room.participant_one_id,
  body: 'Pickup at 5pm',
  created_at: '2026-01-01',
}

const repository: MessageRepository = {
  findRoom: async () => room,
  history: async () => [message],
  create: async () => message,
}

describe('ChatService', () => {
  it('saves and broadcasts a participant message', async () => {
    const broadcaster = new InMemoryChatBroadcaster()
    const service = new ChatService(repository, broadcaster)
    await expect(service.createMessage(room.id, room.participant_one_id, message.body)).resolves.toEqual(message)
    expect(broadcaster.broadcasts).toEqual([{ roomId: room.id, message }])
  })

  it('hides chat from a non-participant', async () => {
    const service = new ChatService({
      ...repository,
      findRoom: async () => null,
    }, new InMemoryChatBroadcaster())
    await expect(service.history(room.id, 'outsider')).rejects.toMatchObject({
      status: 404,
      code: 'ROOM_NOT_FOUND',
    })
  })
})
