import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AuthExperience } from '@/components/auth/auth-experience'

export const metadata: Metadata = { title: 'Créer un compte' }

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <AuthExperience initialMode="signup" />
    </Suspense>
  )
}
