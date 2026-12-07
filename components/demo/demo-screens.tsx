'use client'

/**
 * Écrans « côté client » de la démo, copiés visuellement de la vraie page
 * /review/[id] (avis + carte de fidélité + popup récompense), mais 100 % locaux :
 * aucune écriture en base, tout l'état vit dans LiveDemo.
 *
 * Comme en prod : le tampon récompense la VISITE, jamais l'avis. La carte est
 * affichée sous la carte d'avis, sans lien logique ni textuel avec la note.
 */
import { useEffect, useState } from 'react'

export const DEMO_BUSINESS = 'Restaurant Le Provençal'
export const DEMO_REWARD = { threshold: 6, label: 'Dessert offert' }

const RATING_LABELS: Record<number, { text: string; color: string }> = {
  1: { text: 'Très décevant', color: '#ef4444' },
  2: { text: 'Décevant', color: '#f97316' },
  3: { text: 'Correct', color: '#eab308' },
  4: { text: 'Bien', color: '#C9973A' },
  5: { text: 'Excellent !', color: '#22c55e' },
}

export const FEEDBACK_CHIPS = ['Attente', 'Accueil', 'Qualité', 'Prix', 'Autre']

const STAR_POINTS = '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2'
const GOLD_GRADIENT = 'linear-gradient(135deg,#e2ad4d,#C9973A)'
const STAMP_FILL = 'radial-gradient(circle at 32% 28%, #e7bd62, #C9973A 62%, #9a6e22)'

export const SCREEN_STYLES = `
  .demo-screen-bg { background: radial-gradient(ellipse 500px 380px at center top, rgba(201,151,58,0.07) 0%, transparent 65%), #0d0d0d; }
  .tap-target { -webkit-tap-highlight-color: transparent; touch-action: manipulation; -webkit-user-select: none; user-select: none; }
  @keyframes starPop { 0% { transform: scale(1); } 50% { transform: scale(1.4); } 100% { transform: scale(1); } }
  .star-pop { animation: starPop 0.3s ease; }
  @keyframes demoRise { from { opacity: 0; transform: translateY(14px) scale(.97); } to { opacity: 1; transform: none; } }
  .demo-rise { animation: demoRise .45s cubic-bezier(.22,1,.36,1) both; }
  @keyframes loyStampPop { 0% { transform: scale(0); opacity: 0; } 60% { transform: scale(1.22); } 100% { transform: scale(1); opacity: 1; } }
  @keyframes loyStampGlow { 0%,100% { box-shadow: 0 6px 16px -8px rgba(201,151,58,.8); } 50% { box-shadow: 0 0 22px 2px rgba(201,151,58,.75); } }
  .loy-just-added { animation: loyStampPop .5s cubic-bezier(.22,1,.36,1) both, loyStampGlow 1.8s ease-in-out 1; }
  @keyframes loySpin { to { transform: rotate(360deg); } }
  .loy-spin { animation: loySpin 2s linear infinite; transform-origin: center; }
  @keyframes loyBlink { 0%,100% { opacity: 1; } 50% { opacity: .25; } }
  .loy-blink { animation: loyBlink 1.4s ease-in-out infinite; }
  @keyframes demoPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(201,151,58,.55); } 50% { box-shadow: 0 0 0 7px rgba(201,151,58,0); } }
  .demo-pulse { animation: demoPulse 1.6s ease-in-out infinite; }
  @keyframes fingerTap { 0%, 100% { transform: translate(0, 0) scale(1); } 45% { transform: translate(-3px, -9px) scale(.92); } 55% { transform: translate(-3px, -9px) scale(.86); } }
  .finger-tap { animation: fingerTap 1.3s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .star-pop, .demo-rise, .loy-just-added, .loy-spin, .loy-blink, .demo-pulse, .finger-tap { animation: none !important; }
  }
`

function Star({ filled, size, className = '' }: { filled: boolean; size: number; className?: string }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24"
      fill={filled ? '#C9973A' : '#333333'} stroke={filled ? '#C9973A' : '#444444'}
      strokeWidth="1.5" strokeLinejoin="round" className={`transition-colors duration-150 ${className}`}
    >
      <polygon points={STAR_POINTS} />
    </svg>
  )
}

function CheckIcon({ size = '50%' }: { size?: string | number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

function GiftIcon({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12v10H4V12" /><path d="M2 7h20v5H2z" /><path d="M12 22V7" />
      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" /><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
    </svg>
  )
}

export function GoogleG({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z" />
      <path fill="#34A853" d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z" />
      <path fill="#FBBC05" d="M11.69 28.18c-.44-1.32-.69-2.73-.69-4.18s.25-2.86.69-4.18v-5.7H4.34A21.99 21.99 0 0 0 2 24c0 3.55.85 6.91 2.34 9.88l7.35-5.7z" />
      <path fill="#EA4335" d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z" />
    </svg>
  )
}

/* ─── Écran 1 : notation ─────────────────────────────────── */
export function RateCard({
  onSubmit, highlight, disabled = false,
}: {
  onSubmit: (rating: number) => void
  highlight: boolean
  /** Étapes fidélité : la carte d'avis reste visible (comme en prod) mais inactive. */
  disabled?: boolean
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [popKey, setPopKey] = useState(0)
  const active = hover ?? selected
  const label = active ? RATING_LABELS[active] : null

  return (
    <div
      aria-disabled={disabled || undefined}
      className={['demo-rise w-full flex flex-col items-center gap-6 p-5 border border-[#222222] rounded-2xl bg-[#171717] transition-opacity', disabled ? 'opacity-50 pointer-events-none' : ''].join(' ')}
    >
      <div className="flex flex-col items-center gap-1 text-center">
        <h3 className="text-xl font-bold">{DEMO_BUSINESS}</h3>
        <p className="text-sm text-[#8c8c8c]">Comment s&apos;est passée votre expérience&nbsp;?</p>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div className="relative flex justify-center rounded-2xl px-1">
          {highlight && !selected && (
            // Doigt animé : montre où toucher, disparaît dès qu'une note est choisie.
            <span aria-hidden className="finger-tap absolute z-10 pointer-events-none" style={{ right: 4, top: 30 }}>
              <svg width="34" height="34" viewBox="0 0 24 24" fill="#f5f5f5" stroke="#12100e" strokeWidth="1.2" strokeLinejoin="round">
                <path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l.5-.1V8.5a1.5 1.5 0 0 1 3 0v1.6l.4-.05a1.5 1.5 0 0 1 2.6 1V15c0 3.3-2.4 6-5.8 6h-.6c-2 0-3.4-.8-4.6-2.4L4.6 14.4a1.6 1.6 0 0 1 2.4-2.1L9 14z" />
              </svg>
            </span>
          )}
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={`${star}-${star === selected ? popKey : 0}`}
              type="button"
              className="tap-target cursor-pointer grid place-items-center bg-transparent border-0 p-0"
              style={{ minWidth: 46, minHeight: 46 }}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(null)}
              onClick={() => { setSelected(star); setPopKey((k) => k + 1) }}
              aria-label={`${star} étoile${star > 1 ? 's' : ''}`}
            >
              <Star filled={star <= (active ?? 0)} size={38} className={star === selected ? 'star-pop' : ''} />
            </button>
          ))}
        </div>
        <p className="h-5 text-sm font-medium transition-opacity" style={{ color: label?.color ?? 'transparent', opacity: label ? 1 : 0 }}>
          {label?.text ?? ' '}
        </p>
      </div>

      <button
        type="button"
        onClick={() => selected && onSubmit(selected)}
        aria-disabled={!selected}
        className={[
          'tap-target w-full min-h-[52px] grid place-items-center bg-gold rounded-2xl text-sm font-semibold text-[#12100e] active:scale-95 transition-all',
          selected ? 'cursor-pointer' : 'opacity-40 pointer-events-none',
          selected && highlight ? 'demo-pulse' : '',
        ].join(' ')}
      >
        Valider mon avis
      </button>
    </div>
  )
}

/* ─── Écran 2a : client satisfait → Google ───────────────── */
/** Plein écran blanc (le conteneur passe en blanc) : le client a quitté ScanAvis. */
export function GoogleScreen({ rating }: { rating: number }) {
  return (
    <div className="demo-rise w-full text-[#202124] flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <GoogleG size={26} />
        <div className="min-w-0">
          <p className="text-[17px] font-semibold leading-tight truncate">{DEMO_BUSINESS}</p>
          <p className="text-[12.5px] text-[#5f6368]">Donner un avis</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="w-9 h-9 rounded-full bg-[#7e57c2] text-white grid place-items-center text-[15px] font-medium">C</span>
        <div>
          <p className="text-[14px] font-medium leading-tight">Votre client</p>
          <p className="text-[12px] text-[#5f6368]">Publication publique</p>
        </div>
      </div>
      <div className="flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((s) => (
          <svg key={s} width="36" height="36" viewBox="0 0 24 24" fill={s <= rating ? '#fbbc04' : '#dadce0'}>
            <polygon points={STAR_POINTS} />
          </svg>
        ))}
      </div>
      <div className="rounded-xl border border-[#dadce0] p-3.5 text-[14px] text-[#80868b] min-h-[110px]">
        Partagez les détails de votre expérience dans cet établissement
      </div>
      <div className="flex justify-end">
        <span className="rounded-full bg-[#1a73e8] text-white text-[14px] font-medium px-6 py-2.5">Publier</span>
      </div>
    </div>
  )
}

/* ─── Écran 2b : client déçu → retour privé ──────────────── */
export function FeedbackScreen({
  rating, onSend, onGoogle,
}: {
  rating: number
  onSend: (chips: string[], message: string) => void
  onGoogle: () => void
}) {
  const [chips, setChips] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const label = RATING_LABELS[rating]

  return (
    <div className="demo-rise w-full flex flex-col items-center gap-5 p-5 border border-[#292929] rounded-2xl bg-[#171717]">
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((s) => <Star key={s} filled={s <= rating} size={26} />)}
        </div>
        <p className="text-sm font-medium" style={{ color: label.color }}>{label.text}</p>
      </div>
      <div className="text-center">
        <h3 className="text-xl font-bold leading-snug">Votre avis nous aide à nous améliorer</h3>
        <p className="text-[13px] text-[#8c8c8c] mt-2">Ce message sera transmis directement au gérant, en privé.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {FEEDBACK_CHIPS.map((chip) => {
          const on = chips.includes(chip)
          return (
            <button
              key={chip}
              type="button"
              onClick={() => setChips((p) => (on ? p.filter((c) => c !== chip) : [...p, chip]))}
              className={[
                'tap-target border rounded-full px-3.5 py-1.5 text-[13px] transition-colors active:scale-95',
                on ? 'border-[#C9973A] text-[#C9973A] bg-[#28231a]' : 'border-[#292929] text-[#8c8c8c]',
              ].join(' ')}
            >
              {chip}
            </button>
          )
        })}
      </div>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Ex. : on a attendu 25 minutes avant de commander…"
        rows={4}
        className="w-full bg-[#222222] border border-[#292929] rounded-xl p-3.5 text-sm text-white placeholder-[#555] resize-none focus:outline-none focus:border-gold"
      />
      <button
        type="button"
        onClick={() => onSend(chips, message.trim())}
        className="tap-target w-full min-h-[50px] bg-gold rounded-2xl text-sm font-semibold text-[#12100e] active:scale-95 transition-transform"
      >
        Envoyer mon feedback
      </button>
      {/* Conformité : même après une note basse, le client garde l'accès à Google. */}
      <button
        type="button"
        onClick={onGoogle}
        className="tap-target w-full min-h-[44px] flex items-center justify-center gap-2 rounded-2xl border border-[#2e2e2e] text-[#9a9a9a] text-[13px] hover:text-[#cfcfcf] transition-colors"
      >
        <GoogleG /> Laisser plutôt un avis public sur Google
      </button>
    </div>
  )
}

export function FeedbackSentScreen() {
  return (
    <div className="demo-rise w-full flex flex-col items-center gap-4 p-6 border border-[#292929] rounded-2xl bg-[#171717] text-center">
      <div className="w-14 h-14 grid place-items-center rounded-full text-gold" style={{ background: '#2a1f00' }}>
        <CheckIcon size={28} />
      </div>
      <h3 className="text-xl font-bold">Merci pour votre retour !</h3>
      <p className="text-[13px] text-[#8c8c8c]">Le gérant a été prévenu et prendra en compte votre avis.</p>
    </div>
  )
}

/* ─── Carte de fidélité (sous l'avis, comme en prod) ─────── */
export function LoyaltyCard({
  stamps, justStamped, open, onToggle, status, highlight,
}: {
  stamps: number
  justStamped: boolean
  open: boolean
  /** Absent = carte toujours ouverte (pas de chevron). */
  onToggle?: () => void
  status: string
  highlight: boolean
}) {
  const goal = DEMO_REWARD.threshold
  const remaining = Math.max(0, goal - stamps)
  const pct = Math.min(100, Math.round((stamps / goal) * 100))

  return (
    <section
      aria-label="Carte de fidélité"
      className={['w-full min-w-0 overflow-hidden rounded-2xl border bg-[#131313] transition-colors', highlight ? 'border-[rgba(201,151,58,.55)] demo-pulse' : 'border-[#222222]'].join(' ')}
    >
      <button type="button" onClick={onToggle} disabled={!onToggle} aria-expanded={open} className="tap-target w-full text-left p-4 flex flex-col gap-3">
        <div className="w-full min-w-0 flex items-center gap-3">
          <span
            key={`${stamps}-${justStamped}`}
            className={['w-9 h-9 shrink-0 rounded-xl grid place-items-center', justStamped ? 'loy-just-added text-[#2a1e08]' : 'text-gold'].join(' ')}
            style={justStamped ? { background: STAMP_FILL } : { background: '#1d1810', border: '1px solid rgba(201,151,58,.25)' }}
          >
            {justStamped ? <CheckIcon /> : <GiftIcon size={18} />}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[13px] font-semibold text-white">Carte de fidélité</span>
            <span className="block text-[12px] text-[#8c8c8c] truncate">{status}</span>
          </span>
          <span className="shrink-0 text-[13px] font-semibold text-white tabular-nums">
            {stamps}<span className="text-[#666]">/{goal}</span>
          </span>
          {onToggle && <svg
            className="shrink-0 text-[#666]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>}
        </div>
        <div className="w-full min-w-0 flex flex-col gap-1.5">
          <div className="h-[6px] rounded-full bg-[#0f0f0f] border border-[#222222] overflow-hidden">
            <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: 'linear-gradient(90deg,#C9973A,#e6b84a)', transition: 'width .5s cubic-bezier(.22,1,.36,1)' }} />
          </div>
          <span className="block min-w-0 text-[11.5px] text-[#8c8c8c] truncate">
            {remaining > 0
              ? <>Plus que <b className="text-gold font-semibold">{remaining} passage{remaining > 1 ? 's' : ''}</b> pour {DEMO_REWARD.label.toLowerCase()}</>
              : <>Récompense débloquée : <b className="text-gold font-semibold">{DEMO_REWARD.label.toLowerCase()}</b></>}
          </span>
        </div>
      </button>

      {open && (
        <div className="demo-rise px-4 pb-5">
          <div className="grid grid-cols-6 gap-2.5 mt-1 mb-5">
            {Array.from({ length: goal }, (_, i) => i + 1).map((pos) => {
              const filled = pos <= stamps
              const milestone = pos === goal
              return (
                <div key={`${pos}-${filled}`} className="relative" style={{ aspectRatio: '1 / 1' }}>
                  <div
                    className={['w-full h-full rounded-full grid place-items-center', filled ? 'text-[#2a1e08]' : 'text-[#4a4a4a]', justStamped && pos === stamps ? 'loy-just-added' : ''].join(' ')}
                    style={filled ? { background: STAMP_FILL } : { border: '1.6px dashed #3a3a3a' }}
                  >
                    {filled ? <CheckIcon /> : milestone ? <GiftIcon size={14} /> : <span className="text-[12px] font-semibold">{pos}</span>}
                  </div>
                  {milestone && (
                    <span className="absolute left-1/2 -translate-x-1/2 top-full mt-1 text-[9px] leading-none whitespace-nowrap text-gold font-semibold">
                      {DEMO_REWARD.label}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

/* ─── Popup récompense (le « coupon ») ───────────────────── */
function useLiveClock(): string {
  const [t, setT] = useState('')
  useEffect(() => {
    const p = (n: number) => String(n).padStart(2, '0')
    const tick = () => {
      const d = new Date()
      setT(`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return t
}

export function RewardPopup({ onValidated }: { onValidated: () => void }) {
  const [view, setView] = useState<'reward' | 'confirm'>('reward')
  const clock = useLiveClock()

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Récompense : ${DEMO_REWARD.label}`}
      className="absolute inset-0 z-30 flex items-center justify-center p-5 text-center"
      style={{ background: 'rgba(6,6,7,.86)', backdropFilter: 'blur(6px)' }}
    >
      {view === 'reward' ? (
        <div
          className="demo-rise w-full max-w-sm rounded-[26px] p-6"
          style={{ background: 'linear-gradient(170deg,#1c1710,#121212)', border: '1px solid rgba(201,151,58,.4)', boxShadow: '0 0 60px -20px rgba(201,151,58,.5)' }}
        >
          <p className="text-[11px] tracking-[0.2em] uppercase text-gold font-semibold">Récompense débloquée</p>
          <div
            className="w-[70px] h-[70px] mx-auto my-3 rounded-full grid place-items-center text-[#2a1e08]"
            style={{ background: 'radial-gradient(circle at 34% 30%,#e9c069,#C9973A 64%,#9a6e22)', boxShadow: '0 0 34px -4px rgba(201,151,58,.7)' }}
          >
            <GiftIcon />
          </div>
          <h3 className="text-[24px] font-bold leading-tight">{DEMO_REWARD.label}</h3>
          <p className="text-[13px] text-[#d9d9d9] mt-2">Montrez cet écran au commerçant.</p>

          <div className="inline-flex items-center gap-3 mt-4 bg-[#0f0f0f] border border-[#292929] rounded-[14px] px-4 py-[10px]">
            <svg className="loy-spin" width="28" height="28" viewBox="0 0 36 36" fill="none" stroke="#C9973A" strokeWidth="3" strokeLinecap="round">
              <circle cx="18" cy="18" r="15" stroke="#2a2a2a" />
              <path d="M18 3 a15 15 0 0 1 10.6 4.4" />
            </svg>
            <span className="text-left">
              <span className="block text-[9.5px] tracking-[0.14em] uppercase text-[#8c8c8c]">
                <span className="loy-blink inline-block w-[7px] h-[7px] rounded-full bg-[#49d17a] mr-[5px] align-middle" />
                en direct
              </span>
              <span className="block text-[21px] font-bold tracking-wide text-white tabular-nums">{clock || '—'}</span>
            </span>
          </div>
          <p className="text-[10.5px] text-[#666] mt-2.5 leading-snug">
            Heure en direct : impossible de tricher avec une capture.
          </p>

          <button
            type="button"
            onClick={() => setView('confirm')}
            className="tap-target demo-pulse w-full mt-4 min-h-[50px] rounded-[14px] text-[14px] font-semibold text-[#12100e] active:scale-[0.98] transition-all"
            style={{ background: GOLD_GRADIENT }}
          >
            J&apos;ai reçu ma récompense
          </button>
        </div>
      ) : (
        <div className="demo-rise w-full max-w-sm bg-[#171717] border border-[#292929] rounded-[20px] p-5">
          <h3 className="text-[17px] font-bold">Confirmer ?</h3>
          <p className="text-[12.5px] text-[#8c8c8c] mt-2 leading-relaxed">
            Avez-vous bien montré cet écran au commerçant ?<br />
            <b className="text-[#e9d7b4]">Cette récompense disparaîtra.</b>
          </p>
          <div className="flex gap-2.5 mt-4">
            <button type="button" onClick={() => setView('reward')} className="tap-target flex-1 min-h-[46px] rounded-[14px] text-[14px] text-[#8c8c8c] border border-[#292929]">
              Annuler
            </button>
            <button type="button" onClick={onValidated} className="tap-target flex-1 min-h-[46px] rounded-[14px] text-[14px] font-semibold text-[#12100e]" style={{ background: GOLD_GRADIENT }}>
              Oui
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
