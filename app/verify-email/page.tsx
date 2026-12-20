import type { Metadata } from 'next'
import { OtpVerificationScreen } from '@/components/otp-verification-screen'

export const metadata: Metadata = {
  title: 'Verify your email | Campus Bite',
  description: 'Verify your email address to finish creating your Campus Bite account.',
}

type VerifyEmailPageProps = {
  searchParams: Promise<{ email?: string | string[] }>
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const { email } = await searchParams
  return <OtpVerificationScreen email={typeof email === 'string' ? email : ''} />
}