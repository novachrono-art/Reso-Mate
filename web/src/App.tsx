import { Navigate, Route, Routes } from 'react-router-dom'
import en from './i18n/en.json'
import { AuthPage } from './features/auth/AuthPage'
import { FeedPage } from './features/posts/FeedPage'
import { CreatePostPage } from './features/posts/CreatePostPage'
import { PostDetailPage } from './features/posts/PostDetailPage'
import { ChatPage } from './features/chat/ChatPage'
import { RequestsPage } from './features/requests/RequestsPage'

function Landing() {
  return (
    <main id="main-content" style={{ maxWidth: '42rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{en.appName}</h1>
      <p>{en.tagline}</p>
      <a href="/auth/register">{en.common.createAccount}</a>
      <a href="/auth/login" style={{ marginLeft: '1rem' }}>{en.common.logIn}</a>
    </main>
  )
}

function App() {
  return (
    <>
      <a className="skip-link" href="#main-content">{en.accessibility.skipToContent}</a>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth/:mode" element={<AuthPage />} />
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/posts/create" element={<CreatePostPage />} />
        <Route path="/posts/:postId" element={<PostDetailPage />} />
        <Route path="/chat/:roomId" element={<ChatPage />} />
        <Route path="/requests" element={<RequestsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
