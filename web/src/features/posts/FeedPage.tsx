import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'
import type { Post } from './PostTypes'

export function FeedPage() {
  const query = useQuery({
    queryKey: ['feed'],
    queryFn: async () => {
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject),
      )
      return apiClient.get<{ posts: Post[] }>(
        `/posts/feed?lat=${position.coords.latitude}&lon=${position.coords.longitude}&limit=20&offset=0`,
      )
    },
  })

  return (
    <main id="main-content" style={{ maxWidth: '42rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{en.posts.feed}</h1>
      <Link to="/posts/create"><Button type="button">{en.posts.create}</Button></Link>
      {query.isLoading && <p role="status">{en.health.loading}</p>}
      {query.isError && <p role="alert">Location or server access failed. Allow location and try again.</p>}
      {query.data?.posts.length === 0 && <p>{en.posts.empty}</p>}
      <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
        {query.data?.posts.map((post) => (
          <Card key={post.id}>
            <h2>{post.title}</h2>
            {post.distance_m !== undefined && <p>About {Math.max(1, Math.round(post.distance_m / 1000))} km away</p>}
            <Link to={`/posts/${post.id}`}>View post</Link>
          </Card>
        ))}
      </div>
    </main>
  )
}
