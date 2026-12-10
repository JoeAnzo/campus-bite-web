'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import { AuthScreenFrame } from './auth-screen-frame'

export function SignInScreen() {

  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      await apiClient.post('/auth/login', {
        username: String(formData.get('email')),
        password: String(formData.get('password')),
      })
      router.replace('/')
    } catch (error) {
      if (axios.isAxiosError(error) && !error.response) {
        setErrorMessage('Could not reach the server. Please try again.')
      } else {
        setErrorMessage('Email or password is incorrect.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthScreenFrame
      title="Welcome back"
      subtitle="Sign in to pick up where your meal plan left off."
    >
      <form className="auth-screen-card" aria-label="Sign in" onSubmit={handleSubmit}>
        <div className="auth-screen-fields">
          <label className="auth-screen-field" htmlFor="sign-in-email">
            <span className="auth-screen-field-icon" aria-hidden="true"><Mail size={17} /></span>
            <span className="sr-only">Email address</span>
            <input id="sign-in-email" name="email" type="email" placeholder="Email address" autoComplete="email" required />
          </label>
          <div className="auth-screen-field">
            <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
            <label className="sr-only" htmlFor="sign-in-password">Password</label>
            <input id="sign-in-password" name="password" type={isPasswordVisible ? 'text' : 'password'} placeholder="Password" autoComplete="current-password" required />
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

          <button className="auth-screen-switch auth-screen-forgot" type="button" disabled>
            Forgot password?
          </button>
        </div>

        {errorMessage ? (
          <p role="alert" className="text-sm text-destructive">{errorMessage}</p>
        ) : null}

        <button className="auth-screen-primary" type="submit" disabled={isSubmitting}>
          <span>Log in</span>
          {isSubmitting ? (
            <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight size={18} aria-hidden="true" />
          )}
        </button>

        <Link className="auth-screen-switch" href="/signup">
          New to Campus Bite? <strong>Create account</strong>
        </Link>
      </form>
    </AuthScreenFrame>
  )
}
