import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import en from '../i18n/en.json'

interface Props {
  children: ReactNode
  compact?: boolean
}

export function AppShell({ children, compact = false }: Props) {
  return (
    <div className="app-shell">
      <header className="app-header" aria-label={en.appName}>
        <NavLink className="brand" to="/feed" aria-label={en.appName}>
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>{en.appName}</span>
        </NavLink>
        <nav className="app-nav" aria-label={en.common.discover}>
          <NavLink to="/feed">{en.common.discover}</NavLink>
          <NavLink to="/posts/create">{en.common.newPost}</NavLink>
          <NavLink to="/requests">{en.common.requests}</NavLink>
        </nav>
      </header>
      <div className={compact ? 'app-content app-content-compact' : 'app-content'}>
        {children}
      </div>
    </div>
  )
}
