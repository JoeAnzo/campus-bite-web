'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import axios from 'axios'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import { getCsrfToken } from '@/lib/django-api'
import { loginSchema, type LoginValues } from '@/schemas/auth.schema'
import { AuthScreenFrame } from './auth-screen-frame'
import { GoogleAuthOption } from './google-auth-option'

export function SignInScreen() {
  const router = useRouter()
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    
    defaultValues: {
      email: '',
      password: '',
    },
  })
  const { setError } = form

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)
    const error = searchParams.get('error')
    setEmailVerified(searchParams.get('verified') === '1')
    const messages: Record<string, string> = {
      google_cancelled: 'Google sign-in was cancelled.',
      google_authorization_failed: 'Google could not authorize this sign-in. Please try again.',
      missing_code: 'Google did not return an authorization code. Please try again.',
      oauth_failed: 'Google sign-in could not be completed. Check the Google callback configuration and try again.',
      oauth_session_missing: 'Google sign-in completed, but the server did not create a login session.',
      server_error: 'The server could not complete Google sign-in. Please try again.',
      session_invalid: 'Your login session could not be verified. Please sign in again.',
    }

    if (error && messages[error]) {
      setError('root', { message: messages[error] })
    }
  }, [setError])

  async function handleSubmit(values: LoginValues) {
    form.clearErrors('root')

    try {
      await apiClient.post('/auth/login', {
        email: values.email,
        password: values.password,
      })
      await getCsrfToken()
      router.replace('/')
    } catch (error) {
      const data = axios.isAxiosError(error) ? error.response?.data : undefined
      const errorText = JSON.stringify(data ?? '')?.toLowerCase() ?? ''

      if (/e-?mail.{0,30}not verified|not verified.{0,30}e-?mail/.test(errorText)) {
        try {
          await apiClient.post('/auth/email/resend', { email: values.email })
          router.replace(`/verify-email?email=${encodeURIComponent(values.email)}`)
        } catch {
          form.setError('root', {
            message: 'We could not send a verification code. Please try again.',
          })
        }
        return
      }

      if (axios.isAxiosError(error) && !error.response) {
        form.setError('root', { message: 'Could not reach the server. Please try again.' })
      } else {
        const responseData = data as { detail?: string; message?: string; non_field_errors?: string[] } | undefined
        form.setError('root', {
          message: responseData?.message ?? responseData?.detail ?? responseData?.non_field_errors?.[0] ?? 'We could not sign you in. Please try again.',
        })
      }
    }
  }

  return (
    <AuthScreenFrame
      title="Welcome back"
      subtitle="Sign in to pick up where your meal plan left off."
    >
      <form className="auth-screen-card" aria-label="Sign in" noValidate onSubmit={form.handleSubmit(handleSubmit)}>
        <GoogleAuthOption />

        <div className="auth-screen-fields">
          <label className="auth-screen-field" htmlFor="sign-in-email">
            <span className="auth-screen-field-icon" aria-hidden="true"><Mail size={17} /></span>
            <span className="sr-only">Email address</span>
            <input
              id="sign-in-email"
              type="email"
              placeholder="Email address"
              autoComplete="email"
              aria-invalid={Boolean(form.formState.errors.email)}
              aria-describedby={form.formState.errors.email ? 'sign-in-email-error' : undefined}
              {...form.register('email')}
            />
          </label>
          {form.formState.errors.email ? (
            <p id="sign-in-email-error" className="auth-field-error" role="alert">{form.formState.errors.email.message}</p>
          ) : null}
          <div className="auth-screen-field">
            <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
            <label className="sr-only" htmlFor="sign-in-password">Password</label>
            <input
              id="sign-in-password"
              type={isPasswordVisible ? 'text' : 'password'}
              placeholder="Password"
              autoComplete="current-password"
              aria-invalid={Boolean(form.formState.errors.password)}
              aria-describedby={form.formState.errors.password ? 'sign-in-password-error' : undefined}
              {...form.register('password')}
            />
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
          {form.formState.errors.password ? (
            <p id="sign-in-password-error" className="auth-field-error" role="alert">{form.formState.errors.password.message}</p>
          ) : null}

          <Link className="auth-screen-switch auth-screen-forgot" href="/forgot-password">
            Forgot password?
          </Link>
        </div>

        {emailVerified ? (
          <p className="auth-form-root-success" role="status">Your email is verified. You can now log in.</p>
        ) : null}

        {form.formState.errors.root ? (
          <p className="auth-form-root-error" role="alert">{form.formState.errors.root.message}</p>
        ) : null}

        <button className="auth-screen-primary" type="submit" disabled={form.formState.isSubmitting}>
          <span>Log in</span>
          {form.formState.isSubmitting ? (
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
