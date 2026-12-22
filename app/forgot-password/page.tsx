import type { Metadata } from 'next'
import { ForgotPasswordScreen } from '@/components/forgot-password-screen'

export const metadata: Metadata = {
  title: 'Reset password | Campus Bite',
  description: 'Reset your Campus Bite account password.',
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordScreen />
}
