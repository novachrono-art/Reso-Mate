import { useEffect, useState, type FormEvent } from 'react'
import { createClient } from '@supabase/supabase-js'
import { useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'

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
    void apiClient.get<{ messages: Message[] }>(`/rooms/${roomId}/messages`)
      .then((result) => setMessages(result.messages))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Chat unavailable.'))

    const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
    if (!url || !anonKey) return

    const supabase = createClient(url, anonKey)
    const channel = supabase.channel(`room:${roomId}`).on('broadcast', { event: 'message' }, ({ payload }) => {
      const message = payload as Message
      setMessages((current) => current.some((item) => item.id === message.id)
        ? current
        : [...current, message])
    }).subscribe()

    return () => { void supabase.removeChannel(channel) }
  }, [roomId])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      const message = await apiClient.post<Message>(`/rooms/${roomId}/messages`, {
        body: String(form.get('body')),
      })
      setMessages((current) => current.some((item) => item.id === message.id)
        ? current
        : [...current, message])
      event.currentTarget.reset()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Message not sent.')
    }
  }

  return (
    <main id="main-content" style={{ maxWidth: '42rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>Chat</h1>
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite" aria-relevant="additions" style={{ display: 'grid', gap: '0.75rem' }}>
        {messages.map((message) => <p key={message.id}>{message.body}</p>)}
      </div>
      <form onSubmit={send} style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
        <Input name="body" label={en.chat.message} maxLength={2000} required />
        <Button type="submit">{en.chat.send}</Button>
      </form>
    </main>
  )
}
