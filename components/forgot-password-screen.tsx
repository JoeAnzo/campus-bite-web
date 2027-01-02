'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import axios from 'axios'
import { LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import { apiClient } from '@/lib/api-client'

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.')
      return
    }

    setIsSubmitting(true)
    try {
      await apiClient.post('/auth/password/reset/', { email: normalizedEmail })
      setSuccess(true)
    } catch (requestError) {
      if (axios.isAxiosError(requestError) && !requestError.response) {
        setError('Could not reach the server. Please try again.')
      } else {
        const data = axios.isAxiosError(requestError) ? requestError.response?.data : undefined
        const responseData = data as { detail?: string; email?: string[]; message?: string } | undefined
        setError(responseData?.detail ?? responseData?.message ?? responseData?.email?.[0] ?? 'Could not send the reset link. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="reset-password-screen">
      <section className="reset-password-card" aria-labelledby="reset-password-title">
        <div className="reset-password-icon" aria-hidden="true">
          <LockKeyhole size={34} strokeWidth={2} />
        </div>

        <header className="reset-password-heading">
          <h1 id="reset-password-title">Reset Password</h1>
          <p>{success ? 'Check your email for a password reset link.' : 'Enter your email to reset your password.'}</p>
        </header>

        <div className="reset-password-divider" aria-hidden="true" />

        {success ? (
          <div className="reset-password-success" role="status">
            <p>We sent reset instructions to <strong>{email.trim()}</strong>.</p>
            <Link className="auth-screen-primary auth-screen-primary--centered auth-screen-primary-link" href="/login">Back to log in</Link>
          </div>
        ) : (
          <form className="reset-password-form" noValidate onSubmit={handleSubmit}>
            <label className="reset-password-label" htmlFor="reset-password-email">Email Address <span>*</span></label>
            <div className="reset-password-field">
              <span className="auth-screen-field-icon" aria-hidden="true"><Mail size={17} /></span>
              <input
                id="reset-password-email"
                name="email"
                type="email"
                placeholder="username@gmail.com"
                autoComplete="email"
                value={email}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'reset-password-error' : undefined}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (error) setError('')
                }}
              />
            </div>

            {error ? <p id="reset-password-error" className="reset-password-error" role="alert">{error}</p> : null}

            <button className="auth-screen-primary auth-screen-primary--centered" type="submit" disabled={isSubmitting}>
              {isSubmitting ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : null}
              <span>{isSubmitting ? 'Sending...' : 'Reset Password'}</span>
            </button>
            
            <Link className="auth-screen-switch" href="/login">
              Already have an account? <strong>Log in</strong>
            </Link>
          </form>
        )}

      </section>
    </main>
  )
}
