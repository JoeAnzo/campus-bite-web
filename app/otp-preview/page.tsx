import type { Metadata } from 'next'
import { OtpVerificationScreen } from '@/components/otp-verification-screen'

export const metadata: Metadata = {
  title: 'OTP preview | Campus Bite',
  description: 'Preview the Campus Bite verification code screen.',
}

export default function OtpPreviewPage() {
  return <OtpVerificationScreen email="student@example.com" />
}
