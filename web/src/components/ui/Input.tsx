import type { InputHTMLAttributes } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

export function Input({ label, error, id, ...props }: InputProps) {
  const inputId = id ?? props.name
  return (
    <div className="soft-field">
      <label htmlFor={inputId} style={{ display: 'block', marginBottom: '0.5rem' }}>{label}</label>
      <input
        {...props}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className="soft-input"
      />
      {error && <p id={`${inputId}-error`} role="alert" style={{ color: '#b42318' }}>{error}</p>}
    </div>
  )
}
