import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = { title: 'Contact', description: 'Une question sur ScanAvis ? Écrivez-nous, on vous répond sous 48h ouvrées.' }

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
