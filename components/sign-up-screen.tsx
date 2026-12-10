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

    try {
      await apiClient.post('/auth/register', {
          username: values.username,
          email: values.email,
          password1: values.password,
          password2: values.confirmPassword,
      })

      router.replace('/')
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        const data = error.response.data as
          | { field?: string; message?: string; detail?: string }
          | null

        if (data?.field === 'email' || data?.field === 'username' || data?.field === 'password1' || data?.field === 'password2') {
          const field = data.field === 'password1' || data.field === 'password2'
            ? 'password'
            : data.field

          form.setError(field as 'email' | 'username' | 'password', {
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
      <form className="auth-screen-card" aria-label="Create account" onSubmit={form.handleSubmit(handleSubmit)}>
        <div className="auth-screen-fields">
          <label className="auth-screen-field" htmlFor="sign-up-username">
            <span className="auth-screen-field-icon" aria-hidden="true"><User size={17} /></span>
            <span className="sr-only">Username</span>
            <input id="sign-up-username" type="text" placeholder="Username" autoComplete="username" {...form.register('username')} />
          </label>
          <label className="auth-screen-field" htmlFor="sign-up-email">
            <span className="auth-screen-field-icon" aria-hidden="true"><Mail size={17} /></span>
            <span className="sr-only">Email address</span>
            <input id="sign-up-email" type="email" placeholder="Email address" autoComplete="email" {...form.register('email')} />
          </label>
          <div className="auth-screen-field">
            <span className="auth-screen-field-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
            <label className="sr-only" htmlFor="sign-up-password">Password</label>
            <input id="sign-up-password" type={isPasswordVisible ? 'text' : 'password'} placeholder="Password (8+ characters)" autoComplete="new-password" {...form.register('password')} />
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
            <input id="sign-up-confirm-password" type={isConfirmPasswordVisible ? 'text' : 'password'} placeholder="Confirm password" autoComplete="new-password" {...form.register('confirmPassword')} />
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

        <div className="auth-form-errors" aria-live="polite">
          {form.formState.errors.username ? (
            <p role="alert" className="text-sm text-destructive">{form.formState.errors.username.message}</p>
          ) : null}
          {form.formState.errors.email ? (
            <p role="alert" className="text-sm text-destructive">{form.formState.errors.email.message}</p>
          ) : null}
          {form.formState.errors.password ? (
            <p role="alert" className="text-sm text-destructive">{form.formState.errors.password.message}</p>
          ) : null}
          {form.formState.errors.confirmPassword ? (
            <p role="alert" className="text-sm text-destructive">{form.formState.errors.confirmPassword.message}</p>
          ) : null}
          {form.formState.errors.root ? (
            <p role="alert" className="text-sm text-destructive">{form.formState.errors.root.message}</p>
          ) : null}
        </div>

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
