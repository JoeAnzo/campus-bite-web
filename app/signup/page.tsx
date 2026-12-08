import type { Metadata } from 'next'
import { SignUpScreen } from '@/components/sign-up-screen'

export const metadata: Metadata = {
  title: 'Create account | Campus Bite',
  description: 'Create an account to save your Campus Bite meal plans and budget.',
}

export default function SignupPage() {
  return <SignUpScreen />
}
