import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'

export function AuthPage() {
  const { mode = 'login' } = useParams()
  const register = mode === 'register'
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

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
      if (!register) {
        const result = await apiClient.post<{ token: string }>('/auth/login', body)
        sessionStorage.setItem('resomate.token', result.token)
      } else {
        const position = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject),
        )
        const result = await apiClient.post<{ token: string }>('/auth/register', {
          ...body,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
        sessionStorage.setItem('resomate.token', result.token)
      }
      navigate('/feed')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main id="main-content" style={{ maxWidth: '28rem', margin: '0 auto', padding: '2rem 1rem' }}>
      <h1>{register ? en.auth.register : en.auth.login}</h1>
      {error && <p role="alert" style={{ color: '#b42318' }}>{error}</p>}
      <form onSubmit={submit} style={{ display: 'grid', gap: '1rem' }}>
        {register && <Input name="displayName" label={en.auth.displayName} required />}
        <Input name="email" type="email" label={en.auth.email} required />
        <Input name="password" type="password" label={en.auth.password} minLength={8} required />
        {register && <p>{en.auth.trust}</p>}
        <Button type="submit" disabled={busy}>
          {busy ? 'Please wait...' : register ? en.auth.register : en.auth.login}
        </Button>
      </form>
    </main>
  )
}
