import Link from 'next/link'
import { ArrowLeft, Mail, LockKeyhole } from 'lucide-react'
import { AuthScreenFrame } from './auth-screen-frame'

export function ForgotPasswordScreen() {
  return (
    <AuthScreenFrame
      title="Reset your password"
      subtitle="Enter the email address linked to your account."
    >
      <div className="auth-screen-card">
        <div className="auth-screen-fields">
          <label className="auth-screen-field" htmlFor="reset-password-email">
            <span className="auth-screen-field-icon" aria-hidden="true"><Mail size={17} /></span>
            <span className="sr-only">Email address</span>
            <input
              id="reset-password-email"
              type="email"
              placeholder="Email address"
              autoComplete="email"
            />
          </label>
        </div>

        <p className="auth-screen-note">
          <LockKeyhole size={15} aria-hidden="true" />
          Password reset is not available yet. We&apos;re working on it.
        </p>

        <button className="auth-screen-primary" type="button" disabled>
          <span>Reset password</span>
        </button>

        <Link className="auth-screen-switch" href="/login">
          <ArrowLeft size={14} aria-hidden="true" />
          Back to <strong>log in</strong>
        </Link>
      </div>
    </AuthScreenFrame>
  )
}
