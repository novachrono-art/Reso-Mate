import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }

export function Button({ variant = 'primary', ...props }: Props) {
  return (
    <button
      {...props}
      style={{
        minHeight: '44px',
        borderRadius: 'var(--radius-md)',
        padding: '0.75rem 1rem',
        background: variant === 'primary' ? 'var(--color-primary)' : 'white',
        color: variant === 'primary' ? 'white' : 'var(--color-text)',
        border: variant === 'secondary' ? '1px solid var(--color-border)' : 'none',
        cursor: 'pointer',
        ...props.style,
      }}
    />
  )
}
