import type { HTMLAttributes } from 'react'

export function Card(props: HTMLAttributes<HTMLElement>) {
  return (
    <section
      {...props}
      className={`soft-card ${props.className ?? ''}`}
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        background: 'white',
        padding: 'var(--space-4)',
        ...props.style,
      }}
    />
  )
}
