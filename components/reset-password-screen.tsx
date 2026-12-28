'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import axios from 'axios'
import { Eye, EyeOff, LoaderCircle, LockKeyhole } from 'lucide-react'
import { apiClient } from '@/lib/api-client'

type ResetPasswordScreenProps = {
  uid: string
  token: string
}

export function ResetPasswordScreen({ uid, token }: ResetPasswordScreenProps) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [confirmVisible, setConfirmVisible] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!uid || !token) {
      setError('This password reset link is invalid or incomplete.')
      return
    }
    if (password.length < 8) {
      setError('Your password must be at least 8 characters.')
      return
    }
    if (!/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9\s]/.test(password)) {
      setError('Use a capital letter, a number, and a symbol.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      await apiClient.post('/auth/password/reset/confirm/', {
        uid,
        token,
        new_password1: password,
        new_password2: confirmPassword,
      })
      setSuccess(true)
    } catch (requestError) {
      if (axios.isAxiosError(requestError) && !requestError.response) {
        setError('Could not reach the server. Please try again.')
      } else {
        const data = axios.isAxiosError(requestError) ? requestError.response?.data : undefined
        const responseData = data as {
          detail?: string
          uid?: string[]
          token?: string[]
          new_password1?: string[]
          new_password2?: string[]
        } | undefined
        setError(
          responseData?.detail
          ?? responseData?.token?.[0]
          ?? responseData?.uid?.[0]
          ?? responseData?.new_password2?.[0]
          ?? responseData?.new_password1?.[0]
          ?? 'Could not reset your password. Please request a new link.'
        )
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
          <h1 id="reset-password-title">Create New Password</h1>
          <p>{success ? 'Your password has been changed.' : 'Enter a strong password for your account.'}</p>
        </header>

        <div className="reset-password-divider" aria-hidden="true" />

        {success ? (
          <div className="reset-password-success" role="status">
            <p>You can now sign in with your new password.</p>
            <Link className="auth-screen-primary auth-screen-primary--centered auth-screen-primary-link" href="/login">Continue to log in</Link>
          </div>
        ) : (
          <form className="reset-password-form" noValidate onSubmit={handleSubmit}>
            <label className="reset-password-label" htmlFor="reset-password-new">New Password <span>*</span></label>
            <div className="reset-password-field">
              <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
              <input
                id="reset-password-new"
                type={passwordVisible ? 'text' : 'password'}
                placeholder="Enter new password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  if (error) setError('')
                }}
              />
              <button
                className="reset-password-toggle"
                type="button"
                aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label className="reset-password-label reset-password-confirm-label" htmlFor="reset-password-confirm">Confirm Password <span>*</span></label>
            <div className="reset-password-field">
              <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
              <input
                id="reset-password-confirm"
                type={confirmVisible ? 'text' : 'password'}
                placeholder="Confirm new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  if (error) setError('')
                }}
              />
              <button
                className="reset-password-toggle"
                type="button"
                aria-label={confirmVisible ? 'Hide password' : 'Show password'}
                onClick={() => setConfirmVisible((visible) => !visible)}
              >
                {confirmVisible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error ? <p className="reset-password-error" role="alert">{error}</p> : null}

            <button className="auth-screen-primary auth-screen-primary--centered" type="submit" disabled={isSubmitting}>
              {isSubmitting ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : null}
              <span>{isSubmitting ? 'Updating...' : 'Update Password'}</span>
            </button>

            <p className="reset-password-alternate">
              <Link href="/forgot-password"><span>Request a new reset link</span></Link>
            </p>
          </form>
        )}
      </section>
    </main>
  )
}
