'use client'

/**
 * Démo en direct, pensée pour être montrée à un commerçant : à gauche ce que
 * voit SON client (téléphone), à droite ce que LUI reçoit (tableau de bord qui
 * se remplit en direct), et un parcours guidé en 4 étapes :
 *   1. le client note  2. l'avis part au bon endroit  3. il revient (tampon)
 *   4. il est récompensé (coupon montré en caisse, horloge anti-capture).
 * Tout est local : aucune écriture en base.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import {
  SCREEN_STYLES, DEMO_REWARD,
  RateCard, GoogleScreen, FeedbackScreen, FeedbackSentScreen, LoyaltyCard, RewardPopup,
} from './demo-screens'

type Step = 'rate' | 'google' | 'feedback' | 'sent' | 'loyalty' | 'reward' | 'done'

type FeedEvent = { id: number; time: string; tone: 'gold' | 'green' | 'orange'; title: string; detail?: string }

const START_STAMPS = 4

const TRACK = [
  { n: 1, label: 'Le client note' },
  { n: 2, label: "L'avis part au bon endroit" },
  { n: 3, label: 'Il revient' },
  { n: 4, label: 'Il est récompensé' },
] as const

function stepNumber(step: Step): number {
  if (step === 'rate') return 1
  if (step === 'google' || step === 'feedback' || step === 'sent') return 2
  if (step === 'loyalty') return 3
  return 4
}

function nowHM(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/* ─── Petits éléments d'interface ────────────────────────── */
function PrimaryButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap-target min-h-[46px] px-5 rounded-xl bg-gold text-[#12100e] text-sm font-semibold active:scale-[0.98] transition-transform"
    >
      {children}
    </button>
  )
}

function GhostButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap-target min-h-[46px] px-4 rounded-xl border border-[#2e2e2e] text-[#cfcfcf] text-sm hover:border-[#C9973A88] hover:text-white transition-colors"
    >
      {children}
    </button>
  )
}

function Tile({ label, value, flash }: { label: string; value: number; flash: boolean }) {
  return (
    <div className={['rounded-xl border p-3 transition-colors duration-500', flash ? 'border-[rgba(201,151,58,.6)] bg-[#1d1810]' : 'border-[#222222] bg-[#121212]'].join(' ')}>
      <p className="text-[22px] font-bold tabular-nums leading-none">{value}</p>
      <p className="text-[11.5px] text-[#8c8c8c] mt-1.5 leading-tight">{label}</p>
    </div>
  )
}

const TONE: Record<FeedEvent['tone'], string> = { gold: '#C9973A', green: '#22c55e', orange: '#f97316' }

/* ─── Composant principal ────────────────────────────────── */
export default function LiveDemo() {
  const [step, setStep] = useState<Step>('rate')
  const [rating, setRating] = useState(5)
  const [stamps, setStamps] = useState(START_STAMPS)
  const [justStamped, setJustStamped] = useState(true)
  const [cardOpen, setCardOpen] = useState(false)
  const [round, setRound] = useState(0) // remonte la carte d'avis à chaque « nouvelle visite »
  const [stats, setStats] = useState({ scans: 0, google: 0, privateFb: 0, rewards: 0 })
  const [flash, setFlash] = useState<keyof typeof stats | null>(null)
  const [feed, setFeed] = useState<FeedEvent[]>([])
  const eventId = useRef(0)
  const phoneRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 1400)
    return () => clearTimeout(t)
  }, [flash])

  function bump(key: keyof typeof stats) {
    setStats((s) => ({ ...s, [key]: s[key] + 1 }))
    setFlash(key)
  }

  function log(e: Omit<FeedEvent, 'id' | 'time'>) {
    eventId.current += 1
    const id = eventId.current
    setFeed((f) => [{ ...e, id, time: nowHM() }, ...f].slice(0, 6))
  }

  // Sur mobile, ramène le téléphone à l'écran quand l'étape change depuis le panneau.
  function focusPhone() {
    if (window.matchMedia('(min-width: 1024px)').matches) return
    phoneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleRate(r: number) {
    setRating(r)
    bump('scans')
    if (r >= 4) {
      bump('google')
      log({ tone: 'green', title: `Note ${r}★ → client envoyé sur votre fiche Google` })
      setStep('google')
    } else {
      setStep('feedback')
    }
  }

  function handleFeedback(chips: string[], message: string) {
    bump('privateFb')
    log({
      tone: 'orange',
      title: `Retour privé ${rating}★${chips.length ? ` · ${chips.join(', ')}` : ''}`,
      detail: message ? `« ${message} »` : 'Sans commentaire',
    })
    setStep('sent')
  }

  function handleGoogleAnyway() {
    bump('google')
    log({ tone: 'green', title: `Note ${rating}★ · le client a choisi de publier sur Google` })
    setStep('google')
  }

  function retryRating() {
    setRound((r) => r + 1)
    setStep('rate')
    focusPhone()
  }

  function goLoyalty() {
    // « Le lendemain » : nouveau scan → tampon du jour.
    setRound((r) => r + 1)
    setStamps((s) => Math.min(DEMO_REWARD.threshold - 1, s + 1))
    setJustStamped(true)
    setCardOpen(true)
    bump('scans')
    log({ tone: 'gold', title: 'Client fidèle de retour · tampon ajouté', detail: `Carte ${Math.min(DEMO_REWARD.threshold - 1, stamps + 1)}/${DEMO_REWARD.threshold}` })
    setStep('loyalty')
    focusPhone()
  }

  function nextVisit() {
    setStamps(DEMO_REWARD.threshold)
    setJustStamped(true)
    bump('scans')
    log({ tone: 'gold', title: 'Tampon ajouté · palier atteint', detail: `${DEMO_REWARD.label} débloqué` })
    focusPhone()
    setTimeout(() => setStep('reward'), 900)
  }

  function rewardValidated() {
    bump('rewards')
    log({ tone: 'green', title: `Récompense remise : ${DEMO_REWARD.label}`, detail: 'Validée devant vous, impossible de la réutiliser' })
    setStamps(0)
    setJustStamped(false)
    setStep('done')
  }

  function restart() {
    setStep('rate')
    setRating(5)
    setStamps(START_STAMPS)
    setJustStamped(true)
    setCardOpen(false)
    setRound((r) => r + 1)
    setStats({ scans: 0, google: 0, privateFb: 0, rewards: 0 })
    setFeed([])
    focusPhone()
  }

  const current = stepNumber(step)
  const loyaltyStatus =
    step === 'done' ? 'Récompense utilisée · nouvelle carte'
    : stamps >= DEMO_REWARD.threshold ? 'Tampon du jour ajouté · carte complète !'
    : justStamped ? 'Tampon du jour ajouté'
    : 'Votre carte de fidélité'

  /* Texte du panneau de guidage, selon l'étape. */
  const guide: { kicker: string; title: string; body: ReactNode; actions?: ReactNode } = (() => {
    switch (step) {
      case 'rate':
        return {
          kicker: 'Étape 1 · Ce que voit votre client',
          title: 'Il scanne le QR code et note en 2 secondes',
          body: <>Pas d&apos;application, pas de compte. Juste vos étoiles. <b className="text-white">Essayez : mettez une note dans le téléphone</b>, 5★ puis 2★, pour voir la différence.</>,
        }
      case 'google':
        return {
          kicker: 'Étape 2 · Client satisfait',
          title: 'Il est envoyé directement sur votre fiche Google',
          body: <>Au moment où il est content, il n&apos;a plus qu&apos;à écrire. Dans la vraie version, la fenêtre d&apos;avis de <b className="text-white">votre</b> fiche Google s&apos;ouvre automatiquement : plus d&apos;avis 5★, sans rien demander.</>,
          actions: <><PrimaryButton onClick={goLoyalty}>Suite : le client revient →</PrimaryButton><GhostButton onClick={retryRating}>Tester une note basse</GhostButton></>,
        }
      case 'feedback':
        return {
          kicker: 'Étape 2 · Client déçu',
          title: 'Il vous parle à vous, en privé',
          body: <>Plutôt qu&apos;un avis public à chaud, il vous dit ce qui n&apos;a pas été. <b className="text-white">Écrivez un message et envoyez-le</b> : regardez votre tableau de bord. Il garde toujours le choix de publier sur Google.</>,
        }
      case 'sent':
        return {
          kicker: 'Étape 2 · Client déçu',
          title: 'Vous êtes prévenu, vous pouvez réagir',
          body: <>Le retour arrive dans votre tableau de bord et par notification. Vous corrigez le problème <b className="text-white">avant</b> qu&apos;il ne finisse en 1★ sur Google.</>,
          actions: <><PrimaryButton onClick={goLoyalty}>Suite : le client revient →</PrimaryButton><GhostButton onClick={retryRating}>Tester une bonne note</GhostButton></>,
        }
      case 'loyalty':
        return {
          kicker: 'Étape 3 · Le lendemain',
          title: 'Sa carte de fidélité se remplit toute seule',
          body: <>Chaque passage = 1 tampon, en scannant le même QR code. Pas de carte papier à perdre, pas d&apos;appli à installer. Le tampon récompense la <b className="text-white">visite</b>, jamais l&apos;avis.</>,
          actions: stamps < DEMO_REWARD.threshold
            ? <PrimaryButton onClick={nextVisit}>Simuler sa visite suivante →</PrimaryButton>
            : undefined,
        }
      case 'reward':
        return {
          kicker: 'Étape 4 · Le coupon',
          title: 'Il vous montre son coupon en caisse',
          body: <>L&apos;heure défile en direct sur l&apos;écran : <b className="text-white">une capture d&apos;écran ne passe pas</b>. Le client valide devant vous, et le coupon disparaît. Touchez « J&apos;ai reçu ma récompense » dans le téléphone.</>,
        }
      case 'done':
        return {
          kicker: 'Résultat',
          title: 'Plus d’avis Google, moins d’avis négatifs, des clients qui reviennent',
          body: <>Tout ça avec un seul QR code posé sur vos tables ou votre comptoir. Essai gratuit 30 jours, installation en quelques minutes.</>,
          actions: (
            <>
              <Link href="/signup" className="tap-target min-h-[46px] px-5 rounded-xl bg-gold text-[#12100e] text-sm font-semibold inline-flex items-center">
                Essayer 30 jours →
              </Link>
              <GhostButton onClick={restart}>Recommencer la démo</GhostButton>
            </>
          ),
        }
    }
  })()

  const showRateScreen = step === 'rate' || step === 'loyalty' || step === 'reward' || step === 'done'
  const showCard = showRateScreen

  return (
    <>
      <style>{SCREEN_STYLES}</style>
      <div className="min-h-screen bg-[#0d0d0d] px-4 pt-8 pb-32 lg:pt-12">
        <div className="mx-auto w-full max-w-6xl">

          {/* En-tête */}
          <header className="text-center mb-6 lg:mb-10">
            <Link href="/" className="inline-block text-sm text-[#8c8c8c] hover:text-white mb-4">← Scan<span className="text-gold">Avis</span></Link>
            <h1 className="text-[26px] sm:text-4xl font-bold leading-tight">Vivez ScanAvis comme votre client</h1>
            <p className="text-[#8c8c8c] text-sm sm:text-base mt-2 max-w-xl mx-auto">
              D’un côté le téléphone de votre client, de l’autre ce que vous recevez. Tout se passe en direct.
            </p>
          </header>

          {/* Parcours en 4 étapes */}
          <ol className="grid grid-cols-4 gap-1.5 sm:gap-3 mb-6 lg:mb-8 max-w-3xl mx-auto">
            {TRACK.map((t) => {
              const done = t.n < current || step === 'done'
              const active = t.n === current && step !== 'done'
              return (
                <li key={t.n} className="flex flex-col items-center gap-1.5 text-center">
                  <span className="w-full h-1 rounded-full overflow-hidden bg-[#222222]">
                    <span className="block h-full bg-gold transition-all duration-500" style={{ width: done ? '100%' : active ? '50%' : '0%' }} />
                  </span>
                  <span className={['text-[10.5px] sm:text-xs leading-tight', active ? 'text-white font-semibold' : done ? 'text-gold' : 'text-[#666]'].join(' ')}>
                    {t.label}
                  </span>
                </li>
              )
            })}
          </ol>

          <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-6 lg:gap-12 items-start">

            {/* Panneau de guidage — au-dessus du téléphone sur mobile */}
            <aside className="min-w-0 lg:order-2 flex flex-col gap-6">
              <div key={step} className="demo-rise rounded-2xl border border-[#222222] bg-[#141414] p-5 sm:p-6">
                <p className="text-[11px] tracking-[0.16em] uppercase text-gold font-semibold">{guide.kicker}</p>
                <h2 className="text-xl sm:text-2xl font-bold mt-2 leading-snug">{guide.title}</h2>
                <p className="text-sm sm:text-[15px] text-[#a3a3a3] mt-3 leading-relaxed">{guide.body}</p>
                {(step === 'loyalty' || step === 'reward') && (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] text-[#e9d7b4] bg-[#1d1810] border border-[rgba(201,151,58,.25)] rounded-full px-3 py-1">
                    Carte de fidélité incluse dans l&apos;offre Premium
                  </p>
                )}
                {guide.actions && <div className="flex flex-wrap gap-2.5 mt-5">{guide.actions}</div>}
              </div>

              {/* Tableau de bord du commerçant — sous le téléphone sur mobile */}
              <section className="hidden lg:block">
                <MerchantPanel stats={stats} flash={flash} feed={feed} />
              </section>
            </aside>

            {/* Téléphone du client */}
            <div ref={phoneRef} className="min-w-0 lg:order-1 scroll-mt-4 flex flex-col items-center gap-3">
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#666] font-semibold">Le téléphone de votre client</p>
              <div className="relative w-full max-w-[400px] lg:w-[380px] lg:h-[760px] rounded-[28px] lg:rounded-[46px] border border-[#262626] lg:border-[10px] lg:border-[#1c1c1c] overflow-hidden shadow-[0_40px_80px_-40px_rgba(201,151,58,.25)]">
                <div className="demo-screen-bg relative h-full min-h-[600px] overflow-y-auto px-4 pt-8 pb-8 flex flex-col items-center gap-4">
                  <span aria-hidden className="hidden lg:block absolute top-2.5 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full bg-[#1c1c1c]" />

                  {(step === 'loyalty' || step === 'reward' || step === 'done') && (
                    <p className="demo-rise text-[11px] text-[#8c8c8c] bg-[#171717] border border-[#262626] rounded-full px-3 py-1 mt-2">
                      Le lendemain, il scanne à nouveau
                    </p>
                  )}

                  <div className="w-full mt-auto flex flex-col gap-4">
                    {showRateScreen && <RateCard key={round} onSubmit={handleRate} highlight={step === 'rate'} disabled={step !== 'rate'} />}
                    {step === 'google' && <GoogleScreen rating={rating} />}
                    {step === 'feedback' && <FeedbackScreen rating={rating} onSend={handleFeedback} onGoogle={handleGoogleAnyway} />}
                    {step === 'sent' && <FeedbackSentScreen />}
                    {showCard && (
                      <LoyaltyCard
                        stamps={stamps}
                        justStamped={justStamped}
                        open={cardOpen}
                        onToggle={() => setCardOpen((o) => !o)}
                        status={loyaltyStatus}
                        highlight={step === 'loyalty'}
                      />
                    )}
                  </div>

                  <p className="mb-auto text-xs text-[#8c8c8c] text-center">
                    Propulsé par <span className="text-gold">ScanAvis</span>
                  </p>
                </div>

                {step === 'reward' && <RewardPopup onValidated={rewardValidated} />}
              </div>
            </div>
          </div>

          <section className="lg:hidden mt-6">
            <MerchantPanel stats={stats} flash={flash} feed={feed} />
          </section>
        </div>
      </div>
    </>
  )
}

/* ─── « Votre tableau de bord » (côté commerçant) ────────── */
function MerchantPanel({
  stats, flash, feed,
}: {
  stats: { scans: number; google: number; privateFb: number; rewards: number }
  flash: string | null
  feed: FeedEvent[]
}) {
  return (
    <div className="rounded-2xl border border-[#222222] bg-[#141414] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-[11px] tracking-[0.16em] uppercase text-[#8c8c8c] font-semibold">De votre côté</p>
          <h2 className="text-lg font-bold mt-1">Votre tableau de bord</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#8c8c8c]">
          <span className="loy-blink w-2 h-2 rounded-full bg-[#49d17a]" /> en direct
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <Tile label="Scans" value={stats.scans} flash={flash === 'scans'} />
        <Tile label="Envoyés sur Google" value={stats.google} flash={flash === 'google'} />
        <Tile label="Retours privés" value={stats.privateFb} flash={flash === 'privateFb'} />
        <Tile label="Récompenses remises" value={stats.rewards} flash={flash === 'rewards'} />
      </div>

      <div className="mt-5">
        <p className="text-[12px] text-[#8c8c8c] mb-2.5">Activité</p>
        {feed.length === 0 ? (
          <p className="text-[13px] text-[#555] border border-dashed border-[#262626] rounded-xl px-4 py-5 text-center">
            Notez dans le téléphone : l&apos;activité apparaîtra ici.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {feed.map((e, i) => (
              <li
                key={e.id}
                className={['demo-rise flex gap-3 rounded-xl border px-3.5 py-3', i === 0 ? 'border-[#2e2e2e] bg-[#181818]' : 'border-[#1f1f1f] bg-[#121212] opacity-70'].join(' ')}
              >
                <span className="mt-1.5 w-2 h-2 shrink-0 rounded-full" style={{ background: TONE[e.tone] }} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] text-white leading-snug">{e.title}</span>
                  {e.detail && <span className="block text-[12px] text-[#8c8c8c] mt-0.5 break-words">{e.detail}</span>}
                </span>
                <span className="text-[11px] text-[#666] tabular-nums">{e.time}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
