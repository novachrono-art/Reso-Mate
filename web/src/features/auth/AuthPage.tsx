import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'
import { LocationPrompt, type Coordinates } from '../../components/LocationPrompt'

export function AuthPage() {
  const { mode = 'login' } = useParams()
  const register = mode === 'register'
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const body = {
      email: String(form.get('email')),
      password: String(form.get('password')),
      ...(register ? { display_name: String(form.get('displayName')) } : {}),
    }
    try {
      if (register && new TextEncoder().encode(String(form.get('password'))).length > 72) {
        setError(en.auth.passwordTooLong)
        setBusy(false)
        return
      }
      if (!register) {
        const result = await apiClient.post<{ token: string }>('/auth/login', body)
        sessionStorage.setItem('resomate.token', result.token)
      } else {
        if (!coordinates) {
          setError(en.location.reason)
          setBusy(false)
          return
        }
        const result = await apiClient.post<{ token: string }>('/auth/register', {
          ...body,
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
        })
        sessionStorage.setItem('resomate.token', result.token)
      }
      navigate('/feed')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : en.common.tryAgain)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main id="main-content" className="auth-page">
      <section className="auth-card soft-card">
        <span className="eyebrow">{en.appName}</span>
        <h1>{register ? en.auth.register : en.auth.login}</h1>
      {error && <p role="alert" style={{ color: '#b42318' }}>{error}</p>}
      <form className="soft-form" onSubmit={submit}>
        {register && <Input name="displayName" label={en.auth.displayName} required />}
        <Input name="email" type="email" label={en.auth.email} required />
        <Input name="password" type="password" label={en.auth.password} minLength={8} required />
        {register && <p>{en.auth.trust}</p>}
        {register && (
          <LocationPrompt onCoordinates={(value) => setCoordinates(value)} />
        )}
        <Button type="submit" disabled={busy}>
          {busy ? 'Please wait...' : register ? en.auth.register : en.auth.login}
        </Button>
      </form>
      </section>
    </main>
  )
}
