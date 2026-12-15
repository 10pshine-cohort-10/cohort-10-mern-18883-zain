import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthField } from '../components/AuthField'
import { AuthPageLayout } from '../components/AuthPageLayout'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  )
  const [message, setMessage] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')

    const nextErrors: typeof errors = {}
    if (!email.trim()) {
      nextErrors.email = 'Enter your email address.'
    } else if (!emailPattern.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!password) {
      nextErrors.password = 'Enter your password.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length === 0) {
      setMessage('Your details look good. Login is not connected yet.')
    }
  }

  return (
    <AuthPageLayout
      mode="login"
      eyebrow="A familiar place"
      title="Welcome back."
      description="Pick up where your thoughts left off."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          id="login-email"
          label="Email address"
          type="email"
          value={email}
          onChange={(value) => {
            setEmail(value)
            setErrors((current) => ({ ...current, email: undefined }))
            setMessage('')
          }}
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email}
        />
        <AuthField
          id="login-password"
          label="Password"
          type="password"
          value={password}
          onChange={(value) => {
            setPassword(value)
            setErrors((current) => ({ ...current, password: undefined }))
            setMessage('')
          }}
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password}
        />
        {message && (
          <p className="form-notice" role="status">
            {message}
          </p>
        )}
        <button className="auth-submit" type="submit">
          Log in <span aria-hidden="true">→</span>
        </button>
      </form>

      <p className="auth-bottom">
        New to noted? <Link to="/signup">Create an account</Link>
      </p>
    </AuthPageLayout>
  )
}
