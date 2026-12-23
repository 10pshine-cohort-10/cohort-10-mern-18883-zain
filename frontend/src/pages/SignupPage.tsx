import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthField } from '../components/AuthField'
import { AuthPageLayout } from '../components/AuthPageLayout'
import { signup } from '../services/authService'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignupPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [errors, setErrors] = useState<{
    name?: string
    email?: string
    password?: string
    confirmPassword?: string
  }>({})
  const [message, setMessage] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('')

    if (isSubmitting) {
      return
    }

    const nextErrors: typeof errors = {}
    if (!name.trim()) {
      nextErrors.name = 'Enter your full name.'
    }

    if (!email.trim()) {
      nextErrors.email = 'Enter your email address.'
    } else if (!emailPattern.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!password) {
      nextErrors.password = 'Create a password.'
    } else if (password.length < 8) {
      nextErrors.password = 'Use at least 8 characters.'
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.'
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setApiError('')
    setIsSubmitting(true)

    try {
      const response = await signup({
        name: name.trim(),
        email: email.trim(),
        password,
      })

      navigate('/login', {
        state: { signupSuccess: `${response.message}. You can now log in.` },
      })
    } catch (error: unknown) {
      setApiError(
        error instanceof Error
          ? error.message
          : 'Signup failed. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthPageLayout
      mode="signup"
      eyebrow="Start with a little space"
      title="Create your account."
      description="Keep your notes, tasks, and ideas together."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthField
          id="signup-name"
          label="Full name"
          type="text"
          value={name}
          onChange={(value) => {
            setName(value)
            setErrors((current) => ({ ...current, name: undefined }))
            setMessage('')
            setApiError('')
          }}
          autoComplete="name"
          placeholder="Your name"
          error={errors.name}
        />
        <AuthField
          id="signup-email"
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
          id="signup-password"
          label="Password"
          type="password"
          value={password}
          onChange={(value) => {
            setPassword(value)
            setErrors((current) => ({ ...current, password: undefined }))
            setMessage('')
            setApiError('')
          }}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          error={errors.password}
        />
        <AuthField
          id="signup-confirm-password"
          label="Confirm password"
          type="password"
          value={confirmPassword}
          onChange={(value) => {
            setConfirmPassword(value)
            setErrors((current) => ({
              ...current,
              confirmPassword: undefined,
            }))
            setMessage('')
            setApiError('')
          }}
          autoComplete="new-password"
          placeholder="Enter your password again"
          error={errors.confirmPassword}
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
          {isSubmitting ? 'Creating account...' : 'Create account'}
          {!isSubmitting && <span aria-hidden="true">→</span>}
        </button>
      </form>

      <p className="auth-bottom">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthPageLayout>
  )
}
