import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import en from '../../i18n/en.json'
import { apiClient } from '../../services/apiClient'

export function CreatePostPage() {
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      await apiClient.post('/posts', {
        title: String(form.get('title')),
        description: String(form.get('description')),
      })
      navigate('/feed')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : en.common.tryAgain)
    }
  }

  return (
    <main id="main-content" className="page form-page">
      <section className="soft-card form-card">
        <span className="eyebrow">{en.common.newPost}</span>
        <h1>{en.posts.create}</h1>
        {error && <p role="alert">{error}</p>}
        <form className="soft-form" onSubmit={submit}>
        <Input name="title" label={en.posts.title} minLength={3} maxLength={150} required />
        <Input name="description" label={en.posts.description} maxLength={2000} />
        <p>{en.auth.trust}</p>
        <Button type="submit">{en.posts.publish}</Button>
        </form>
      </section>
    </main>
  )
}
