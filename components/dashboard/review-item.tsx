// Un avis dans le bloc « Derniers avis » du dashboard.
// Deux sortes : une note (table `reviews`, sans texte) ou un retour privé
// (table `feedback`). `actions` accueillera plus tard « Répondre » et la zone
// de réponse des avis Google, sans toucher au reste du composant.
import type { ReactNode } from 'react'

export type ReviewItemData = {
  key: string
  kind: 'note' | 'prive'
  rating: number | null
  createdAt: string | null
  /** Raisons cochées par le client (retours privés). */
  reasons: string[]
  /** Texte libre du client, sans les raisons. */
  text: string
  settled: boolean
}

function formatWhen(iso: string | null): string {
  if (!iso) return ''
  const t = new Date(iso).getTime()
  if (Number.isNaN(t)) return ''
  const diff = Date.now() - t
  const min = Math.floor(diff / 60_000)
  if (min < 60) return min <= 1 ? "à l'instant" : `il y a ${min} minutes`
  const h = Math.floor(min / 60)
  if (h < 24) return h === 1 ? 'il y a 1 heure' : `il y a ${h} heures`
  const d = Math.floor(h / 24)
  if (d === 1) return 'hier'
  if (d < 7) return `il y a ${d} jours`
  const date = new Date(t)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }), timeZone: 'Europe/Paris' })
}

function Stars({ rating }: { rating: number | null }) {
  const n = typeof rating === 'number' ? Math.max(0, Math.min(5, Math.round(rating))) : 0
  return (
    <span role="img" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur 5`} className="text-[18px] leading-none tracking-[2px] text-gold">
      {'★'.repeat(n)}
      <span className="text-[#3d3d3d]">{'★'.repeat(5 - n)}</span>
    </span>
  )
}

export function ReviewItem({
  item,
  onSettle,
  busy = false,
  error = null,
  actions,
}: {
  item: ReviewItemData
  onSettle?: () => void
  busy?: boolean
  error?: string | null
  actions?: ReactNode
}) {
  const isPrivate = item.kind === 'prive'
  const hasText = item.text.trim() !== ''

  return (
    <article className="border-t border-[#292929] pt-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <span aria-hidden className="flex-none w-10 h-10 rounded-xl bg-[#262626] text-[#ededed] grid place-items-center font-bold">?</span>
          <div className="min-w-0">
            <p className="font-semibold text-white">Client anonyme</p>
            <p className="text-sm text-[#9a9a9a]">{formatWhen(item.createdAt)}</p>
          </div>
        </div>
        <span
          className={`flex-none px-2.5 py-1 rounded-lg text-[13px] font-semibold ${isPrivate ? 'bg-[#2a2a2a] text-[#d0d0d0]' : 'bg-[#2b2417] text-[#e0b05a]'}`}
        >
          {isPrivate ? 'Privé' : 'Note'}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <Stars rating={item.rating} />
        {item.reasons.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {item.reasons.map((r) => (
              <span key={r} className="px-2 py-0.5 rounded-md bg-[#222222] border border-[#2e2e2e] text-[13px] text-[#d0d0d0]">{r}</span>
            ))}
          </div>
        )}
        {hasText ? (
          <p className="text-[18px] leading-snug text-white [text-wrap:pretty] break-words">{item.text}</p>
        ) : (
          <p className="text-[15px] text-[#9a9a9a]">
            {isPrivate ? (item.reasons.length > 0 ? 'Aucun message en plus des raisons cochées' : 'Retour laissé sans commentaire') : 'Note laissée sans commentaire'}
          </p>
        )}
      </div>

      {actions}

      {isPrivate && !item.settled && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
          <p className="flex-[1_1_240px] text-sm text-[#b5b5b5]">Vous seul voyez ce message. Le client est anonyme, on ne peut pas lui répondre.</p>
          <button
            type="button"
            onClick={onSettle}
            disabled={busy}
            className="flex-none min-h-[44px] px-[18px] rounded-xl border border-[#4a4a4a] bg-transparent text-[#ededed] font-semibold cursor-pointer transition-colors hover:border-gold hover:text-white disabled:opacity-60 disabled:cursor-wait"
          >
            {busy ? 'Enregistrement…' : "C'est réglé"}
          </button>
          {error && <p role="alert" className="basis-full text-sm text-red-400">{error}</p>}
        </div>
      )}

      {isPrivate && item.settled && (
        <p className="flex items-center gap-2 text-sm text-[#b5b5b5]">
          {/* dash-pop : animation définie dans les styles du dashboard */}
          <svg aria-hidden className="dash-pop" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C9973A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          Réglé
        </p>
      )}
    </article>
  )
}
