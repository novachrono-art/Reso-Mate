import { useState, type FormEvent } from 'react'
import { Button } from './ui/Button'
import en from '../i18n/en.json'

export interface Coordinates {
  latitude: number
  longitude: number
}

interface Props {
  onCoordinates: (coordinates: Coordinates) => void
}

export function LocationPrompt({ onCoordinates }: Props) {
  const [pending, setPending] = useState(false)
  const [showManual, setShowManual] = useState(false)
  const [message, setMessage] = useState('')
  const [latitudeError, setLatitudeError] = useState('')
  const [longitudeError, setLongitudeError] = useState('')

  function useLocation() {
    setPending(true)
    setMessage('')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setPending(false)
        onCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
      },
      () => {
        setPending(false)
        setShowManual(true)
        setMessage(en.location.denied)
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const latitude = Number(form.get('latitude'))
    const longitude = Number(form.get('longitude'))
    setLatitudeError('')
    setLongitudeError('')
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      setLatitudeError(en.location.invalid)
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setLongitudeError(en.location.invalid)
    }
    if (
      Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
      && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
    ) {
      onCoordinates({ latitude, longitude })
    }
  }

  return (
    <section aria-label={en.location.reason}>
      <p>{en.location.reason}</p>
      {pending && <p role="status">{en.location.pending}</p>}
      <Button type="button" onClick={useLocation} disabled={pending}>
        {en.location.use}
      </Button>
      <Button type="button" variant="secondary" onClick={() => setShowManual(true)}>
        {en.location.manual}
      </Button>
      {message && <p role="alert">{message}</p>}
      {showManual && (
        <form onSubmit={submit} noValidate style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
          <label htmlFor="latitude">{en.location.latitude}</label>
          <input
            id="latitude"
            name="latitude"
            inputMode="decimal"
            type="number"
            min="-90"
            max="90"
            step="any"
            aria-describedby={latitudeError ? 'latitude-error' : undefined}
          />
          {latitudeError && <p id="latitude-error" role="alert">{latitudeError}</p>}
          <label htmlFor="longitude">{en.location.longitude}</label>
          <input
            id="longitude"
            name="longitude"
            inputMode="decimal"
            type="number"
            min="-180"
            max="180"
            step="any"
            aria-describedby={longitudeError ? 'longitude-error' : undefined}
          />
          {longitudeError && <p id="longitude-error" role="alert">{longitudeError}</p>}
          <Button type="submit">{en.location.submit}</Button>
        </form>
      )}
    </section>
  )
}
