import type { Metadata } from 'next'
import { SignInScreen } from '@/components/sign-in-screen'

export const metadata: Metadata = {
  title: 'Log in | Campus Bite',
  description: 'Log in to save your Campus Bite meal plans and budget.',
}

export default function LoginPage() {
  return <SignInScreen />
}
