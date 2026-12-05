import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = { title: 'Démo en direct', description: 'Vivez ScanAvis comme votre client : avis Google, retours privés, carte de fidélité et coupon, avec votre tableau de bord en direct.' }

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
