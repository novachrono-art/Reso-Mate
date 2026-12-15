import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'

interface ItemRequest {
  id: string
  post_id: string
  requester_id: string
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELED'
  room_id?: string
}

export function RequestsPage() {
  const navigate = useNavigate()
  const [incoming, setIncoming] = useState<ItemRequest[]>([])
  const [mine, setMine] = useState<ItemRequest[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      apiClient.get<{ requests: ItemRequest[] }>('/requests/incoming'),
      apiClient.get<{ requests: ItemRequest[] }>('/requests/mine'),
    ]).then(([a, b]) => {
      setIncoming(a.requests)
      setMine(b.requests)
    }).catch((cause) => setError(cause instanceof Error ? cause.message : 'Requests unavailable.'))
  }, [])

  async function decide(requestId: string, action: 'ACCEPT' | 'DECLINE') {
    try {
      const result = await apiClient.patch<{ room?: { id: string } }>(`/requests/${requestId}`, { action })
      if (action === 'ACCEPT' && result.room) navigate(`/chat/${result.room.id}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Request update failed.')
    }
  }

  return (
    <main id="main-content" style={{ maxWidth: '42rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>Requests</h1>
      {error && <p role="alert">{error}</p>}
      <h2>Incoming</h2>
      {incoming.map((item) => (
        <div key={item.id} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
          <span>{item.status}</span>
          {item.status === 'PENDING' && <>
            <Button type="button" onClick={() => decide(item.id, 'ACCEPT')}>{en.posts.accept}</Button>
            <Button type="button" onClick={() => decide(item.id, 'DECLINE')}>{en.posts.decline}</Button>
          </>}
        </div>
      ))}
      <h2>My requests</h2>
      {mine.map((item) => (
        <div key={item.id} style={{ marginBottom: '1rem' }}>
          <span>{item.status}</span>
          {item.status === 'ACCEPTED' && item.room_id &&
            <Button type="button" onClick={() => navigate(`/chat/${item.room_id}`)}>Open chat</Button>}
        </div>
      ))}
    </main>
  )
}
