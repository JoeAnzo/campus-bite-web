'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import axios from 'axios'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import { loginSchema, type LoginValues } from '@/schemas/auth.schema'
import { AuthScreenFrame } from './auth-screen-frame'
import { GoogleAuthOption } from './google-auth-option'

export function SignInScreen() {
  const router = useRouter()
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function handleSubmit(values: LoginValues) {
    form.clearErrors('root')

    try {
      await apiClient.post('/auth/login', {
        email: values.email,
        password: values.password,
      })
      router.replace('/')
    } catch (error) {
      if (axios.isAxiosError(error) && !error.response) {
        form.setError('root', { message: 'Could not reach the server. Please try again.' })
      } else {
        const data = axios.isAxiosError(error)
          ? error.response?.data as { detail?: string; message?: string; non_field_errors?: string[] } | undefined
          : undefined
        form.setError('root', {
          message: data?.message ?? data?.detail ?? data?.non_field_errors?.[0] ?? 'We could not sign you in. Please try again.',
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

          <button className="auth-screen-switch auth-screen-forgot" type="button" disabled>
            Forgot password?
          </button>
        </div>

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
