'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { OFFRE } from '@/lib/vendeur-commerce'

// Contexte résolu côté serveur (/api/subscription/plan). L'offre est unique
// (40 €/mois, tout compris) : seul le nom du commerce change pour un commerce
// inscrit par un vendeur, qui attend son premier paiement.
type Plan =
  | { kind: 'pending'; businessName: string | null }
  | { kind: 'generic' }
  | { kind: 'active' }

const FAQ_ITEMS = [
  {
    q: 'Puis-je annuler à tout moment ?',
    a: "Oui, sans engagement. Vous résiliez depuis vos paramètres et l'accès reste actif jusqu'à la fin de la période déjà payée.",
  },
  {
    q: "Qu'est-ce qui est inclus dans l'abonnement ?",
    a: "Tout : votre QR code d'avis Google, la collecte illimitée d'avis, le filtrage des retours négatifs en privé et votre tableau de bord de suivi. La carte de fidélité digitale et une plaque NFC sans contact à poser sur le comptoir sont incluses.",
  },
  {
    q: 'Le paiement est-il sécurisé ?',
    a: "Oui. Le paiement est géré par Stripe (chiffrement SSL). Nous ne stockons jamais vos coordonnées bancaires.",
  },
  {
    q: 'Mes données sont-elles protégées ?',
    a: 'Oui. Vos données sont hébergées sur une infrastructure sécurisée, chiffrées en transit et au repos.',
  },
]

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-expanded={open}
      className="w-full text-left bg-[#171717] border border-[#292929] rounded-2xl overflow-hidden cursor-pointer transition-colors duration-200 hover:border-[#3a3a3a]"
    >
      <div className="flex items-center justify-between px-5 py-4 gap-4">
        <span className="text-sm font-medium text-[#e5e5e5]">{q}</span>
        <span
          className="text-gold text-xl leading-none transition-transform duration-200 shrink-0"
          style={{ transform: open ? 'rotate(45deg)' : 'rotate(0deg)' }}
        >
          +
        </span>
      </div>
      {open && (
        <div className="px-5 pb-4">
          <p className="text-sm text-[#8c8c8c] leading-relaxed">{a}</p>
        </div>
      )}
    </button>
  )
}

const Check = () => (
  <span className="mt-0.5 w-5 h-5 rounded-full bg-[#221c10] text-gold flex items-center justify-center shrink-0">
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  </span>
)

// La carte de fidélité est l'argument n°1, en tête de liste.
const PLAN_FEATURES = [
  'Carte de fidélité digitale : vos clients reviennent',
  'Plaque NFC « Avis Google » à poser sur le comptoir',
  'Votre QR code ScanAvis, prêt à poser',
  "Plus d'avis Google, automatiquement",
  'Les retours négatifs captés en privé, jamais publiés',
  'Widget avis et tableau de bord de suivi',
  'Sans engagement, annulable à tout moment',
  'Support prioritaire',
]

function SkeletonCard() {
  return (
    <div className="w-full max-w-sm bg-[#171717] border border-[#292929] rounded-2xl p-5 sm:p-7 flex flex-col gap-6">
      <div className="skeleton h-10 w-2/3" />
      <div className="skeleton h-14 w-1/2" />
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-4 w-full" />)}
      </div>
      <div className="skeleton h-12 w-full" />
    </div>
  )
}

// Abonné actif : rien à choisir, l'offre est unique.
function ActiveCard() {
  return (
    <div className="w-full max-w-sm bg-[#171717] border border-[#292929] rounded-2xl p-5 sm:p-7 flex flex-col items-center gap-4 text-center">
      <span className="w-14 h-14 rounded-full bg-[#0f2e1a] text-[#22c55e] flex items-center justify-center">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-lg font-bold text-white">Abonnement actif</p>
        <p className="text-sm text-[#8c8c8c] leading-relaxed">
          {OFFRE.label} · {OFFRE.prixMensuel} €/mois, carte de fidélité et plaque NFC incluses.
        </p>
      </div>
      <Link href="/businesses" className="w-full min-h-[48px] flex items-center justify-center rounded-xl font-semibold bg-gold text-[#12100e]">
        Accéder à mes commerces
      </Link>
    </div>
  )
}

function PlanCard({
  businessName,
  loading,
  onSubscribe,
}: {
  businessName: string | null
  loading: boolean
  onSubscribe: () => void
}) {

  return (
    <div className="relative w-full max-w-sm flex flex-col gap-6 bg-[#171717] border-2 border-gold rounded-2xl p-5 sm:p-7 animate-pulse-glow">
      <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gold text-[#12100e] text-xs font-bold px-4 py-1 rounded-full tracking-wide">
        ✦ Tout compris
      </span>

      {/* En-tête du plan */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-[#221c10] text-gold flex items-center justify-center shrink-0">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <path d="M14 14h3v3h-3zM21 14v7M17 21h4M17 17v4" />
          </svg>
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-white truncate">{OFFRE.label}</h3>
          <p className="text-xs text-[#8c8c8c] truncate">
            {businessName ? `Pour ${businessName}` : 'Pour votre commerce'}
          </p>
        </div>
      </div>

      {/* Prix */}
      <div className="flex items-end gap-2">
        <span className="text-5xl font-bold text-white leading-none">{OFFRE.prixMensuel}€</span>
        <span className="pb-1 text-[#8c8c8c] text-sm">/mois</span>
      </div>

      <div className="h-px bg-[#292929]" />

      {/* Ce qui est inclus */}
      <ul className="flex flex-col gap-3">
        {PLAN_FEATURES.map((feat) => (
          <li key={feat} className="flex items-start gap-3 text-sm text-[#e5e5e5] leading-snug">
            <Check />
            {feat}
          </li>
        ))}
      </ul>

      {/* CTA */}
      <button
        type="button"
        onClick={onSubscribe}
        disabled={loading}
        className="w-full min-h-[52px] flex items-center justify-center gap-2 rounded-xl bg-gold text-[#12100e] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
      >
        {loading ? (
          <>
            <span className="w-4 h-4 rounded-full border-2 border-[#12100e]/30 border-t-[#12100e] animate-spin" />
            Redirection…
          </>
        ) : (
          'Activer mon abonnement →'
        )}
      </button>
    </div>
  )
}

// Trois gages de confiance, en cartes distinctes avec icônes dédiées.
const TRUST_BADGES = [
  {
    label: 'Paiement sécurisé',
    sub: 'Stripe · SSL',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
  {
    label: 'Sans engagement',
    sub: 'Annulable à tout moment',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
        <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
        <path d="M3 21v-5h5" />
      </svg>
    ),
  },
  {
    label: 'Support réactif',
    sub: 'Réponse sous 24 h',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
        <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-1.5 2-2.5 2.5V13" />
        <path d="M12 16h.01" />
      </svg>
    ),
  },
]

function TrustBadges() {
  return (
    <div className="mx-auto w-full max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-3">
      {TRUST_BADGES.map((b) => (
        <div
          key={b.label}
          className="flex items-center gap-3 bg-[#171717] border border-[#292929] rounded-2xl px-4 py-4 transition-colors duration-200 hover:border-[#3a3a3a]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#221c10] text-gold flex items-center justify-center shrink-0">
            {b.icon}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#e5e5e5] leading-tight">{b.label}</p>
            <p className="text-xs text-[#8c8c8c] leading-tight mt-0.5">{b.sub}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

function SubscriptionContent() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [plan, setPlan] = useState<Plan | null>(null)

  useEffect(() => {
    let cancelled = false
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (cancelled) return
      if (!user) {
        router.push('/login')
        return
      }
      fetch('/api/subscription/plan')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: Plan | null) => {
          if (cancelled || !data) return
          setPlan(data)
        })
        .catch(() => {
          // Repli silencieux : le bouton de paiement reste fonctionnel sans détail.
          if (cancelled) return
          setPlan({ kind: 'generic' })
        })
    })
    return () => {
      cancelled = true
    }
  }, [router])

  const searchParams = useSearchParams()
  const success = searchParams.get('success')
  const cancelled = searchParams.get('cancelled')

  async function handleDecline() {
    setSigningOut(true)
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  async function handleSubscribe() {
    setLoading(true)
    try {
      const res = await fetch('/api/stripe/checkout', { method: 'POST' })
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      } else {
        alert(data.error || 'Erreur lors de la création du paiement')
        setLoading(false)
      }
    } catch {
      alert('Erreur lors de la création du paiement')
      setLoading(false)
    }
  }

  const businessName = plan && plan.kind === 'pending' ? plan.businessName : null

  return (
    <div className="w-full min-h-screen flex flex-col bg-[#0d0d0d] text-[#ededed]">
      {/* Header */}
      <header className="w-full flex flex-row justify-between items-center gap-3 border-b border-[#1a1a1a] px-4 sm:px-6 py-4">
        <Link href="/" className="text-xl font-bold animate-gradient-text">
          ScanAvis
        </Link>
        <button
          type="button"
          onClick={handleDecline}
          disabled={signingOut}
          className="text-xs text-[#8c8c8c] cursor-pointer border border-[#292929] rounded-xl px-3 py-1.5 hover:text-white hover:border-[#3a3a3a] transition-colors disabled:opacity-50"
        >
          {signingOut ? 'Déconnexion…' : 'Non merci, me déconnecter'}
        </button>
      </header>

      {/* Notifications success/cancel */}
      {success && (
        <div className="mx-auto mt-6 max-w-xl w-full px-4 animate-fade-up">
          <div className="flex items-center gap-2 bg-[#0f2e1a] border border-[#1a4a2a] rounded-2xl px-4 py-3 text-sm text-[#22c55e]">
            <span>✓</span> Abonnement activé — bienvenue sur ScanAvis !
          </div>
        </div>
      )}
      {cancelled && (
        <div className="mx-auto mt-6 max-w-xl w-full px-4 animate-fade-up">
          <div className="bg-[#181010] border border-[#3a1a1a] rounded-2xl px-4 py-3 text-sm text-[#ef8a8a]">
            Paiement annulé. Vous pouvez réessayer quand vous voulez.
          </div>
        </div>
      )}

      {/* Hero */}
      <div className="flex flex-col items-center gap-3 pt-10 sm:pt-14 pb-8 px-4 text-center animate-fade-up">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight max-w-xl">
          Activez votre <span className="animate-gradient-text">commerce</span>
        </h1>
        <p className="text-[#8c8c8c] text-base md:text-lg max-w-md leading-relaxed">
          Plus d&apos;avis Google et des clients qui reviennent : carte de fidélité et plaque NFC incluses, {OFFRE.prixMensuel}&nbsp;€ par mois.
        </p>
      </div>

      {/* Carte de l'offre */}
      <div className="flex flex-col items-center gap-6 px-4 pb-12 animate-fade-up stagger-2">
        {plan !== null && plan.kind !== 'active' && (
          <PlanCard businessName={businessName} loading={loading} onSubscribe={handleSubscribe} />
        )}
        {plan?.kind === 'active' && <ActiveCard />}
        {plan === null && <SkeletonCard />}
      </div>

      {/* Trust badges */}
      <div className="px-4 sm:px-6 pb-12 animate-fade-up stagger-3">
        <TrustBadges />
      </div>

      {/* FAQ */}
      <div className="flex flex-col items-center gap-4 px-4 pb-16 w-full max-w-xl mx-auto animate-fade-up stagger-4">
        <h2 className="text-lg font-semibold text-[#e5e5e5] self-start">Questions fréquentes</h2>
        <div className="w-full flex flex-col gap-2">
          {FAQ_ITEMS.map((item) => (
            <FaqItem key={item.q} q={item.q} a={item.a} />
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-auto pb-8 text-center">
        <p className="text-xs text-[#555]">
          Propulsé par <span className="text-gold">ScanAvis</span>
        </p>
      </div>
    </div>
  )
}

export default function SubscriptionPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen bg-[#0d0d0d] flex items-center justify-center">
          <span className="text-[#8c8c8c] text-sm">Chargement…</span>
        </div>
      }
    >
      <SubscriptionContent />
    </Suspense>
  )
}
