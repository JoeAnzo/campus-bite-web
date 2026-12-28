'use client'

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import axios from 'axios'
import { useRouter } from 'next/navigation'
import { apiClient } from '@/lib/api-client'
import { BrandMark } from './brand-mark'

const OTP_LENGTH = 4
const RESEND_COOLDOWN_SECONDS = 60

type OtpVerificationScreenProps = {
  email: string
}

export function OtpVerificationScreen({ email }: OtpVerificationScreenProps) {
  const router = useRouter()
  const [digits, setDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(''))
  const [resendCountdown, setResendCountdown] = useState(RESEND_COOLDOWN_SECONDS)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])

  useEffect(() => {
    if (resendCountdown === 0) return

    const timerId = window.setInterval(() => {
      setResendCountdown((seconds) => Math.max(0, seconds - 1))
    }, 1000)

    return () => window.clearInterval(timerId)
  }, [resendCountdown])

  function updateDigits(value: string, index: number) {
    const enteredDigits = value.replace(/\D/g, '').slice(0, OTP_LENGTH - index).split('')
    setDigits((current) => current.map((digit, position) => {
      if (position === index && enteredDigits.length === 0) return ''
      if (position >= index && position < index + enteredDigits.length) return enteredDigits[position - index]
      return digit
    }))

    if (enteredDigits.length > 0) {
      inputRefs.current[Math.min(index + enteredDigits.length, OTP_LENGTH - 1)]?.focus()
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>, index: number) {
    event.preventDefault()
    const pastedDigits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH - index)
    if (!pastedDigits) return

    updateDigits(pastedDigits, index)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault()
      inputRefs.current[index + 1]?.focus()
    }
  }

  async function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (digits.join('').length !== OTP_LENGTH || !email) return

    setErrorMessage('')
    setIsSubmitting(true)
    try {
      await apiClient.post('/auth/email/verify', { email, code: digits.join('') })
      router.replace('/')
    } catch (error) {
      const data = axios.isAxiosError(error)
        ? error.response?.data as { detail?: string; message?: string } | undefined
        : undefined
      setErrorMessage(data?.detail ?? data?.message ?? 'We could not verify that code. Please check it and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResend() {
    if (resendCountdown > 0 || isResending || !email) return

    setErrorMessage('')
    setIsResending(true)
    try {
      await apiClient.post('/auth/email/resend', { email })
      setResendCountdown(RESEND_COOLDOWN_SECONDS)
    } catch (error) {
      const data = axios.isAxiosError(error)
        ? error.response?.data as { detail?: string; message?: string } | undefined
        : undefined
      setErrorMessage(data?.detail ?? data?.message ?? 'We could not resend your code. Please try again.')
    } finally {
      setIsResending(false)
    }
  }

  return (
    <main className="otp-screen">
      <section className="otp-card" aria-labelledby="otp-title">
        <div className="otp-brand-mark">
          <BrandMark className="otp-logo" />
        </div>
        <h1 id="otp-title">Enter verification code</h1>
        <p className="otp-subtitle">
          We&apos;ve sent a code to <strong>{email}</strong>
        </p>

        <form onSubmit={handleVerify}>
          <fieldset className="otp-digit-group" aria-label="Verification code" disabled={isSubmitting}>
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(input) => { inputRefs.current[index] = input }}
                className="otp-digit"
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                pattern="[0-9]*"
                maxLength={OTP_LENGTH}
                value={digit}
                aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                onChange={(event) => updateDigits(event.target.value, index)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onPaste={(event) => handlePaste(event, index)}
              />
            ))}
          </fieldset>

          <p className="otp-resend-copy" aria-live="polite">
            Didn&apos;t get a code?{' '}
            {resendCountdown > 0 ? (
              <span>Resend available in {resendCountdown}s</span>
            ) : (
              <button className="otp-resend-button" type="button" onClick={handleResend} disabled={isResending || !email}>
                {isResending ? 'Sending...' : 'Resend code'}
              </button>
            )}
          </p>

          {errorMessage ? <p className="auth-form-root-error" role="alert">{errorMessage}</p> : null}

          <button className="auth-screen-primary auth-screen-primary--centered" type="submit" disabled={isSubmitting || digits.join('').length !== OTP_LENGTH || !email}>
            {isSubmitting ? 'Verifying...' : 'Verify'}
          </button>
        </form>
      </section>
    </main>
  )
}
