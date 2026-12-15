import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'
import type { Post } from './PostTypes'

export function PostDetailPage() {
  const { postId } = useParams()
  const [post, setPost] = useState<Post | null>(null)
  const [error, setError] = useState('')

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
      setError(cause instanceof Error ? cause.message : 'Request failed.')
    }
  }

  if (!post && !error) return <main id="main-content"><p role="status">{en.health.loading}</p></main>
  if (error) return <main id="main-content"><p role="alert">{error}</p></main>
  if (!post) return null

  return (
    <main id="main-content" style={{ maxWidth: '32rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{post.title}</h1>
      {post.description && <p>{post.description}</p>}
      <p>Status: {post.status}</p>
      {post.status === 'AVAILABLE' && <Button type="button" onClick={requestPost}>{en.posts.request}</Button>}
    </main>
  )
}
