import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AuthExperience } from '@/components/auth/auth-experience'

export const metadata: Metadata = { title: 'Connexion' }

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <AuthExperience initialMode="login" />
    </Suspense>
  )
}
