'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, User } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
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
    const { error } = await authClient.signUp.email({
      name: username,
      email: String(formData.get('email')),
      password,
    })

    setIsSubmitting(false)
    if (error) {
      setErrorMessage('We could not create your account. Check your details and try again.')
      return
    }
    router.replace('/')
  }

  async function handleGoogleSignIn() {
    setErrorMessage(null)
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: window.location.origin,
    })
    if (error) setErrorMessage('Google sign-in is unavailable right now.')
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

        <div className="auth-screen-divider" aria-hidden="true"><span>or continue with</span></div>

        <button className="auth-screen-google" type="button" onClick={handleGoogleSignIn} disabled={isSubmitting}>
          <svg className="auth-google-mark" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" focusable="false">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
          </svg>
          <span>Continue with Google</span>
        </button>

        <Link className="auth-screen-switch" href="/login">
          Already have an account? <strong>Log in</strong>
        </Link>
      </form>
    </AuthScreenFrame>
  )
}
