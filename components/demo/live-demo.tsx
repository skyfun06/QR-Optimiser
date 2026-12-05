'use client'

/**
 * Démo en direct, volontairement minimale : un téléphone, une phrase
 * d'explication au-dessus, un bouton en dessous. Parcours :
 *   note → Google (content) ou message privé (déçu) → tampon → coupon.
 * Tout est local : aucune écriture en base.
 */
import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import {
  SCREEN_STYLES, DEMO_REWARD,
  RateCard, GoogleScreen, FeedbackScreen, FeedbackSentScreen, LoyaltyCard, RewardPopup,
} from './demo-screens'

type Step = 'rate' | 'google' | 'feedback' | 'sent' | 'loyalty' | 'reward' | 'done'

const START_STAMPS = 4

const CAPTIONS: Record<Step, string> = {
  rate: 'Votre client scanne le QR code et donne une note.',
  google: 'Il est content : il est envoyé sur votre page Google.',
  feedback: 'Il est déçu : il vous écrit en privé.',
  sent: 'Vous recevez son message. Rien n’est public.',
  loyalty: 'À chaque visite, il gagne un tampon.',
  reward: 'Carte pleine : il vous montre son coupon.',
  done: 'C’est tout. Un seul QR code suffit.',
}

function progress(step: Step): number {
  if (step === 'rate') return 1
  if (step === 'google' || step === 'feedback' || step === 'sent') return 2
  if (step === 'loyalty') return 3
  return 4
}

function MainButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap-target min-h-[48px] px-6 rounded-xl bg-gold text-[#12100e] text-sm font-semibold active:scale-[0.98] transition-transform"
    >
      {children}
    </button>
  )
}

function TextLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="tap-target text-sm text-[#8c8c8c] underline underline-offset-4 hover:text-white">
      {children}
    </button>
  )
}

export default function LiveDemo() {
  const [step, setStep] = useState<Step>('rate')
  const [rating, setRating] = useState(5)
  const [message, setMessage] = useState('')
  const [stamps, setStamps] = useState(START_STAMPS)
  const [round, setRound] = useState(0) // remonte la carte d'avis pour une nouvelle note

  function handleRate(r: number) {
    setRating(r)
    setStep(r >= 4 ? 'google' : 'feedback')
  }

  function retry() {
    setRound((n) => n + 1)
    setStep('rate')
  }

  function goLoyalty() {
    setStamps(DEMO_REWARD.threshold - 1)
    setStep('loyalty')
  }

  function nextVisit() {
    setStamps(DEMO_REWARD.threshold)
    setTimeout(() => setStep('reward'), 900)
  }

  function restart() {
    setStamps(START_STAMPS)
    setMessage('')
    setRound((n) => n + 1)
    setStep('rate')
  }

  const current = progress(step)
  const loyaltyView = step === 'loyalty' || step === 'reward' || step === 'done'

  return (
    <>
      <style>{SCREEN_STYLES}</style>
      <div className="min-h-screen bg-[#0d0d0d] px-4 pt-8 pb-16 lg:pt-12">
        <div className="mx-auto w-full max-w-[420px] flex flex-col items-center gap-5">

          <Link href="/" className="text-sm text-[#8c8c8c] hover:text-white">← Scan<span className="text-gold">Avis</span></Link>

          {/* Progression : 4 traits, sans texte */}
          <div className="flex gap-1.5" aria-label={`Étape ${current} sur 4`}>
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={['h-1 w-10 rounded-full transition-colors duration-500', n <= current ? 'bg-gold' : 'bg-[#2a2a2a]'].join(' ')} />
            ))}
          </div>

          {/* Une seule phrase d'explication */}
          <h1 key={step} className="demo-rise text-[22px] sm:text-2xl font-bold text-center leading-snug min-h-[2.75em] flex items-center">
            {CAPTIONS[step]}
          </h1>

          {/* Téléphone du client */}
          <div className="relative w-full lg:w-[360px] lg:h-[680px] rounded-[28px] lg:rounded-[44px] border border-[#262626] lg:border-[10px] lg:border-[#1c1c1c] overflow-hidden">
            <div className="demo-screen-bg relative h-full min-h-[440px] overflow-y-auto px-4 py-8 flex flex-col items-center justify-center gap-4">
              {step === 'rate' && <RateCard key={round} onSubmit={handleRate} highlight />}
              {step === 'google' && <GoogleScreen rating={rating} />}
              {step === 'feedback' && (
                <FeedbackScreen
                  rating={rating}
                  onSend={(_, msg) => { setMessage(msg); setStep('sent') }}
                  onGoogle={() => setStep('google')}
                />
              )}
              {step === 'sent' && <FeedbackSentScreen />}
              {loyaltyView && (
                <LoyaltyCard
                  stamps={step === 'done' ? 0 : stamps}
                  justStamped={step !== 'done'}
                  open
                  status={step === 'done' ? 'Coupon utilisé · nouvelle carte' : 'Tampon du jour ajouté'}
                  highlight={false}
                />
              )}
              <p className="text-xs text-[#8c8c8c]">Propulsé par <span className="text-gold">ScanAvis</span></p>
            </div>
            {step === 'reward' && <RewardPopup onValidated={() => setStep('done')} />}
          </div>

          {/* Ce que reçoit le commerçant, uniquement pour le message privé */}
          {step === 'sent' && (
            <div className="demo-rise w-full rounded-2xl border border-[rgba(201,151,58,.35)] bg-[#17140e] p-4">
              <p className="text-[12px] text-gold font-semibold">Vous recevez</p>
              <p className="text-sm text-white mt-1">
                Nouveau retour {rating}★ : {message ? `« ${message} »` : 'sans commentaire'}
              </p>
            </div>
          )}

          {/* Une action principale, au plus un lien secondaire */}
          <div className="flex flex-col items-center gap-3 min-h-[48px]">
            {(step === 'google' || step === 'sent') && <MainButton onClick={goLoyalty}>Continuer →</MainButton>}
            {step === 'google' && <TextLink onClick={retry}>Essayer avec une mauvaise note</TextLink>}
            {step === 'sent' && <TextLink onClick={retry}>Essayer avec une bonne note</TextLink>}
            {step === 'loyalty' && stamps < DEMO_REWARD.threshold && <MainButton onClick={nextVisit}>Visite suivante →</MainButton>}
            {step === 'done' && (
              <>
                <Link href="/signup" className="tap-target min-h-[48px] px-6 rounded-xl bg-gold text-[#12100e] text-sm font-semibold inline-flex items-center">
                  Essayer 30 jours gratuitement →
                </Link>
                <TextLink onClick={restart}>Recommencer</TextLink>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
