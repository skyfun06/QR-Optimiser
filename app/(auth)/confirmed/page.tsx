import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Email vérifié' }

export default function ConfirmedPage() {
  return (
    <div className="w-full min-h-[100svh] px-4 flex flex-col justify-center items-center gap-4">
      <div className="w-full max-w-[400px] flex flex-col justify-center items-center gap-5 p-8 bg-[#171717] border border-[#292929] rounded-2xl text-center">
        <span className="text-5xl">✅</span>
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-xl font-bold text-white">Email vérifié</h1>
          <p className="text-sm text-[#8c8c8c]">
            Votre adresse email a bien été confirmée.
            Vous pouvez fermer cet onglet.
          </p>
        </div>
        <Link href="/login" className="text-sm text-gold hover:underline">
          Se connecter à votre compte
        </Link>
      </div>
      <p className="text-xs text-[#8c8c8c]">Propulsé par <span className="text-gold">ScanAvis</span></p>
    </div>
  )
}
