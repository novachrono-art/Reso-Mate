import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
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
    <main id="main-content" className="page feed-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">{en.common.welcomeBack}</span>
          <h1>{en.posts.feed}</h1>
        </div>
        <Link className="soft-button soft-button-primary" to="/posts/create">{en.posts.create}</Link>
      </div>
      {!coordinates && (
        <div className="soft-card location-card">
          <LocationPrompt onCoordinates={setCoordinates} />
        </div>
      )}
      {query.isLoading && <p role="status">{en.health.loading}</p>}
      {query.isError && <p role="alert">{en.posts.feedError}</p>}
      {query.data?.posts.length === 0 && <div className="empty-state soft-card"><strong>{en.posts.empty}</strong></div>}
      <div className="post-grid">
        {query.data?.posts.map((post) => (
          <Card key={post.id} className="post-card">
            <div className="post-card-top">
              <span className="post-badge">{en.posts.give}</span>
              {post.distance_m !== undefined && (
                <span className="distance">
                  {Math.max(1, Math.round(post.distance_m / 1000))} km
                </span>
              )}
            </div>
            <h2>{post.title}</h2>
            {post.description && <p className="post-description">{post.description}</p>}
            <Link className="card-link" to={`/posts/${post.id}`}>{en.posts.view} <span aria-hidden="true">→</span></Link>
          </Card>
        ))}
      </div>
    </main>
  )
}
