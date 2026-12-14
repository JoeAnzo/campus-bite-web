'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import axios from 'axios'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, User } from 'lucide-react'
import { apiClient } from '@/lib/api-client'
import { signupSchema, type SignupValues } from '@/schemas/auth.schema'
import { AuthScreenFrame } from './auth-screen-frame'
import { GoogleAuthOption } from './google-auth-option'

export function SignUpScreen() {
  const router = useRouter()
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false)

  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  async function handleSubmit(values: SignupValues) {
    form.clearErrors('root')
    let accountCreated = false

    try {
      await apiClient.post('/auth/register', {
        username: values.username,
        email: values.email,
        password1: values.password,
        password2: values.confirmPassword,
      })
      accountCreated = true

      await apiClient.post('/auth/login', {
        username: values.email,
        password: values.password,
      })

      router.replace('/')
    } catch (error) {
      if (accountCreated) {
        form.setError('root', {
          message: 'Your account was created, but we could not sign you in. Please log in.',
        })
        return
      }

      if (axios.isAxiosError(error) && error.response) {
        const data = error.response.data as
          | { field?: string; message?: string; detail?: string }
          | null

        if (data?.field === 'email' || data?.field === 'username' || data?.field === 'password1' || data?.field === 'password2') {
          const field = data.field === 'password1'
            ? 'password'
            : data.field === 'password2'
              ? 'confirmPassword'
              : data.field

          form.setError(field, {
            message: data.message ?? 'Please check this field.',
          })
          return
        }

        form.setError('root', {
          message: data?.detail ?? data?.message ?? 'We could not create your account. Please try again.',
        })
        return
      }

      form.setError('root', {
        message: 'Could not reach the server. Please try again.',
      })
    }
  }

  return (
    <AuthScreenFrame
      title="Create your account"
      subtitle="Save your meal plans, budget, and spending in one place."
    >
      <form className="auth-screen-card" aria-label="Create account" noValidate onSubmit={form.handleSubmit(handleSubmit)}>
        <GoogleAuthOption />

        <div className="auth-screen-fields">
          <label className="auth-screen-field" htmlFor="sign-up-username">
            <span className="auth-screen-field-icon" aria-hidden="true"><User size={17} /></span>
            <span className="sr-only">Username</span>
            <input id="sign-up-username" type="text" placeholder="Username" autoComplete="username" aria-invalid={Boolean(form.formState.errors.username)} aria-describedby={form.formState.errors.username ? 'sign-up-username-error' : undefined} {...form.register('username')} />
          </label>
          {form.formState.errors.username ? (
            <p id="sign-up-username-error" className="auth-field-error" role="alert">{form.formState.errors.username.message}</p>
          ) : null}
          <label className="auth-screen-field" htmlFor="sign-up-email">
            <span className="auth-screen-field-icon" aria-hidden="true"><Mail size={17} /></span>
            <span className="sr-only">Email address</span>
            <input id="sign-up-email" type="email" placeholder="Email address" autoComplete="email" aria-invalid={Boolean(form.formState.errors.email)} aria-describedby={form.formState.errors.email ? 'sign-up-email-error' : undefined} {...form.register('email')} />
          </label>
          {form.formState.errors.email ? (
            <p id="sign-up-email-error" className="auth-field-error" role="alert">{form.formState.errors.email.message}</p>
          ) : null}
          <div className="auth-screen-field">
            <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
            <label className="sr-only" htmlFor="sign-up-password">Password</label>
            <input id="sign-up-password" type={isPasswordVisible ? 'text' : 'password'} placeholder="Password (8+ characters)" autoComplete="new-password" aria-invalid={Boolean(form.formState.errors.password)} aria-describedby={form.formState.errors.password ? 'sign-up-password-error' : undefined} {...form.register('password')} />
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
            <p id="sign-up-password-error" className="auth-field-error" role="alert">{form.formState.errors.password.message}</p>
          ) : null}
          <div className="auth-screen-field">
            <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
            <label className="sr-only" htmlFor="sign-up-confirm-password">Confirm password</label>
            <input id="sign-up-confirm-password" type={isConfirmPasswordVisible ? 'text' : 'password'} placeholder="Confirm password" autoComplete="new-password" aria-invalid={Boolean(form.formState.errors.confirmPassword)} aria-describedby={form.formState.errors.confirmPassword ? 'sign-up-confirm-password-error' : undefined} {...form.register('confirmPassword')} />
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
          {form.formState.errors.confirmPassword ? (
            <p id="sign-up-confirm-password-error" className="auth-field-error" role="alert">{form.formState.errors.confirmPassword.message}</p>
          ) : null}
        </div>

        {form.formState.errors.root ? (
          <p className="auth-form-root-error" role="alert">{form.formState.errors.root.message}</p>
        ) : null}

        <button className="auth-screen-primary" type="submit" disabled={form.formState.isSubmitting}>
          <span>Create account</span>
          {form.formState.isSubmitting ? (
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
