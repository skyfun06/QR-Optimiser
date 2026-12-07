'use client'

/**
 * Démo en direct, deux mises en page distinctes (CSS, pas de détection JS pour
 * éviter tout flash au chargement) :
 *  - PC (lg+) : un seul écran sans scroll. À gauche la phrase de l'étape, le
 *    bouton et les 4 étapes ; à droite un vrai téléphone, et la notification
 *    que reçoit le commerçant qui sort à côté.
 *  - Téléphone : le visiteur EST le client. La page client occupe l'écran, une
 *    fine barre de guidage en haut, le bouton collé en bas, et les notifications
 *    du commerçant descendent du haut comme de vraies notifications.
 * Tout est local : aucune écriture en base.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import {
  SCREEN_STYLES, DEMO_REWARD,
  RateCard, GoogleScreen, FeedbackScreen, FeedbackSentScreen, LoyaltyCard, RewardPopup,
} from './demo-screens'

type Step = 'rate' | 'google' | 'feedback' | 'sent' | 'loyalty' | 'reward' | 'done'
type Notif = { id: number; title: string; body: string }

const START_STAMPS = 4

const COPY: Record<Step, { title: string; sub: string }> = {
  rate:     { title: 'Votre client scanne le QR code sur la table.', sub: 'Il note en deux secondes, sans appli. À vous : choisissez une note.' },
  google:   { title: 'Content, il part sur votre fiche Google.', sub: 'Il n’a plus qu’à écrire son avis.' },
  feedback: { title: 'Déçu, il vous écrit d’abord en privé.', sub: 'Écrivez-lui un message, puis envoyez.' },
  sent:     { title: 'Son message arrive chez vous, pas sur Google.', sub: 'Vous pouvez réagir avant qu’il ne soit trop tard.' },
  loyalty:  { title: 'Le lendemain, il revient : un tampon de plus.', sub: 'Il scanne le même QR code. Pas de carte papier.' },
  reward:   { title: 'Sa carte est pleine, il vous montre son coupon.', sub: 'L’heure défile en direct : une capture d’écran ne marche pas.' },
  done:     { title: 'Voilà ce qui vient de se passer.', sub: 'Tout ça avec un seul QR code posé sur vos tables.' },
}

const STEPS = ['Il note', 'Son avis va au bon endroit', 'Il revient', 'Il est récompensé']

function stepIndex(step: Step): number {
  if (step === 'rate') return 0
  if (step === 'google' || step === 'feedback' || step === 'sent') return 1
  if (step === 'loyalty') return 2
  return 3
}

function nowHM(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const LAYOUT_STYLES = `
  @keyframes notifIn { from { opacity: 0; transform: translateX(-24px) scale(.96); } to { opacity: 1; transform: none; } }
  .notif-in { animation: notifIn .5s cubic-bezier(.22,1,.36,1) both; }
  @keyframes notifDrop { 0% { opacity: 0; transform: translateY(-110%); } 10%, 88% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-110%); } }
  .notif-drop { animation: notifDrop 4.6s cubic-bezier(.22,1,.36,1) both; }
  @media (prefers-reduced-motion: reduce) { .notif-in, .notif-drop { animation: none !important; } }
`

/* ─── Notification « reçue par le commerçant » ───────────── */
function NotificationCard({ notif, caption }: { notif: Notif; caption?: string }) {
  return (
    <div className="w-full rounded-[18px] border border-white/10 bg-[#1f1f22] p-3.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,.9)]">
      {caption && <p className="text-[11.5px] text-gold mb-2">{caption}</p>}
      <div className="flex items-center gap-2 text-[12px] text-[#a1a1a6]">
        <span className="w-5 h-5 rounded-[6px] bg-gold text-[#12100e] grid place-items-center text-[11px] font-bold">S</span>
        <span className="font-medium text-[#d4d4d8]">ScanAvis</span>
        <span className="ml-auto">maintenant</span>
      </div>
      <p className="text-[14px] font-semibold text-white mt-2 leading-snug">{notif.title}</p>
      <p className="text-[13px] text-[#c7c7cc] mt-0.5 leading-snug break-words">{notif.body}</p>
    </div>
  )
}

/* ─── Barre d'état + barre d'adresse du téléphone (PC) ───── */
function PhoneChrome({ google = false }: { google?: boolean }) {
  // Heure lue après le montage : pas d'écart d'hydratation avec le rendu serveur.
  const [time, setTime] = useState('')
  useEffect(() => {
    const tick = () => setTime(nowHM())
    tick()
    const id = setInterval(tick, 20000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className={`shrink-0 transition-colors duration-300 ${google ? 'bg-white text-[#202124]' : 'bg-[#0d0d0d] text-white'}`}>
      <div className="relative h-11 flex items-center justify-between px-7 text-[13px] font-semibold">
        <span className="tabular-nums">{time}</span>
        <span aria-hidden className="absolute left-1/2 top-2.5 -translate-x-1/2 w-[92px] h-[26px] rounded-full bg-black" />
        <span className="flex items-center gap-1.5" aria-hidden>
          <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
          <svg width="24" height="12" viewBox="0 0 24 12" fill="none"><rect x=".5" y=".5" width="20" height="11" rx="3" stroke="currentColor" opacity=".5" /><rect x="2" y="2" width="15" height="8" rx="1.6" fill="currentColor" /><rect x="21.5" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".5" /></svg>
        </span>
      </div>
      <div className={`mx-4 mb-2 h-8 rounded-[10px] flex items-center justify-center gap-1.5 text-[12px] ${google ? 'bg-[#f1f3f4] text-[#5f6368]' : 'bg-[#1c1c1e] text-[#a1a1a6]'}`}>
        <svg width="10" height="12" viewBox="0 0 10 12" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1" y="5" width="8" height="6" rx="1.5" /><path d="M3 5V3.5a2 2 0 0 1 4 0V5" /></svg>
        {google ? 'google.com/maps' : 'scanavis.fr/avis/le-provencal'}
      </div>
    </div>
  )
}

/* ─── Composant principal ────────────────────────────────── */
export default function LiveDemo() {
  const [step, setStep] = useState<Step>('rate')
  const [rating, setRating] = useState(5)
  const [stamps, setStamps] = useState(START_STAMPS)
  const [round, setRound] = useState(0) // remonte la carte d'avis pour une nouvelle note
  const [notif, setNotif] = useState<Notif | null>(null)
  const [mobileNotifVisible, setMobileNotifVisible] = useState(false)
  // Saut dans le temps (« Le lendemain ») affiché dans l'écran du client.
  const [interlude, setInterlude] = useState<{ title: string; sub: string } | null>(null)
  // Ce que le visiteur a réellement fait, pour le récapitulatif final.
  const [outcomes, setOutcomes] = useState({ google: false, privateFb: false })
  const notifId = useRef(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function later(fn: () => void, ms: number) {
    timers.current.push(setTimeout(fn, ms))
  }

  function notify(title: string, body: string) {
    notifId.current += 1
    setNotif({ id: notifId.current, title, body })
    // Téléphone : la notification descend après un court délai, le temps de
    // lire la phrase de l'étape qu'elle recouvre.
    setMobileNotifVisible(false)
    later(() => setMobileNotifVisible(true), 1100)
    later(() => setMobileNotifVisible(false), 1100 + 4600)
  }

  function go(next: Step) {
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleRate(r: number) {
    setRating(r)
    if (r >= 4) {
      notify('Un client part sur votre fiche Google', `Il vient de mettre ${r} étoiles.`)
      setOutcomes((o) => ({ ...o, google: true }))
      go('google')
    } else {
      setNotif(null)
      go('feedback')
    }
  }

  function handleFeedback(chips: string[], message: string) {
    const body = message ? `« ${message} »` : chips.length ? chips.join(', ') : 'Sans commentaire.'
    notify(`Nouveau retour privé, ${rating} étoile${rating > 1 ? 's' : ''}`, body)
    setOutcomes((o) => ({ ...o, privateFb: true }))
    go('sent')
  }

  function handleGoogleAnyway() {
    notify('Un client part sur votre fiche Google', `Il a mis ${rating} étoile${rating > 1 ? 's' : ''} et choisi de publier.`)
    setOutcomes((o) => ({ ...o, google: true }))
    go('google')
  }

  function retry() {
    setNotif(null)
    setRound((n) => n + 1)
    go('rate')
  }

  function goLoyalty() {
    setNotif(null)
    setInterlude({ title: 'Le lendemain', sub: 'Il repasse et scanne le même QR code.' })
    go('loyalty')
    later(() => {
      setInterlude(null)
      setStamps(DEMO_REWARD.threshold - 1)
      notify('Un client fidèle est de retour', `${DEMO_REWARD.threshold - 1}e passage sur ${DEMO_REWARD.threshold}.`)
    }, 1600)
  }

  function nextVisit() {
    setNotif(null)
    setStamps(DEMO_REWARD.threshold) // masque le bouton pendant la transition
    setInterlude({ title: 'Quelques jours plus tard', sub: 'Encore un passage, encore un tampon.' })
    later(() => setInterlude(null), 1500)
    later(() => go('reward'), 1500 + 1000)
  }

  function rewardValidated() {
    notify('Coupon utilisé', `${DEMO_REWARD.label}, validé à ${nowHM()}.`)
    go('done')
  }

  function restart() {
    setNotif(null)
    setInterlude(null)
    setOutcomes({ google: false, privateFb: false })
    setStamps(START_STAMPS)
    setRound((n) => n + 1)
    go('rate')
  }

  const copy = COPY[step]
  const current = stepIndex(step)
  const nextVisitPending = step === 'loyalty' && (stamps >= DEMO_REWARD.threshold || interlude !== null)

  /* Action principale de l'étape (et au plus un lien secondaire). Décrites par
     un identifiant, résolu au clic (le compilateur React interdit de stocker
     dans le rendu des fonctions qui touchent aux refs). */
  type ActionKind = 'continue' | 'visit' | 'retry' | 'restart'
  function run(kind: ActionKind) {
    if (kind === 'continue') goLoyalty()
    else if (kind === 'visit') nextVisit()
    else if (kind === 'retry') retry()
    else restart()
  }
  const action: { label: string; kind?: ActionKind; href?: string } | null =
    (step === 'google' || step === 'sent') && !interlude ? { label: 'Continuer', kind: 'continue' }
    : step === 'loyalty' && !nextVisitPending ? { label: 'Simuler la visite suivante', kind: 'visit' }
    : step === 'done' ? { label: 'Essayer gratuitement 30 jours', href: '/signup' }
    : null
  const secondary: { label: string; kind: ActionKind } | null =
    step === 'google' ? { label: 'Essayer avec une mauvaise note', kind: 'retry' }
    : step === 'sent' ? { label: 'Essayer avec une bonne note', kind: 'retry' }
    : step === 'done' ? { label: 'Recommencer', kind: 'restart' }
    : null

  const actionClass = 'tap-target inline-flex items-center justify-center min-h-[50px] px-7 rounded-2xl bg-gold text-[#12100e] text-[15px] font-semibold active:scale-[0.98] transition-transform'
  const actionEl = action === null ? null : action.href
    ? <Link href={action.href} className={actionClass}>{action.label}</Link>
    : <button type="button" onClick={() => action.kind && run(action.kind)} className={actionClass}>{action.label}</button>
  const secondaryEl = secondary === null ? null : (
    <button type="button" onClick={() => run(secondary.kind)} className="tap-target text-[14px] text-[#9a9a9a] underline underline-offset-4 decoration-[#444] hover:text-white">
      {secondary.label}
    </button>
  )
  const hasActions = action !== null || secondary !== null

  /* Contenu de l'écran du client, partagé par les deux mises en page. */
  const loyaltyView = step === 'loyalty' || step === 'reward' || step === 'done'
  const recap = [
    outcomes.google && 'Un client content envoyé sur votre fiche Google',
    outcomes.privateFb && 'Une critique reçue en privé, pas sur Google',
    'Un client revenu, récompensé, et qui reviendra',
  ].filter((x): x is string => Boolean(x))
  const onGoogle = step === 'google' && !interlude
  const clientScreen: ReactNode = interlude ? (
    <div key={interlude.title} className="demo-rise w-full flex flex-col items-center text-center gap-3 py-10">
      <span className="w-16 h-16 rounded-full grid place-items-center text-gold" style={{ background: '#1d1810', border: '1px solid rgba(201,151,58,.3)' }}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      </span>
      <p className="text-[26px] font-bold text-white">{interlude.title}</p>
      <p className="text-[14px] text-[#9a9a9a] max-w-[240px]">{interlude.sub}</p>
    </div>
  ) : (
    <div className="w-full flex flex-col gap-4">
      {(step === 'rate' || loyaltyView) && (
        <RateCard key={round} onSubmit={handleRate} highlight={step === 'rate'} disabled={step !== 'rate'} />
      )}
      {step === 'google' && <GoogleScreen rating={rating} />}
      {step === 'feedback' && <FeedbackScreen rating={rating} onSend={handleFeedback} onGoogle={handleGoogleAnyway} />}
      {step === 'sent' && <FeedbackSentScreen />}
      {loyaltyView && (
        <LoyaltyCard
          stamps={step === 'done' ? 0 : stamps}
          justStamped={step !== 'done'}
          open
          status={step === 'done' ? 'Coupon utilisé, nouvelle carte' : 'Tampon du jour ajouté'}
          highlight={step === 'loyalty'}
        />
      )}
      {!onGoogle && <p className="text-xs text-[#8c8c8c] text-center">Propulsé par <span className="text-gold">ScanAvis</span></p>}
    </div>
  )

  const recapList = (
    <ul className="flex flex-col gap-3">
      {recap.map((line, i) => (
        <li key={line} className="demo-rise flex items-start gap-3" style={{ animationDelay: `${i * 140}ms` }}>
          <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-gold text-[#12100e] grid place-items-center">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          </span>
          <span className="text-[16px] text-white leading-snug">{line}</span>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <style>{SCREEN_STYLES + LAYOUT_STYLES}</style>

      {/* ═══════════ PC ═══════════ */}
      <div className="hidden lg:flex h-screen min-h-[760px] flex-col bg-[#0d0d0d] px-10 xl:px-16">
        <header className="flex items-center justify-between h-20 shrink-0">
          <Link href="/" className="text-[15px] font-semibold text-white">Scan<span className="text-gold">Avis</span></Link>
          <Link href="/signup" className="text-sm text-[#cfcfcf] rounded-xl px-4 py-2 border border-white/10 hover:border-[#C9973A99] hover:text-white transition-colors">
            Essayer gratuitement
          </Link>
        </header>

        <main className="flex-1 min-h-0 mx-auto w-full max-w-7xl grid grid-cols-[minmax(0,1fr)_auto] items-center gap-12 xl:gap-16 pb-8">
          {/* Récit */}
          <section className="max-w-[520px]">
            <h1 key={`t-${step}`} className="demo-rise text-[44px] xl:text-[52px] font-bold leading-[1.05] tracking-[-0.02em] text-white">
              {copy.title}
            </h1>
            <p key={`s-${step}`} className="demo-rise text-[18px] text-[#a3a3a3] mt-5 leading-relaxed">{copy.sub}</p>
            <div className="flex items-center gap-6 mt-9 min-h-[50px]">
              {actionEl}
              {secondaryEl}
            </div>

            {step === 'done' ? <div className="mt-14">{recapList}</div> : (
            <ol className="mt-14 flex flex-col gap-3.5">
              {STEPS.map((label, i) => {
                const done = i < current
                const active = i === current
                return (
                  <li key={label} className="flex items-center gap-3.5">
                    <span
                      className={[
                        'w-7 h-7 rounded-full grid place-items-center text-[13px] font-semibold transition-colors duration-300',
                        done ? 'bg-gold text-[#12100e]' : active ? 'border-2 border-gold text-gold' : 'border border-[#333] text-[#666]',
                      ].join(' ')}
                    >
                      {done ? '✓' : i + 1}
                    </span>
                    <span className={['text-[15px] transition-colors', active ? 'text-white font-semibold' : done ? 'text-[#a3a3a3]' : 'text-[#5c5c5c]'].join(' ')}>
                      {label}
                    </span>
                  </li>
                )
              })}
            </ol>
            )}
          </section>

          {/* Téléphone + notification du commerçant */}
          <section className="h-full max-h-[780px] flex items-center gap-7">
            <div
              className="relative h-full aspect-[9/19] rounded-[52px] border-[11px] border-[#1c1c1e] bg-[#0d0d0d] overflow-hidden flex flex-col"
              style={{ boxShadow: '0 0 0 1px #333, 0 50px 100px -40px rgba(201,151,58,.35)' }}
            >
              <PhoneChrome google={onGoogle} />
              <div className={`${onGoogle ? 'bg-white justify-start' : 'demo-screen-bg justify-center'} flex-1 min-h-0 overflow-y-auto px-4 py-5 flex flex-col transition-colors duration-300`}>
                {clientScreen}
              </div>
              <span aria-hidden className="absolute bottom-2 left-1/2 -translate-x-1/2 w-28 h-1 rounded-full bg-white/60" />
              {step === 'reward' && <RewardPopup onValidated={rewardValidated} />}
            </div>

            {notif && (
              <div key={notif.id} className="notif-in w-[280px] self-start mt-[22%]">
                <p className="text-[13px] text-[#8c8c8c] mb-2 pl-1">Pendant ce temps, sur votre téléphone</p>
                <NotificationCard notif={notif} />
              </div>
            )}
            {/* Place réservée : le téléphone ne bouge pas quand la notification apparaît. */}
            {!notif && <div aria-hidden className="w-[280px]" />}
          </section>
        </main>
      </div>

      {/* ═══════════ TÉLÉPHONE ═══════════ */}
      <div className="lg:hidden min-h-[100dvh] flex flex-col bg-[#0d0d0d]">
        {/* Barre de guidage */}
        <div className="sticky top-0 z-20 bg-[#0d0d0d]/92 backdrop-blur-md border-b border-white/[0.06] px-4 pt-3 pb-3.5">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="Retour à l'accueil" className="tap-target -ml-1 w-8 h-8 grid place-items-center text-[#8c8c8c]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
            </Link>
            <div className="flex-1 flex gap-1.5" aria-label={`Étape ${current + 1} sur 4`}>
              {STEPS.map((label, i) => (
                <span key={label} className={['h-[3px] flex-1 rounded-full transition-colors duration-500', i <= current ? 'bg-gold' : 'bg-[#2a2a2a]'].join(' ')} />
              ))}
            </div>
            <span className="text-[12px] text-[#8c8c8c] tabular-nums w-8 text-right">{current + 1}/4</span>
          </div>
          <p key={`m-${step}`} className="demo-rise text-[17px] font-semibold text-white leading-snug mt-3">{copy.title}</p>
          <p className="text-[13.5px] text-[#9a9a9a] leading-snug mt-1">{copy.sub}</p>
        </div>

        {/* Page du client, plein écran */}
        <div className={`${onGoogle ? 'bg-white justify-start' : 'demo-screen-bg justify-center'} relative flex-1 px-4 pt-6 pb-6 flex flex-col transition-colors duration-300`}>
          {step === 'done' ? (
            <div className="rounded-2xl border border-[#262626] bg-[#141414] p-5">{recapList}</div>
          ) : clientScreen}
        </div>

        {/* Bouton collé en bas */}
        {hasActions && (
          <div className="sticky bottom-0 z-20 bg-[#0d0d0d]/92 backdrop-blur-md border-t border-white/[0.06] px-4 pt-3 flex flex-col items-center gap-2.5" style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}>
            {action !== null && <div className="w-full [&>*]:w-full">{actionEl}</div>}
            {secondaryEl}
          </div>
        )}

        {/* Popup coupon : plein écran sur téléphone */}
        {step === 'reward' && (
          <div className="fixed inset-0 z-40">
            <RewardPopup onValidated={rewardValidated} />
          </div>
        )}

        {/* Notification du commerçant, qui descend du haut */}
        {notif && mobileNotifVisible && (
          <div key={notif.id} className="notif-drop fixed top-2 inset-x-2 z-50" role="status" onClick={() => setMobileNotifVisible(false)}>
            <NotificationCard notif={notif} caption="Reçu sur votre téléphone de commerçant" />
          </div>
        )}
      </div>
    </>
  )
}
