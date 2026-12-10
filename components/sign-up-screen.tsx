'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, User } from 'lucide-react'
import { AuthScreenFrame } from './auth-screen-frame'

export function SignUpScreen() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setErrorMessage(null)

    const username = String(formData.get('username')).trim()
    const password = String(formData.get('password'))
    if (password !== String(formData.get('confirmPassword'))) {
      setErrorMessage('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username,
        email: String(formData.get('email')),
        password1: password,
        password2: password,
      }),
    })

    setIsSubmitting(false)
    if (!response.ok) {
      setErrorMessage('We could not create your account. Check your details and try again.')
      return
    }
    router.replace('/')
  }

  return (
    <AuthScreenFrame
      title="Create your account"
      subtitle="Save your meal plans, budget, and spending in one place."
    >
      <form className="auth-screen-card" aria-label="Create account" onSubmit={handleSubmit}>
        <div className="auth-screen-fields">
          <label className="auth-screen-field" htmlFor="sign-up-username">
            <span className="auth-screen-field-icon" aria-hidden="true"><User size={17} /></span>
            <span className="sr-only">Username</span>
            <input id="sign-up-username" name="username" type="text" placeholder="Username" autoComplete="username" minLength={2} maxLength={40} required />
          </label>
          <label className="auth-screen-field" htmlFor="sign-up-email">
            <span className="auth-screen-field-icon" aria-hidden="true"><Mail size={17} /></span>
            <span className="sr-only">Email address</span>
            <input id="sign-up-email" name="email" type="email" placeholder="Email address" autoComplete="email" required />
          </label>
          <div className="auth-screen-field">
            <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
            <label className="sr-only" htmlFor="sign-up-password">Password</label>
            <input id="sign-up-password" name="password" type={isPasswordVisible ? 'text' : 'password'} placeholder="Password (8+ characters)" autoComplete="new-password" minLength={8} required />
            <button
              className="auth-screen-password-toggle"
              type="button"
              aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
              aria-pressed={isPasswordVisible}
              onClick={() => setIsPasswordVisible((visible) => !visible)}
            >
              {isPasswordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
          <div className="auth-screen-field">
            <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
            <label className="sr-only" htmlFor="sign-up-confirm-password">Confirm password</label>
            <input id="sign-up-confirm-password" name="confirmPassword" type={isConfirmPasswordVisible ? 'text' : 'password'} placeholder="Confirm password" autoComplete="new-password" minLength={8} required />
            <button
              className="auth-screen-password-toggle"
              type="button"
              aria-label={isConfirmPasswordVisible ? 'Hide confirm password' : 'Show confirm password'}
              aria-pressed={isConfirmPasswordVisible}
              onClick={() => setIsConfirmPasswordVisible((visible) => !visible)}
            >
              {isConfirmPasswordVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {errorMessage ? (
          <p role="alert" className="text-sm text-destructive">{errorMessage}</p>
        ) : null}

        <button className="auth-screen-primary" type="submit" disabled={isSubmitting}>
          <span>Create account</span>
          {isSubmitting ? (
            <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight size={18} aria-hidden="true" />
          )}
        </button>

        <Link className="auth-screen-switch" href="/login">
          Already have an account? <strong>Log in</strong>
        </Link>
      </form>
    </AuthScreenFrame>
  )
}
