import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/AuthField'
import { AuthPageLayout } from '../components/AuthPageLayout'
import { useAuth } from '../context/AuthContext'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  )
  const [message, setMessage] = useState(() => {
    const state: unknown = location.state
    if (
      typeof state === 'object' &&
      state !== null &&
      'signupSuccess' in state &&
      typeof state.signupSuccess === 'string'
    ) {
      return state.signupSuccess
    }

    return ''
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')

    if (isSubmitting) {
      return
    }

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

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setApiError('')
    setIsSubmitting(true)

    try {
      await login({ email: email.trim(), password })
      navigate('/notes')
    } catch (error: unknown) {
      setApiError(
        error instanceof Error
          ? error.message
          : 'Login failed. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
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
            setApiError('')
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
            setApiError('')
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
        {apiError && (
          <p className="field-error" role="alert">
            {apiError}
          </p>
        )}
        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in...' : 'Log in'}
          {!isSubmitting && <span aria-hidden="true">→</span>}
        </button>
      </form>

      <p className="auth-bottom">
        New to noted? <Link to="/signup">Create an account</Link>
      </p>
    </AuthPageLayout>
  )
}
