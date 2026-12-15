import { createClient } from '@supabase/supabase-js'
import { env } from './config/env.js'
import { pool } from './db/pool.js'
import { PostgresUserRepository } from './repositories/postgresRepositories.js'
import { PostgresPostRepository } from './repositories/postRepository.js'
import { PostgresRequestRepository } from './repositories/requestRepository.js'
import { PostgresMessageRepository } from './repositories/messageRepository.js'
import { AuthService } from './services/authService.js'
import { RandomLocationFuzzer } from './services/locationFuzzer.js'
import { PostService } from './services/postService.js'
import { RequestService } from './services/requestService.js'
import { ChatService, InMemoryChatBroadcaster, SupabaseChatBroadcaster } from './services/chatService.js'
import type { ChatBroadcaster } from './services/chatService.js'
import { PostgresLoanRepository } from './repositories/loanRepository.js'
import { LateFeeService } from './services/lateFeeService.js'
import { InMemoryPaymentGateway } from './services/adapters/InMemoryPaymentGateway.js'

const users = new PostgresUserRepository(pool)
const posts = new PostgresPostRepository(pool)
const requests = new PostgresRequestRepository(pool)
const messages = new PostgresMessageRepository(pool)
const loans = new PostgresLoanRepository(pool)
const payments = new InMemoryPaymentGateway()

let broadcaster: ChatBroadcaster = new InMemoryChatBroadcaster()
if (env.SUPABASE_URL && env.SUPABASE_ANON_KEY) {
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY)
  broadcaster = new SupabaseChatBroadcaster(async (roomId, message) => {
    const channel = supabase.channel(`room:${roomId}`)
    await new Promise<void>((resolve, reject) => {
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') resolve()
        if (status === 'CHANNEL_ERROR') reject(new Error('Realtime channel error'))
        if (status === 'TIMED_OUT') reject(new Error('Realtime channel timed out'))
      })
    })
    await channel.send({ type: 'broadcast', event: 'message', payload: message })
    await supabase.removeChannel(channel)
  })
}

export const container = {
  pool,
  auth: new AuthService(users),
  posts: new PostService(posts, users, new RandomLocationFuzzer()),
  requests: new RequestService(requests, posts),
  chat: new ChatService(messages, broadcaster),
  lateFees: new LateFeeService(loans, payments),
}
