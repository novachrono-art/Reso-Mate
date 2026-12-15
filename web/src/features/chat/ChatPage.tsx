import { useEffect, useState, type FormEvent } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'
import { mergeMessages } from './mergeMessages'

interface Message {
  id: string
  room_id: string
  sender_id: string
  body: string
  created_at: string
}

export function ChatPage() {
  const { roomId = '' } = useParams()
  const [messages, setMessages] = useState<Message[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
    let supabase: ReturnType<typeof createClient> | null = null
    let channel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null
    let historyLoaded = false
    let buffered: Message[] = []

    if (url && anonKey) {
      supabase = createClient(url, anonKey)
      channel = supabase.channel(`room:${roomId}`).on('broadcast', { event: 'message' }, ({ payload }) => {
        const message = payload as Message
        if (!historyLoaded) {
          buffered = mergeMessages(buffered, [message]) as Message[]
        } else {
          setMessages((current) => mergeMessages(current, [message]) as Message[])
        }
      }).subscribe()
    }

    void apiClient.get<{ messages: Message[] }>(`/rooms/${roomId}/messages`)
      .then((result) => {
        setMessages(mergeMessages(result.messages, buffered) as Message[])
        historyLoaded = true
      })
      .catch((cause) => {
        setError(cause instanceof Error ? cause.message : en.chat.unavailable)
        historyLoaded = true
      })

    return () => {
      if (supabase && channel) void supabase.removeChannel(channel)
    }
  }, [roomId])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      const message = await apiClient.post<Message>(`/rooms/${roomId}/messages`, {
        body: String(form.get('body')),
      })
      setMessages((current) => mergeMessages(current, [message]) as Message[])
      event.currentTarget.reset()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : en.chat.sendFailed)
    }
  }

  return (
    <main id="main-content" className="page chat-page">
      <section className="chat-shell soft-card">
      <header className="chat-header">
        <div>
          <span className="eyebrow">{en.chat.eyebrow}</span>
          <h1>{en.chat.title}</h1>
        </div>
        <span className="live-dot"><span aria-hidden="true"></span> {en.chat.live}</span>
      </header>
      {error && <p role="alert">{error}</p>}
      <div className="message-list" aria-live="polite" aria-relevant="additions">
        {messages.map((message) => <div className="message-bubble" key={message.id}>{message.body}</div>)}
      </div>
      <form className="chat-form" onSubmit={send}>
        <Input name="body" label={en.chat.message} maxLength={2000} required />
        <Button type="submit">{en.chat.send}</Button>
      </form>
      </section>
    </main>
  )
}
