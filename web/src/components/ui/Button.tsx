import type { ButtonHTMLAttributes } from 'react'

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      style={{
        minHeight: '44px',
        borderRadius: 'var(--radius-md)',
        border: 'none',
        padding: '0.75rem 1rem',
        background: 'var(--color-primary)',
        color: 'white',
        cursor: 'pointer',
        ...props.style,
      }}
    />
  )
}
