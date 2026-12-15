import type { InputHTMLAttributes } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

export function Input({ label, error, id, ...props }: InputProps) {
  const inputId = id ?? props.name
  return (
    <div>
      <label htmlFor={inputId} style={{ display: 'block', marginBottom: '0.5rem' }}>{label}</label>
      <input
        {...props}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        style={{
          width: '100%',
          minHeight: '44px',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          padding: '0.75rem',
        }}
      />
      {error && <p id={`${inputId}-error`} role="alert" style={{ color: '#b42318' }}>{error}</p>}
    </div>
  )
}
