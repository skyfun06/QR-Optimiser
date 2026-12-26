'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { DashboardHeader } from '@/components/dashboard-header'
import { ReviewItem, type ReviewItemData } from '@/components/dashboard/review-item'
import { supabase } from '@/lib/supabase'
import { trialDaysLeft } from '@/lib/access'
import { generateReportPdf, generateReportCsv, type ReportMetrics } from '@/lib/export'
import { countReasons, parseFeedbackMessage } from '@/lib/feedback-reasons'

/* ─── Types ─────────────────────────────────────────────── */
type Business = { id: string; name?: string | null }
type ReviewRow = { id: string; rating: number | null; created_at: string | null }
type FeedbackRow = { id: string; message: string | null; rating: number | null; created_at: string | null; status: string | null; treated_at: string | null }
type ScanRow = { id: string; created_at: string | null }

type PeriodId = '7' | '30' | '90' | 'all'
type FilterId = 'all' | 'todo' | 'private'

/* ─── Constantes ─────────────────────────────────────────── */
const DAY_MS = 86_400_000
const TZ = 'Europe/Paris'

const PERIODS: { id: PeriodId; label: string; days: number | null }[] = [
  { id: '7', label: '7 jours', days: 7 },
  { id: '30', label: '30 jours', days: 30 },
  { id: '90', label: '90 jours', days: 90 },
  { id: 'all', label: 'Tout', days: null },
]

const DAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const DAYS_LONG = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
const WEEKDAY_INDEX: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }

/** En dessous, le « meilleur jour » n'a pas de sens : on montre juste les barres. */
const BEST_DAY_MIN_SCANS = 10
const VISIBLE_REVIEWS = 4
/** Point de départ de l'évolution : le premier mois qui compte au moins
 *  ce nombre de notes cumulées, pour qu'une poignée de notes ne fausse pas tout. */
const BASELINE_MIN_NOTES = 5

const DASH_STYLES = `
  @keyframes dashUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  @keyframes dashFade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes dashPop { 0% { transform: scale(.4); opacity: 0; } 70% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); } }
  @keyframes dashPulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(201,151,58,.45); } 50% { box-shadow: 0 0 0 7px rgba(201,151,58,0); } }
  .dash-in { animation: dashUp .5s cubic-bezier(.22,1,.36,1) both; }
  .dash-fade { animation: dashFade .4s ease both; }
  .dash-pop { animation: dashPop .45s cubic-bezier(.22,1,.36,1) both; }
  .gauge-arc { transition: stroke-dasharray 1.2s cubic-bezier(.22,1,.36,1) .15s; }
  .gauge-glow { filter: drop-shadow(0 0 10px rgba(201,151,58,.45)); }
  .bar-fill { transition: width .7s cubic-bezier(.22,1,.36,1), height .7s cubic-bezier(.22,1,.36,1), opacity .2s ease, filter .2s ease; }
  .trend-reveal { clip-path: inset(0 100% 0 0); transition: clip-path 1.3s cubic-bezier(.22,1,.36,1) .2s; }
  .trend-reveal[data-ready="true"] { clip-path: inset(0 0 0 0); }
  .trend-dot { animation: dashPop .45s cubic-bezier(.22,1,.36,1) 1.3s both, dashPulse 2.4s ease-in-out 1.8s infinite; }
  .dash-row:hover .bar-fill { filter: brightness(1.18); }
  @media (prefers-reduced-motion: reduce) {
    .dash-in, .dash-fade, .dash-pop, .trend-dot { animation: none; }
    .gauge-arc, .bar-fill, .trend-reveal { transition: none; }
  }
`

/** true une image après que `enabled` devient vrai (données affichées) : les
 *  barres et la jauge partent de zéro puis se remplissent (transitions CSS,
 *  coupées en mouvement réduit). */
function useAppear(enabled: boolean): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!enabled) return
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)))
    return () => cancelAnimationFrame(id)
  }, [enabled])
  return ready
}

/** Compte de la valeur précédente vers `target` (relancé quand target change). */
function useCountUp(target: number, duration = 1000): number {
  const [value, setValue] = useState(0)
  const fromRef = useRef(0)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = fromRef.current
    const start = performance.now()
    let raf = 0
    const step = (now: number) => {
      const p = reduce ? 1 : Math.min(1, (now - start) / duration)
      const v = from + (target - from) * (1 - Math.pow(1 - p, 3))
      fromRef.current = v
      setValue(v)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return value
}

/* ─── Aides ──────────────────────────────────────────────── */
const fmt1 = (n: number) => n.toFixed(1).replace('.', ',')
const round1 = (n: number) => Math.round(n * 10) / 10

function time(iso: string | null | undefined): number {
  if (!iso) return NaN
  return new Date(iso).getTime()
}

/** « +0,2 », « −0,1 » ; null si l'écart arrondi est nul. */
function signedDelta(d: number): string | null {
  const r = round1(d)
  if (r === 0) return null
  return (r > 0 ? '+' : '−') + fmt1(Math.abs(r))
}

/** Année, mois (0-11) et jour de la semaine (0 = lundi) d'un instant, à Paris. */
function parisParts(t: number) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: 'numeric', weekday: 'short' }).formatToParts(new Date(t))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return { year: Number(get('year')), month: Number(get('month')) - 1, weekday: WEEKDAY_INDEX[get('weekday')] ?? 0 }
}

/** Instant (UTC) correspondant au 1er du mois à minuit, heure de Paris. */
function parisMonthStart(year: number, month: number): number {
  const utcMidnight = Date.UTC(year, month, 1)
  // Paris = UTC+1 ou UTC+2 : on corrige selon l'heure affichée à Paris.
  const parisHour = Number(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }).format(new Date(utcMidnight)))
  return utcMidnight - parisHour * 3_600_000
}

function monthName(year: number, month: number): string {
  const name = new Date(Date.UTC(year, month, 15)).toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' })
  return year === parisParts(Date.now()).year ? name : `${name} ${year}`
}

/** Supabase renvoie au plus 1000 lignes par lecture : on lit par pages pour
 *  que « Tout » reste juste sur un commerce très actif. Tri stable (date puis id)
 *  pour ne rien perdre ni doubler entre deux pages. */
const PAGE_SIZE = 1000
async function fetchAll<T>(table: 'reviews' | 'feedback' | 'scans', columns: string, businessId: string): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...((data ?? []) as T[]))
    if (!data || data.length < PAGE_SIZE) return rows
  }
}

/* ─── Jauge en demi-cercle ───────────────────────────────── */
function Gauge({ value, ready }: { value: number | null; ready: boolean }) {
  const pct = value === null || !ready ? 0 : Math.max(0, Math.min(100, (value / 5) * 100))
  return (
    <svg role="img" aria-label={value === null ? 'Pas encore de note' : `${fmt1(value)} sur 5`} viewBox="0 0 280 156" className="block w-full h-auto overflow-visible">
      <path d="M20 144 A120 120 0 0 1 260 144" fill="none" stroke="#292929" strokeWidth="18" strokeLinecap="round" />
      {value !== null && (
        <path
          className="gauge-arc gauge-glow"
          d="M20 144 A120 120 0 0 1 260 144"
          fill="none"
          stroke="#C9973A"
          strokeWidth="18"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${pct} 100`}
        />
      )}
    </svg>
  )
}

/* ─── Courbe de la moyenne cumulée ───────────────────────── */
type TrendPoint = { v: number; t: number; n: number }

function TrendChart({ points, label, ready }: { points: TrendPoint[]; label: string; ready: boolean }) {
  const [hover, setHover] = useState<number | null>(null)
  const values = points.map((p) => p.v)
  const min = Math.min(...values)
  const max = Math.max(...values)
  // Au moins une étoile d'écart visible : une variation de 0,1 ne doit pas ressembler à une chute.
  const span = Math.max(1, max - min)
  const lo = (min + max) / 2 - span / 2 - span * 0.15
  const hi = lo + span * 1.3
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100
  const x = (i: number) => (points.length === 1 ? 50 : (i / (points.length - 1)) * 100)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(p.v).toFixed(2)}`).join(' ')
  const lastY = y(points[points.length - 1].v)

  // Survol (souris ou doigt) : point le plus proche, repère vertical et bulle.
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    setHover(Math.round(ratio * (points.length - 1)))
  }
  const h = hover === null ? null : points[hover]
  const isLast = hover === points.length - 1
  const when = h
    ? isLast
      ? "aujourd'hui"
      : `au ${new Date(h.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: TZ })}`
    : ''

  return (
    <div
      className="relative flex-1 min-h-[150px] mt-1.5 mr-2 touch-pan-y cursor-crosshair"
      onPointerMove={pick}
      onPointerDown={pick}
      // Au doigt, la bulle reste affichée après le toucher.
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHover(null) }}
    >
      <div className="trend-reveal absolute inset-0" data-ready={ready}>
        <svg role="img" aria-label={label} viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <defs>
            <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C9973A" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#C9973A" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={`${line} L100 100 L0 100 Z`} fill="url(#trend-fill)" />
          <path d={line} fill="none" stroke="#C9973A" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <span aria-hidden className="trend-dot absolute -right-2 w-4 h-4 rounded-full bg-gold" style={{ top: `calc(${lastY}% - 8px)` }} />

      {h && hover !== null && (
        <>
          <span aria-hidden className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#C9973A66]" style={{ left: `${x(hover)}%` }} />
          <span
            aria-hidden
            className="pointer-events-none absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-[#0d0d0d] border-2 border-gold"
            style={{ left: `${x(hover)}%`, top: `${y(h.v)}%` }}
          />
          <div
            className="dash-fade pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full -mt-3 whitespace-nowrap rounded-xl border border-[#3a3428] bg-[#0f0f0f] px-3 py-2 shadow-[0_10px_30px_-12px_rgba(0,0,0,.9)]"
            style={{ left: `${Math.min(82, Math.max(18, x(hover)))}%`, top: `${y(h.v)}%` }}
          >
            <p className="text-[15px] font-bold text-white leading-none">{fmt1(h.v)} <span className="text-gold">★</span></p>
            <p className="mt-1 text-xs text-[#9a9a9a]">{when} · {h.n} note{h.n > 1 ? 's' : ''}</p>
          </div>
        </>
      )}
    </div>
  )
}

function Card({ children, className = '', label, delay = 0 }: { children: React.ReactNode; className?: string; label?: string; delay?: number }) {
  return (
    <section aria-label={label} className={`dash-in min-w-0 bg-[#171717] border border-[#292929] rounded-[20px] p-5 md:p-6 ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </section>
  )
}

function Segmented<T extends string>({ options, value, onChange, className = '' }: {
  options: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
  className?: string
}) {
  return (
    <div className={`flex gap-1 p-1 bg-[#0f0f0f] rounded-[14px] ${className}`}>
      {options.map((o) => {
        const on = o.id === value
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={`flex-1 min-h-[44px] px-3 rounded-[10px] text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${on ? 'bg-[#2b2417] text-[#e0b05a]' : 'text-[#9a9a9a] hover:text-white'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/* ─── Page ───────────────────────────────────────────────── */
export default function DashboardPage() {
  const { businessId } = useParams<{ businessId: string }>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [business, setBusiness] = useState<Business | null>(null)
  const [reviews, setReviews] = useState<ReviewRow[]>([])
  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>([])
  const [scans, setScans] = useState<ScanRow[]>([])
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null)
  const [bilan, setBilan] = useState<{ monthLabel: string; content: string } | null>(null)

  const [period, setPeriod] = useState<PeriodId>('30')
  const [filter, setFilter] = useState<FilterId>('all')
  const [exporting, setExporting] = useState<'pdf' | 'csv' | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const [settling, setSettling] = useState<string | null>(null)
  const [settleError, setSettleError] = useState<{ id: string; message: string } | null>(null)
  const [hoverDay, setHoverDay] = useState<number | null>(null)
  const ready = useAppear(!loading && !error && business !== null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true); setError(null)
      try {
        const { data: { user }, error: userErr } = await supabase.auth.getUser()
        if (userErr) throw userErr
        if (!user) { if (!cancelled) setError('Vous devez être connecté.'); return }

        const { data: biz, error: bizErr } = await supabase.from('businesses').select('id,name,subscription_status,trial_ends_at').eq('id', businessId).maybeSingle()
        if (bizErr) throw bizErr
        if (!biz) { if (!cancelled) setBusiness(null); return }
        if (!cancelled) {
          setBusiness(biz)
          setTrialEndsAt(biz.subscription_status === 'trial' ? biz.trial_ends_at ?? null : null)
        }

        const [rev, fb, sc] = await Promise.all([
          fetchAll<ReviewRow>('reviews', 'id,rating,created_at', biz.id),
          fetchAll<FeedbackRow>('feedback', 'id,message,rating,created_at,status,treated_at', biz.id),
          fetchAll<ScanRow>('scans', 'id,created_at', biz.id),
        ])
        if (!cancelled) {
          setReviews(rev)
          setFeedbacks(fb)
          setScans(sc)
        }
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Une erreur est survenue.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [businessId])

  /* ── Bilan mensuel (lecture seule : généré par l'admin) ── */
  useEffect(() => {
    if (!business?.id) return
    let cancelled = false
    fetch(`/api/monthly-report?businessId=${business.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { monthLabel?: string; content?: string | null } | null) => {
        if (!cancelled && d?.content && d.monthLabel) setBilan({ monthLabel: d.monthLabel, content: d.content })
      })
      .catch(() => { /* le bilan est un bonus : il ne bloque jamais le dashboard */ })
    return () => { cancelled = true }
  }, [business?.id])

  /* ── Notes (toutes périodes) : jauge, courbe, répartition ── */
  const ratings = useMemo(
    () => reviews
      .filter((r) => typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5 && !Number.isNaN(time(r.created_at)))
      .map((r) => ({ v: r.rating as number, t: time(r.created_at) }))
      .sort((a, b) => a.t - b.t),
    [reviews]
  )

  const score = useMemo(() => {
    const n = ratings.length
    if (n === 0) return null
    const sum = ratings.reduce((a, r) => a + r.v, 0)
    const avg = sum / n
    const shown = round1(avg)

    // Combien de 5 étoiles pour que la note affichée gagne 0,1 :
    // il faut dépasser C = prochaine note affichée − 0,05.
    const c = shown + 0.1 - 0.05
    const toNext = c >= 5 ? null : Math.max(1, Math.ceil((c * n - sum) / (5 - c) - 1e-9))

    // Moyenne cumulée à la fin du premier mois (heure de Paris), repoussée au
    // mois suivant tant qu'il y a moins de BASELINE_MIN_NOTES notes.
    const first = parisParts(ratings[0].t)
    const nowParts = parisParts(Date.now())
    let baseYear = first.year
    let baseMonth = first.month
    let firstMonthEnd = parisMonthStart(baseYear, baseMonth + 1)
    while (
      ratings.filter((r) => r.t < firstMonthEnd).length < BASELINE_MIN_NOTES &&
      (baseYear < nowParts.year || baseMonth < nowParts.month)
    ) {
      baseMonth++
      if (baseMonth > 11) { baseMonth = 0; baseYear++ }
      firstMonthEnd = parisMonthStart(baseYear, baseMonth + 1)
    }
    const inFirstMonth = ratings.filter((r) => r.t < firstMonthEnd)
    const hasLater = inFirstMonth.length < n
    const firstAvg = inFirstMonth.reduce((a, r) => a + r.v, 0) / inFirstMonth.length

    // Points de la courbe : fin du premier mois, puis chaque semaine, puis aujourd'hui.
    const points: TrendPoint[] = [{ v: firstAvg, t: firstMonthEnd, n: inFirstMonth.length }]
    if (hasLater) {
      let idx = inFirstMonth.length
      let s = inFirstMonth.reduce((a, r) => a + r.v, 0)
      const now = Date.now()
      for (let t = firstMonthEnd + 7 * DAY_MS; t < now; t += 7 * DAY_MS) {
        while (idx < n && ratings[idx].t < t) { s += ratings[idx].v; idx++ }
        points.push({ v: s / idx, t, n: idx })
      }
      points.push({ v: avg, t: now, n })
    }

    return {
      n, avg, shown, toNext, nextShown: round1(shown + 0.1),
      sinceLabel: monthName(baseYear, baseMonth),
      firstAvg,
      delta: hasLater ? signedDelta(shown - round1(firstAvg)) : null,
      hasLater,
      points,
    }
  }, [ratings])

  const distribution = useMemo(() => {
    const counts = [0, 0, 0, 0, 0]
    ratings.forEach((r) => { counts[r.v - 1]++ })
    const max = Math.max(1, ...counts)
    const total = counts.reduce((a, c) => a + c, 0)
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star - 1],
      width: (counts[star - 1] / max) * 100,
      pct: total ? Math.round((counts[star - 1] / total) * 100) : 0,
    }))
  }, [ratings])

  /* ── Derniers avis : notes ≥ 4 + retours privés (les notes ≤ 3 sont
       déjà représentées par leur retour privé) ── */
  const items = useMemo((): ReviewItemData[] => {
    const notes: ReviewItemData[] = reviews
      .filter((r) => r.rating !== null && r.rating >= 4)
      .map((r) => ({ key: `r-${r.id}`, kind: 'note', rating: r.rating, createdAt: r.created_at, reasons: [], text: '', settled: false }))
    const prives: ReviewItemData[] = feedbacks.map((f) => {
      const { reasons, text } = parseFeedbackMessage(f.message)
      return { key: `f-${f.id}`, kind: 'prive', rating: f.rating, createdAt: f.created_at, reasons, text, settled: f.status === 'traite' }
    })
    return [...notes, ...prives].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
  }, [reviews, feedbacks])

  const todoCount = useMemo(() => feedbacks.filter((f) => f.status !== 'traite').length, [feedbacks])

  const shownItems = useMemo(() => {
    const isTodo = (i: ReviewItemData) => i.kind === 'prive' && !i.settled
    const list =
      filter === 'todo' ? items.filter(isTodo)
      : filter === 'private' ? items.filter((i) => i.kind === 'prive')
      // « Tous » : les messages à lire d'abord, sinon les notes sans texte les cachent.
      : [...items.filter(isTodo), ...items.filter((i) => !isTodo(i))]
    return list.slice(0, VISIBLE_REVIEWS)
  }, [items, filter])

  async function settle(item: ReviewItemData) {
    const id = item.key.slice(2)
    const before = feedbacks.find((f) => f.id === id)
    if (!before) return
    const treatedAt = new Date().toISOString()
    setSettling(id)
    setSettleError(null)
    setFeedbacks((prev) => prev.map((f) => (f.id === id ? { ...f, status: 'traite', treated_at: treatedAt } : f)))
    const { error: updateError } = await supabase.from('feedback').update({ status: 'traite', treated_at: treatedAt }).eq('id', id)
    if (updateError) {
      setFeedbacks((prev) => prev.map((f) => (f.id === id ? { ...f, status: before.status, treated_at: before.treated_at } : f)))
      setSettleError({ id, message: "L'enregistrement n'a pas marché. Réessayez." })
    }
    setSettling(null)
  }

  /* ── Période : scans, notes, retours privés ── */
  const windowStart = useMemo(() => {
    const days = PERIODS.find((p) => p.id === period)!.days
    return days === null ? -Infinity : Date.now() - days * DAY_MS
  }, [period])
  const scansCur = useMemo(() => scans.filter((s) => time(s.created_at) >= windowStart), [scans, windowStart])
  const reviewsCur = useMemo(() => reviews.filter((r) => time(r.created_at) >= windowStart), [reviews, windowStart])
  const feedbacksCur = useMemo(() => feedbacks.filter((f) => time(f.created_at) >= windowStart), [feedbacks, windowStart])

  const weekdays = useMemo(() => {
    const counts = Array(7).fill(0) as number[]
    scansCur.forEach((s) => { const t = time(s.created_at); if (!Number.isNaN(t)) counts[parisParts(t).weekday]++ })
    const total = counts.reduce((a, v) => a + v, 0)
    const max = Math.max(...counts)
    const best = total >= BEST_DAY_MIN_SCANS ? counts.map((c, i) => (c === max ? i : -1)).filter((i) => i >= 0) : []
    return { counts, total, max, best }
  }, [scansCur])

  const reasons = useMemo(() => countReasons(feedbacksCur.map((f) => f.message)).slice(0, 3), [feedbacksCur])

  /* ── Chiffres qui comptent jusqu'à leur valeur ── */
  const animScore = useCountUp(score ? score.shown : 0, 1200)
  const animScans = useCountUp(scansCur.length)
  const animNotes = useCountUp(reviewsCur.length)
  const animPrives = useCountUp(feedbacksCur.length)

  /* ── Bandeau d'essai (à partir de J-7) ── */
  const trialLeft = trialEndsAt ? trialDaysLeft({ subscription_status: 'trial', trial_ends_at: trialEndsAt }) : null
  const showTrialBanner = trialLeft !== null && trialLeft <= 7
  const trialBannerText =
    trialLeft === null ? ''
    : trialLeft <= 0 ? "Votre essai se termine aujourd'hui."
    : trialLeft === 1 ? 'Il reste 1 jour à votre essai.'
    : `Il reste ${trialLeft} jours à votre essai.`

  /* ── Export PDF / CSV (sur la période choisie) ── */
  async function handleExport(fmt: 'pdf' | 'csv') {
    if (!business || exporting) return
    setExporting(fmt)
    setExportError(null)
    try {
      if (fmt === 'csv') {
        generateReportCsv({ businessName: business.name ?? '', reviews: reviewsCur, feedbacks: feedbacksCur })
      } else {
        const values = reviewsCur.map((r) => r.rating).filter((v): v is number => typeof v === 'number')
        const count = values.length
        const avg = count ? values.reduce((a, v) => a + v, 0) / count : null
        const metrics: ReportMetrics = {
          avisCollectes: count,
          noteMoyenne: avg,
          satisfaction: count ? (values.filter((v) => v >= 4).length / count) * 100 : null,
          scans: scansCur.length,
          googleGenerated: values.filter((v) => v >= 4).length,
          intercepted: values.filter((v) => v <= 3).length,
        }
        const cfg = PERIODS.find((p) => p.id === period)!
        await generateReportPdf({
          businessName: business.name ?? '',
          periodLabel: cfg.label,
          rangeText: cfg.days === null
            ? 'Toutes les données'
            : `${new Date(windowStart).toLocaleDateString('fr-FR')} – ${new Date().toLocaleDateString('fr-FR')}`,
          metrics,
          bilan: bilan?.content ?? null,
        })
      }
    } catch {
      setExportError("Le fichier n'a pas pu être créé. Réessayez.")
    } finally {
      setExporting(null)
    }
  }

  const isNew = ratings.length === 0 && scans.length === 0 && feedbacks.length === 0
  const summary =
    items.length === 0 ? (ratings.length === 0 ? 'Aucun avis pour le moment' : 'Aucun message pour le moment')
    : todoCount === 0 ? 'Vous êtes à jour'
    : `${todoCount} message${todoCount > 1 ? 's' : ''} privé${todoCount > 1 ? 's' : ''} à lire`

  const exportLinkClass = 'min-h-[44px] inline-flex items-center text-sm font-semibold text-[#ededed] underline underline-offset-4 decoration-[#4a4a4a] hover:decoration-gold cursor-pointer disabled:opacity-60 disabled:cursor-wait'

  /* ─── Rendu ─────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-[#0d0d0d]">
      <style>{DASH_STYLES}</style>
      <DashboardHeader subtitle={business?.name ?? null} onSignOutError={(m) => setError(m)} />

      <main className="w-full max-w-[1280px] mx-auto px-4 md:px-5 pt-5 pb-12 flex flex-col gap-5">
        {error && (
          <div className="w-full rounded-2xl bg-[#171717] p-4 md:p-6 border border-[#222222]">
            <p className="text-sm font-medium text-red-500">{error}</p>
          </div>
        )}
        {loading && (
          <div className="w-full rounded-2xl bg-[#171717] p-4 md:p-6 border border-[#222222]">
            <p className="text-[#8c8c8c] text-sm">Chargement…</p>
          </div>
        )}
        {!loading && !error && !business && (
          <div className="rounded-2xl bg-[#171717] border border-[#222222] p-5 md:p-8">
            <h2 className="text-lg font-semibold mb-2">Configurez votre commerce d&apos;abord</h2>
            <p className="text-sm text-[#8c8c8c]">Aucun commerce n&apos;est associé à votre compte pour le moment.</p>
          </div>
        )}

        {!loading && !error && business && (
          <>
            {showTrialBanner && (
              <div className="w-full rounded-2xl bg-[#3a2f1d] border border-[#C9973A]/40 p-4 flex flex-row items-center gap-3 flex-wrap">
                <div className="shrink-0 w-9 h-9 rounded-xl bg-[#C9973A]/20 flex items-center justify-center text-gold">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                  </svg>
                </div>
                <div className="flex-1 min-w-[200px]">
                  <p className="text-sm font-medium text-gold">{trialBannerText}</p>
                  <p className="text-xs text-[#c7b48a]">Passez à l&apos;abonnement pour ne pas perdre l&apos;accès à votre tableau de bord.</p>
                </div>
                <a href="/subscription" className="w-full sm:w-auto shrink-0 min-h-[44px] flex items-center justify-center px-4 rounded-xl bg-gold text-[#12100e] text-sm font-semibold hover:brightness-110 transition-all">
                  Activer l&apos;abonnement
                </a>
              </div>
            )}

            {isNew && (
              <div className="dash-in w-full rounded-[20px] border border-[#C9973A55] bg-[#C9973A0f] p-5 md:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <p className="text-[17px] font-semibold text-white">Bienvenue ! Il ne manque plus que vos clients.</p>
                  <p className="text-[15px] text-[#c7c7c7]">Posez votre QR code bien en évidence, sur le comptoir, les tables ou la vitrine. Vos premières notes apparaîtront ici.</p>
                </div>
                <Link href={`/business/${business.id}/qrcode`} className="shrink-0 min-h-[48px] inline-flex items-center justify-center px-5 rounded-xl bg-gold text-[#0d0d0d] font-bold">
                  Voir mon QR code
                </Link>
              </div>
            )}

            {/* ── Haut de page : jauge + évolution / répartition ── */}
            <div className="flex flex-wrap items-stretch gap-5">
              <Card label="Votre note ScanAvis" className="flex-[1_1_320px] flex flex-col items-center justify-center gap-[18px]">
                <h1 className="m-0 text-base font-medium text-[#b5b5b5]">Votre note ScanAvis</h1>
                <div className="relative w-full max-w-[320px]">
                  <Gauge value={score ? score.avg : null} ready={ready} />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2">
                    {score ? (
                      <>
                        <span aria-hidden className="text-[64px] sm:text-[76px] leading-[0.85] font-bold tracking-[-0.03em] text-white tabular-nums">{fmt1(animScore)}</span>
                        <span className="text-sm text-[#b5b5b5]">{score.n} note{score.n > 1 ? 's' : ''}</span>
                      </>
                    ) : (
                      <span className="pb-1 text-center text-[15px] text-[#b5b5b5]">Pas encore de note</span>
                    )}
                  </div>
                </div>
                {score && (score.hasLater || score.toNext !== null) && (
                  <div className="self-stretch grid grid-cols-2 gap-4 border-t border-[#292929] pt-[18px]">
                    <div className="flex flex-col gap-0.5">
                      {score.hasLater && (
                        <>
                          <span className={`text-2xl font-bold ${score.delta?.startsWith('+') ? 'text-gold' : 'text-white'}`}>{score.delta ?? 'Stable'}</span>
                          <span className="text-sm text-[#b5b5b5]">depuis {score.sinceLabel}</span>
                        </>
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {score.toNext !== null && (
                        <>
                          <span className="text-2xl font-bold text-white">{score.toNext} note{score.toNext > 1 ? 's' : ''}</span>
                          <span className="text-sm text-[#b5b5b5]">à 5 étoiles pour passer à {fmt1(score.nextShown)}</span>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </Card>

              <Card label="Évolution et répartition" delay={60} className="flex-[999_1_540px] grid gap-x-10 gap-y-8 [grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr))]">
                <div className="flex flex-col gap-3 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="m-0 text-base font-medium text-[#b5b5b5]">Depuis ScanAvis</h2>
                    {score?.delta && score.points.length >= 3 && (
                      <span className={`font-semibold ${score.delta.startsWith('+') ? 'text-gold' : 'text-[#ededed]'}`}>{score.delta} étoile</span>
                    )}
                  </div>
                  {score && score.points.length >= 3 ? (
                    <>
                      <TrendChart
                        ready={ready}
                        points={score.points}
                        label={`La note passe de ${fmt1(score.firstAvg)} en ${score.sinceLabel} à ${fmt1(score.shown)} aujourd'hui`}
                      />
                      <div className="flex justify-between text-[13px] text-[#9a9a9a]">
                        <span><span className="font-bold text-white">{fmt1(score.firstAvg)}</span> en {score.sinceLabel}</span>
                        <span><span className="font-bold text-white">{fmt1(score.shown)}</span> aujourd&apos;hui</span>
                      </div>
                    </>
                  ) : (
                    <p className="flex-1 min-h-[120px] grid place-items-center text-center text-[15px] text-[#9a9a9a] rounded-xl border border-dashed border-[#2e2e2e] px-4">
                      La courbe apparaîtra après quelques semaines d&apos;avis
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-3 min-w-0">
                  <h2 className="m-0 text-base font-medium text-[#b5b5b5]">Répartition des notes</h2>
                  {!score ? (
                    <p className="flex-1 min-h-[120px] grid place-items-center text-center text-[15px] text-[#9a9a9a] rounded-xl border border-dashed border-[#2e2e2e] px-4">
                      Aucune note pour l&apos;instant
                    </p>
                  ) : (
                  <div className="flex-1 flex flex-col justify-between gap-2.5">
                    {distribution.map((r, i) => (
                      <div key={r.star} className="dash-row group flex items-center gap-3 rounded-lg -mx-2 px-2 py-0.5 transition-colors hover:bg-[#1f1f1f]">
                        <span className="w-7 text-sm text-[#ededed]">{r.star} <span className="text-gold">★</span></span>
                        <div className="flex-1 h-3.5 rounded-md bg-[#222222] overflow-hidden">
                          <div
                            className="bar-fill h-full rounded-md"
                            style={{ width: `${ready ? r.width : 0}%`, background: r.star >= 4 ? '#C9973A' : '#7d6a45', transitionDelay: `${200 + i * 70}ms` }}
                          />
                        </div>
                        <span className="w-[42px] text-right text-sm font-semibold text-[#ededed] tabular-nums">
                          <span className="group-hover:hidden">{r.count}</span>
                          <span className="hidden group-hover:inline text-gold">{r.pct} %</span>
                        </span>
                      </div>
                    ))}
                  </div>
                  )}
                </div>
              </Card>
            </div>

            {/* ── Bas de page : derniers avis + activité ── */}
            <div className="flex flex-wrap items-start gap-5">
              <div className="flex-[999_1_540px] min-w-0 flex flex-col gap-5">
                <Card label="Vos avis" delay={120} className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <h2 className="m-0 text-xl font-bold text-white">Derniers avis</h2>
                      <span className="text-sm text-[#b5b5b5]">{summary}</span>
                    </div>
                    <Segmented<FilterId>
                      className="w-full sm:w-auto"
                      value={filter}
                      onChange={setFilter}
                      options={[
                        { id: 'all', label: 'Tous' },
                        { id: 'todo', label: `À faire (${todoCount})` },
                        { id: 'private', label: 'Privés' },
                      ]}
                    />
                  </div>

                  {shownItems.length === 0 ? (
                    <p className="m-0 py-7 text-center text-[#b5b5b5]">
                      {items.length > 0
                        ? 'Rien ici, tout est à jour.'
                        : ratings.length === 0
                          ? 'Vos premiers avis apparaîtront ici.'
                          : 'Les notes laissées sans message comptent dans votre note, mais ne s’affichent pas ici.'}
                    </p>
                  ) : (
                    shownItems.map((item, i) => {
                      const id = item.key.slice(2)
                      return (
                        <div key={`${filter}-${item.key}`} className="dash-in" style={{ animationDelay: `${i * 70}ms` }}>
                          <ReviewItem
                            item={item}
                            busy={settling === id}
                            error={settleError?.id === id ? settleError.message : null}
                            onSettle={() => settle(item)}
                          />
                        </div>
                      )
                    })
                  )}

                  {items.length > 0 && (
                    <Link
                      href={`/business/${business.id}/feedbacks`}
                      className="min-h-[48px] grid place-items-center rounded-[14px] border border-[#333333] text-[#ededed] font-semibold transition-colors hover:border-gold"
                    >
                      Voir tous les avis
                    </Link>
                  )}
                </Card>
              </div>

              <div className="flex-[1_1_340px] min-w-0 flex flex-col gap-5">
                <Card label="Activité" delay={180} className="flex flex-col gap-[22px]">
                  <Segmented<PeriodId>
                    className="grid grid-cols-4"
                    value={period}
                    onChange={setPeriod}
                    options={PERIODS.map((p) => ({ id: p.id, label: p.label }))}
                  />
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: scansCur.length, anim: animScans, label: scansCur.length > 1 ? 'scans' : 'scan', gold: false },
                      { value: reviewsCur.length, anim: animNotes, label: reviewsCur.length > 1 ? 'notes laissées' : 'note laissée', gold: true },
                      { value: feedbacksCur.length, anim: animPrives, label: feedbacksCur.length > 1 ? 'retours privés' : 'retour privé', gold: false },
                    ].map((s) => (
                      <div key={s.label} className="flex flex-col gap-1 min-w-0">
                        <span className={`text-[28px] sm:text-[32px] leading-none font-bold ${s.gold ? 'text-gold' : 'text-white'} tabular-nums`}>{Math.round(s.anim).toLocaleString('fr-FR')}</span>
                        <span className="text-sm leading-tight text-[#b5b5b5]">{s.label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[#292929] pt-5 flex flex-col gap-3.5">
                    <h2 className="m-0 text-base font-semibold text-white">
                      {weekdays.best.length > 0
                        ? `Votre meilleur${weekdays.best.length > 1 ? 's jours' : ' jour'} : ${weekdays.best.map((i) => DAYS_LONG[i]).join(' et ')}`
                        : 'Vos scans par jour'}
                    </h2>
                    {weekdays.total === 0 ? (
                      <p className="text-sm text-[#9a9a9a]">Aucun scan sur cette période.</p>
                    ) : (
                      <>
                        <div className="grid grid-cols-7 gap-2 items-end">
                          {weekdays.counts.map((c, i) => {
                            const best = weekdays.best.includes(i)
                            const on = hoverDay === i
                            const dim = hoverDay !== null && !on
                            return (
                              <div
                                key={i}
                                className="relative flex flex-col items-center gap-1.5 cursor-default"
                                onPointerEnter={() => setHoverDay(i)}
                                onPointerDown={() => setHoverDay(i)}
                                onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHoverDay(null) }}
                              >
                                <span className={`text-[13px] font-semibold tabular-nums transition-colors ${best || on ? 'text-white' : 'text-[#9a9a9a]'}`}>{c}</span>
                                <div
                                  className="bar-fill w-full rounded-md"
                                  style={{
                                    height: `${ready ? Math.max(4, Math.round((c / weekdays.max) * 96)) : 4}px`,
                                    background: best ? '#C9973A' : on ? '#6b5a39' : '#3a3428',
                                    opacity: dim ? 0.45 : 1,
                                    transitionDelay: ready && hoverDay === null ? `${250 + i * 60}ms` : '0ms',
                                  }}
                                />
                                <span className={`text-[13px] transition-colors ${best || on ? 'text-white' : 'text-[#9a9a9a]'}`}>{DAYS_SHORT[i]}</span>
                              </div>
                            )
                          })}
                        </div>
                        <span className="text-sm text-[#9a9a9a] min-h-[20px]" aria-live="polite">
                          {hoverDay === null ? (
                            'Nombre de scans par jour de la semaine'
                          ) : (
                            <span className="dash-fade">
                              <span className="text-white font-semibold first-letter:uppercase inline-block">{DAYS_LONG[hoverDay]}</span> : {weekdays.counts[hoverDay]} scan{weekdays.counts[hoverDay] > 1 ? 's' : ''}, {weekdays.total ? Math.round((weekdays.counts[hoverDay] / weekdays.total) * 100) : 0} % de la semaine
                            </span>
                          )}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="border-t border-[#292929] pt-4 flex flex-wrap items-center gap-x-5">
                    <button type="button" onClick={() => handleExport('pdf')} disabled={exporting !== null} className={exportLinkClass}>
                      {exporting === 'pdf' ? 'Préparation…' : 'Télécharger le rapport'}
                    </button>
                    <button type="button" onClick={() => handleExport('csv')} disabled={exporting !== null} className={exportLinkClass}>
                      {exporting === 'csv' ? 'Préparation…' : 'Exporter en tableur'}
                    </button>
                    {exportError && <p role="alert" className="basis-full text-sm text-red-400">{exportError}</p>}
                  </div>
                </Card>

                <Card label="À améliorer" delay={240} className="flex flex-col gap-4">
                  <h2 className="m-0 text-base font-semibold text-white">Ce qui revient dans les retours privés</h2>
                  {reasons.length === 0 ? (
                    <p className="text-sm text-[#9a9a9a]">Aucune raison citée sur cette période.</p>
                  ) : (
                    reasons.map((r, i) => (
                      <div key={r.label} className="dash-row flex flex-col gap-1.5 rounded-lg -mx-2 px-2 py-1 transition-colors hover:bg-[#1f1f1f]">
                        <div className="flex justify-between text-[15px]">
                          <span className="text-[#ededed]">{r.label}</span>
                          <span className="font-semibold text-white">{r.count} fois</span>
                        </div>
                        <div className="h-2.5 rounded-md bg-[#222222] overflow-hidden">
                          <div className="bar-fill h-full rounded-md" style={{ width: `${ready ? (r.count / reasons[0].count) * 100 : 0}%`, background: i ? '#7d6a45' : '#C9973A', transitionDelay: `${300 + i * 90}ms` }} />
                        </div>
                      </div>
                    ))
                  )}
                </Card>

                {bilan && (
                  <Card label="Bilan du mois" delay={300} className="flex flex-col gap-2.5">
                    <h2 className="m-0 text-base font-semibold text-gold">Bilan de {bilan.monthLabel}</h2>
                    <p className="m-0 text-[#d1d1d1] [text-wrap:pretty]">{bilan.content}</p>
                    <button type="button" onClick={() => handleExport('pdf')} disabled={exporting !== null} className={`self-start ${exportLinkClass}`}>
                      {exporting === 'pdf' ? 'Préparation…' : 'Télécharger le rapport'}
                    </button>
                  </Card>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
