import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }

export function Button({ variant = 'primary', ...props }: Props) {
  return (
    <button
      {...props}
      className={`soft-button ${variant === 'primary' ? 'soft-button-primary' : ''} ${props.className ?? ''}`}
      style={{
        ...props.style,
      }}
    />
  )
}
