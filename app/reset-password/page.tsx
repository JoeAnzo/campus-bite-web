import type { Metadata } from 'next'
import { ResetPasswordScreen } from '@/components/reset-password-screen'

export const metadata: Metadata = {
  title: 'Choose a new password | Campus Bite',
  description: 'Choose a new password for your Campus Bite account.',
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ uid?: string; token?: string }>
}) {
  const params = await searchParams
  return <ResetPasswordScreen uid={params.uid ?? ''} token={params.token ?? ''} />
}
