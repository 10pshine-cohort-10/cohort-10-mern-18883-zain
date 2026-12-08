import { NavLink } from 'react-router-dom'

interface AuthPageLayoutProps {
  mode: 'login' | 'signup'
  eyebrow: string
  title: string
  description: string
  children: React.ReactNode
}

export function AuthPageLayout({
  mode,
  eyebrow,
  title,
  description,
  children,
}: AuthPageLayoutProps) {
  return (
    <section className="auth-page">
      <div className="auth-aside" aria-hidden="true">
        <div className="aside-orbit orbit-one" />
        <div className="aside-orbit orbit-two" />
        <div className="aside-note">
          <span className="aside-note-icon">✳</span>
          <span className="aside-note-line line-long" />
          <span className="aside-note-line line-short" />
          <span className="aside-note-check">✓</span>
          <span className="aside-note-line line-medium" />
        </div>
        <p>Good ideas deserve a place to land.</p>
        <span className="aside-caption">YOUR SPACE TO THINK</span>
      </div>

      <div className="auth-card">
        <div className="auth-switcher" aria-label="Account">
          <NavLink
            to="/login"
            className={mode === 'login' ? 'selected' : ''}
          >
            Log in
          </NavLink>
          <NavLink
            to="/signup"
            className={mode === 'signup' ? 'selected' : ''}
          >
            Sign up
          </NavLink>
        </div>

        <div className="auth-heading">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="auth-description">{description}</p>
        </div>

        {children}
      </div>
    </section>
  )
}
