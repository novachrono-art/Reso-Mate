import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import en from '../../i18n/en.json'
import { apiClient, currentUserId } from '../../services/apiClient'
import type { Post } from './PostTypes'
import { Dialog } from '../../components/ui/Dialog'

export function PostDetailPage() {
  const { postId } = useParams()
  const [post, setPost] = useState<Post | null>(null)
  const [error, setError] = useState('')
  const [confirmComplete, setConfirmComplete] = useState(false)

  useEffect(() => {
    if (postId) void apiClient.get<Post>(`/posts/${postId}`).then(setPost).catch((cause) => setError(String(cause)))
  }, [postId])

  async function requestPost() {
    if (!postId) return
    try {
      await apiClient.post(`/posts/${postId}/requests`, {})
      setError('')
      setPost((current) => current ? { ...current, status: 'PENDING' } : current)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : en.posts.failed)
    }
  }

  async function completePost() {
    if (!postId) return
    try {
      await apiClient.post<Post>(`/posts/${postId}/complete`, {})
      setPost((current) => current ? { ...current, status: 'COMPLETED' } : current)
      setConfirmComplete(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : en.posts.completeFailed)
    }
  }

  if (!post && !error) return <main id="main-content"><p role="status">{en.posts.loading}</p></main>
  if (error) return <main id="main-content"><p role="alert">{error}</p></main>
  if (!post) return null

  return (
    <main id="main-content" style={{ maxWidth: '32rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{post.title}</h1>
      {post.description && <p>{post.description}</p>}
      <p>{en.posts.status}: {post.status}</p>
      {post.status === 'AVAILABLE' && <Button type="button" onClick={requestPost}>{en.posts.request}</Button>}
      {post.status === 'PENDING' && post.giver_id === currentUserId() &&
        <Button type="button" onClick={() => setConfirmComplete(true)}>{en.posts.complete}</Button>}
      <Dialog
        open={confirmComplete}
        title={en.posts.confirmComplete}
        onClose={() => setConfirmComplete(false)}
      >
        <Button type="button" variant="secondary" onClick={() => setConfirmComplete(false)}>
          {en.posts.cancelAction}
        </Button>
        <Button type="button" onClick={completePost}>{en.posts.confirm}</Button>
      </Dialog>
    </main>
  )
}
