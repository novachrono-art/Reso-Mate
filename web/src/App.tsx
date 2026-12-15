import { Navigate, Route, Routes } from 'react-router-dom'
import en from './i18n/en.json'
import { AuthPage } from './features/auth/AuthPage'
import { FeedPage } from './features/posts/FeedPage'
import { CreatePostPage } from './features/posts/CreatePostPage'
import { PostDetailPage } from './features/posts/PostDetailPage'
import { ChatPage } from './features/chat/ChatPage'
import { RequestsPage } from './features/requests/RequestsPage'
import { AppShell } from './components/AppShell'

function Landing() {
  return (
    <main id="main-content" className="landing-shell">
      <section className="landing-card soft-card">
        <div className="landing-copy">
          <span className="eyebrow">{en.common.localGiving}</span>
          <h1>{en.appName}</h1>
          <p className="landing-tagline">{en.tagline}</p>
          <div className="landing-actions">
            <a className="soft-button soft-button-primary" href="/auth/register">
              {en.common.createAccount}
            </a>
            <a className="soft-button" href="/auth/login">
              {en.common.logIn}
            </a>
          </div>
        </div>
        <div className="landing-steps" aria-label={en.common.howItWorks}>
          <div className="step-card">
            <span className="step-number">01</span>
            <strong>{en.common.stepPost}</strong>
          </div>
          <div className="step-card">
            <span className="step-number">02</span>
            <strong>{en.common.stepRequest}</strong>
          </div>
          <div className="step-card">
            <span className="step-number">03</span>
            <strong>{en.common.stepChat}</strong>
          </div>
        </div>
      </section>
    </main>
  )
}

function App() {
  return (
    <>
      <a className="skip-link" href="#main-content">{en.accessibility.skipToContent}</a>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth/:mode" element={<AppShell compact><AuthPage /></AppShell>} />
        <Route path="/feed" element={<AppShell><FeedPage /></AppShell>} />
        <Route path="/posts/create" element={<AppShell compact><CreatePostPage /></AppShell>} />
        <Route path="/posts/:postId" element={<AppShell><PostDetailPage /></AppShell>} />
        <Route path="/chat/:roomId" element={<AppShell><ChatPage /></AppShell>} />
        <Route path="/requests" element={<AppShell><RequestsPage /></AppShell>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App
