'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { INPUT_LIMITS } from '@/lib/security'
import { TermsNotice } from '@/components/terms-notice'

const TRUST = ['30 jours offerts', 'Aucun prélèvement', 'Sans engagement']

// Code parrain accepté : alphanum + tiret/underscore, court.
const REF_CODE_RE = /^[A-Za-z0-9_-]{1,64}$/
const REF_COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 jours

export default function ActivationPage() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Code de parrainage / recommandation (commerçant parrain OU vendeur) :
  // pré-rempli depuis ?ref, modifiable, gardé en cookie jusqu'à la création du
  // commerce (onboarding), où il est résolu et attaché côté serveur. Un code
  // invalide ne bloque jamais.
  const [refCode, setRefCode] = useState('')
  const [recommandePar, setRecommandePar] = useState<string | null>(null)
  const resolveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function writeRefCookie(value: string) {
    if (value && REF_CODE_RE.test(value)) {
      document.cookie = `scanavis_ref=${encodeURIComponent(value)}; path=/; max-age=${REF_COOKIE_MAX_AGE}; SameSite=Lax`
    } else {
      document.cookie = 'scanavis_ref=; path=/; max-age=0; SameSite=Lax'
    }
  }

  async function resolveRecommandePar(value: string) {
    if (!value || !REF_CODE_RE.test(value)) {
      setRecommandePar(null)
      return
    }
    try {
      const res = await fetch(`/api/referral/resolve?code=${encodeURIComponent(value)}`)
      const data = await res.json().catch(() => ({}))
      setRecommandePar(res.ok && data.found ? (data.label || 'un commerçant ScanAvis') : null)
    } catch {
      setRecommandePar(null)
    }
  }

  function handleRefChange(value: string) {
    const trimmed = value.trim()
    setRefCode(trimmed)
    writeRefCookie(trimmed)
    if (resolveTimer.current) clearTimeout(resolveTimer.current)
    resolveTimer.current = setTimeout(() => resolveRecommandePar(trimmed), 350)
  }

  // Capture initiale d'un éventuel ?ref=CODE : pré-remplit le champ, dépose le
  // cookie et affiche le nom du parrain (commerce ou vendeur).
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref')?.trim()
    if (ref && REF_CODE_RE.test(ref)) {
      setRefCode(ref)
      writeRefCookie(ref)
      resolveRecommandePar(ref)
    }
  }, [])

  async function handleActivate() {
    setError(null)

    const mail = email.trim()
    if (!mail || !password) return
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/activation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error ?? 'Une erreur est survenue.')

      // Le compte est créé et confirmé côté serveur : on ouvre la session avec
      // le mot de passe choisi, puis on passe par la capture de carte
      // (/payment-setup), qui redirige elle-même vers /onboarding une fois la
      // carte enregistrée (ou immédiatement si déjà vérifiée).
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: mail,
        password,
      })
      if (signInError) {
        // Compte créé mais connexion auto impossible : on renvoie vers le login.
        router.replace('/login?activated=true')
        return
      }

      router.replace('/payment-setup')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Une erreur est survenue.')
      setLoading(false)
    }
  }

  const canSubmit = !!email.trim() && !!password && !loading

  return (
    <div className="w-full min-h-screen flex flex-col justify-center items-center gap-6 px-4 py-10">
      {/* Accès au site : le QR des cartes de visite arrive ici. */}
      <Link
        href="/"
        className="group w-full max-w-md min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#171717] border border-[#292929] text-sm text-[#e5e5e5] transition-colors hover:border-gold/50 active:scale-[0.98]"
      >
        <span>
          Découvrir <span className="text-gold font-semibold">ScanAvis</span>
        </span>
        <span className="flex items-center gap-1.5 text-xs text-[#8c8c8c] group-hover:text-gold transition-colors">
          Voir le site
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </span>
      </Link>

      {/* Carte */}
      <div className="w-full max-w-md flex flex-col gap-6 p-6 md:p-7 bg-[#171717] border border-[#292929] rounded-2xl shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)] animate-scale-in">
        {/* En-tête */}
        <div className="flex flex-col gap-2 text-center">
          <h1 className="text-2xl md:text-[28px] font-bold text-white leading-tight">
            Activez votre <span className="animate-gradient-text">espace</span>
          </h1>
          <p className="text-sm text-[#c7c7c7]">
            Créez votre compte en 30 secondes. Aucun prélèvement pendant l’essai.
          </p>
        </div>

        {/* Réassurance */}
        <div className="grid grid-cols-3 gap-2">
          {TRUST.map((label) => (
            <div
              key={label}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-[#1d1d1d] border border-[#292929] px-2 py-3 text-center"
            >
              <span className="grid place-items-center h-6 w-6 rounded-full bg-[#C9973A]/10 text-gold">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </span>
              <span className="text-[11px] leading-tight text-[#c7c7c7]">{label}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="w-full rounded-xl bg-[#181010] border border-[#2e1515] p-3">
            <p className="text-sm font-medium text-[#ef4343]">{error}</p>
          </div>
        )}

        <div className="w-full flex flex-col gap-4">
          {/* Code de parrainage (commerçant) ou de recommandation (vendeur) */}
          <div className="w-full flex flex-col gap-2">
            <label className="text-xs text-[#8c8c8c]">Code de parrainage (optionnel)</label>
            <input
              type="text"
              value={refCode}
              onChange={(e) => handleRefChange(e.target.value)}
              placeholder="Ex : ABC123"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={64}
              className="w-full min-h-[46px] bg-[#292929] px-4 py-3 rounded-xl text-sm tracking-[0.14em] text-[#e5e5e5] placeholder:text-[#5c5c5c] placeholder:tracking-normal border border-transparent focus:outline-none focus:border-gold/60 focus:ring-1 focus:ring-gold/40 transition-all"
            />
            {recommandePar && (
              <div className="flex items-center gap-2 rounded-xl bg-[#221c10] border border-[#3a2f18] px-3 py-2">
                <span className="grid place-items-center h-5 w-5 rounded-full bg-gold/15 text-gold shrink-0">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
                <span className="text-xs text-gold">
                  Vous avez été recommandé par <strong className="font-semibold">{recommandePar}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Email */}
          <div className="w-full flex flex-col gap-2">
            <label className="text-xs text-[#8c8c8c]">Email</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5c5c5c]">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-10 6L2 7" />
                </svg>
              </span>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && canSubmit) handleActivate() }}
                placeholder="vous@commerce.fr"
                maxLength={INPUT_LIMITS.email}
                className="w-full min-h-[46px] bg-[#292929] pl-11 pr-4 py-3 rounded-xl text-sm text-[#e5e5e5] placeholder:text-[#5c5c5c] border border-transparent focus:outline-none focus:border-gold/60 focus:ring-1 focus:ring-gold/40 transition-all"
              />
            </div>
          </div>

          {/* Mot de passe */}
          <div className="w-full flex flex-col gap-2">
            <label className="text-xs text-[#8c8c8c]">Mot de passe</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5c5c5c]">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && canSubmit) handleActivate() }}
                placeholder="Au moins 6 caractères"
                maxLength={200}
                className="w-full min-h-[46px] bg-[#292929] pl-11 pr-11 py-3 rounded-xl text-sm text-[#e5e5e5] placeholder:text-[#5c5c5c] border border-transparent focus:outline-none focus:border-gold/60 focus:ring-1 focus:ring-gold/40 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center h-8 w-8 rounded-lg text-[#8c8c8c] hover:text-[#e5e5e5] hover:bg-white/5 transition-colors"
              >
                {showPassword ? (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 10 8 10 8a13.2 13.2 0 0 1-1.7 2.7M6.6 6.6A13.3 13.3 0 0 0 2 12s3 8 10 8a9 9 0 0 0 5.4-1.6" />
                    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                    <path d="M2 2l20 20" />
                  </svg>
                ) : (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3-8 10-8 10 8 10 8-3 8-10 8-10-8-10-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
            <p className="text-xs text-[#5c5c5c]">Vous choisissez votre mot de passe.</p>
          </div>

          <button
            type="button"
            onClick={handleActivate}
            disabled={!canSubmit}
            className="group w-full min-h-[50px] flex justify-center items-center gap-2 bg-gold text-[#12100e] font-semibold rounded-2xl py-3 cursor-pointer transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              'Activation…'
            ) : (
              <>
                Démarrer mon mois offert
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </>
            )}
          </button>
          <TermsNotice />
        </div>

        <p className="text-center text-sm text-[#8c8c8c]">
          Déjà un compte ? <Link href="/login" className="text-gold hover:underline">Se connecter</Link>
        </p>
      </div>

      <p className="text-xs text-[#8c8c8c]">Propulsé par <Link href="/" className="text-gold hover:underline">ScanAvis</Link></p>
    </div>
  )
}
