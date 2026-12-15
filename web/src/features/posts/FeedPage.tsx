import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'
import type { Post } from './PostTypes'
import { LocationPrompt, type Coordinates } from '../../components/LocationPrompt'

export function FeedPage() {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null)
  const query = useQuery({
    queryKey: ['feed', coordinates],
    enabled: coordinates !== null,
    queryFn: async () => {
      if (!coordinates) return { posts: [] as Post[] }
      return apiClient.get<{ posts: Post[] }>(
        `/posts/feed?lat=${coordinates.latitude}&lon=${coordinates.longitude}&limit=20&offset=0`,
      )
    },
  })

  return (
    <main id="main-content" style={{ maxWidth: '42rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{en.posts.feed}</h1>
      {!coordinates && <LocationPrompt onCoordinates={setCoordinates} />}
      <Link to="/requests">{en.requests.title}</Link>
      <Link to="/posts/create"><Button type="button">{en.posts.create}</Button></Link>
      {query.isLoading && <p role="status">{en.health.loading}</p>}
      {query.isError && <p role="alert">{en.posts.feedError}</p>}
      {query.data?.posts.length === 0 && <p>{en.posts.empty}</p>}
      <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
        {query.data?.posts.map((post) => (
          <Card key={post.id}>
            <h2>{post.title}</h2>
            {post.distance_m !== undefined && <p>About {Math.max(1, Math.round(post.distance_m / 1000))} km away</p>}
            <Link to={`/posts/${post.id}`}>{en.posts.view}</Link>
          </Card>
        ))}
      </div>
    </main>
  )
}
