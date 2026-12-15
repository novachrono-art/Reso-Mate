import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'
import { Dialog } from '../../components/ui/Dialog'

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
  const [cancelId, setCancelId] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      apiClient.get<{ requests: ItemRequest[] }>('/requests/incoming'),
      apiClient.get<{ requests: ItemRequest[] }>('/requests/mine'),
    ]).then(([a, b]) => {
      setIncoming(a.requests)
      setMine(b.requests)
    }).catch((cause) => setError(cause instanceof Error ? cause.message : en.requests.unavailable))
  }, [])

  async function decide(requestId: string, action: 'ACCEPT' | 'DECLINE') {
    try {
      const result = await apiClient.patch<{ room?: { id: string } }>(`/requests/${requestId}`, { action })
      if (action === 'ACCEPT' && result.room) navigate(`/chat/${result.room.id}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : en.requests.updateFailed)
    }
  }

  async function cancelRequest() {
    if (!cancelId) return
    try {
      await apiClient.post(`/requests/${cancelId}/cancel`, {})
      setCancelId(null)
      setMine((current) => current.filter((item) => item.id !== cancelId))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : en.requests.updateFailed)
    }
  }

  return (
    <main id="main-content" className="page requests-page">
      <h1>{en.requests.title}</h1>
      {error && <p role="alert">{error}</p>}
      <div className="request-columns">
      <section className="soft-card request-section">
      <h2>{en.requests.incoming}</h2>
      {incoming.map((item) => (
        <div className="request-row" key={item.id}>
          <span className="status-pill">{item.status}</span>
          {item.status === 'PENDING' && <>
            <Button type="button" onClick={() => decide(item.id, 'ACCEPT')}>{en.posts.accept}</Button>
            <Button type="button" onClick={() => decide(item.id, 'DECLINE')}>{en.posts.decline}</Button>
          </>}
        </div>
      ))}
      {incoming.length === 0 && <p className="muted">{en.requests.unavailable}</p>}
      </section>
      <section className="soft-card request-section">
      <h2>{en.requests.mine}</h2>
      {mine.map((item) => (
        <div className="request-row" key={item.id}>
          <span className="status-pill">{item.status}</span>
          {item.status === 'ACCEPTED' && item.room_id &&
            <Button type="button" onClick={() => navigate(`/chat/${item.room_id}`)}>{en.requests.openChat}</Button>}
          {item.status === 'PENDING' &&
            <Button type="button" variant="secondary" onClick={() => setCancelId(item.id)}>
              {en.requests.cancel}
            </Button>}
        </div>
      ))}
      </section>
      </div>
      <Dialog
        open={cancelId !== null}
        title={en.requests.confirmCancel}
        onClose={() => setCancelId(null)}
      >
        <Button type="button" variant="secondary" onClick={() => setCancelId(null)}>
          {en.requests.cancelAction}
        </Button>
        <Button type="button" onClick={cancelRequest}>{en.requests.confirm}</Button>
      </Dialog>
    </main>
  )
}
